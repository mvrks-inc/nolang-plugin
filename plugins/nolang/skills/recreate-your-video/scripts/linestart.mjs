#!/usr/bin/env node
// Line by line, how far each line of the reference starts from the same words in the render (no API; node only).
//
//   node linestart.mjs <reference transcribe.json> <render transcribe.json> [--limit 1.0]
//
// Both inputs are `nolang transcribe` outputs (their `brief` ledger; a ledger saved as text works too). The words are matched
// by their characters (punctuation and [..]/(..) notes dropped), so a reworded or dropped line shows as MISSING. Per line:
// the reference start -> the render start, the difference, and a mark when it is over --limit seconds. The last line gives the
// count over the limit, the median and the max. Times inside a ledger line are spread evenly over its characters (a guess).
import { readFileSync } from "node:fs";

const USAGE = "usage: node linestart.mjs <reference transcribe.json> <render transcribe.json> [--limit 1.0]";

// Whitespace as the ledger's matcher has always read it (Unicode spaces and the ASCII separators; not U+FEFF)
const WS = "\\t-\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
// A ledger line: `N. <id> | [start-end] duration=NNNms <words>` (a line ends at \n only)
const LINE = new RegExp(`(?<![^\\n])[0-9]+\\. ([^${WS}]+) \\| \\[([0-9.]+)-([0-9.]+)\\] duration=[0-9]+ms ([^\\n]*)(?![^\\n])`, "gu");
const DROP = new RegExp(`\\[[^\\n]*?\\]|\\([^\\n]*?\\)|[、。，．,.？！?!「」『』…${WS}]`, "gu");

function seconds(text) {
  if (!/^(?:[0-9]+\.?[0-9]*|\.[0-9]+)$/.test(text)) throw new Error(`not a time in the ledger: ${text}`);
  return Number(text);
}

function load(path) {
  let text = readFileSync(path, "utf8").replace(/\r\n?/g, "\n");
  if (path.endsWith(".json")) text = JSON.parse(text).brief ?? "";
  const chars = [];
  const times = [];
  const lines = [];
  for (const m of text.matchAll(LINE)) {
    const a = seconds(m[2]);
    const b = seconds(m[3]);
    const words = Array.from(m[4].replace(DROP, "")); // by character (code point), not by UTF-16 unit
    if (!words.length) continue;
    lines.push({ start: a, idx: chars.length, words, id: m[1] });
    words.forEach((c, i) => {
      chars.push(c);
      times.push(a + ((b - a) * i) / words.length);
    });
  }
  return { chars, times, lines };
}

// The matching blocks of the two character lists: the longest common run first (the earliest in a, then the earliest in b,
// among the longest), then the same to its left and to its right — the Ratcliff/Obershelp matching with no junk.
function matchingBlocks(a, b) {
  const b2j = new Map();
  b.forEach((c, j) => {
    if (!b2j.has(c)) b2j.set(c, []);
    b2j.get(c).push(j);
  });
  const longest = (alo, ahi, blo, bhi) => {
    let besti = alo;
    let bestj = blo;
    let bestsize = 0;
    let j2len = new Map();
    for (let i = alo; i < ahi; i++) {
      const next = new Map();
      for (const j of b2j.get(a[i]) ?? []) {
        if (j < blo) continue;
        if (j >= bhi) break;
        const k = (j2len.get(j - 1) ?? 0) + 1;
        next.set(j, k);
        if (k > bestsize) [besti, bestj, bestsize] = [i - k + 1, j - k + 1, k];
      }
      j2len = next;
    }
    return [besti, bestj, bestsize];
  };
  const blocks = [];
  const queue = [[0, a.length, 0, b.length]];
  while (queue.length) {
    const [alo, ahi, blo, bhi] = queue.pop();
    const [i, j, k] = longest(alo, ahi, blo, bhi);
    if (!k) continue;
    blocks.push([i, j, k]);
    if (alo < i && blo < j) queue.push([alo, i, blo, j]);
    if (i + k < ahi && j + k < bhi) queue.push([i + k, ahi, j + k, bhi]);
  }
  return blocks;
}

// A number with a fixed count of decimals, rounding an exact half to the even digit (toFixed rounds it up)
function fixed(x, digits) {
  const half = x * 2 ** (digits + 1); // an odd integer here = x sits exactly between two values
  let body;
  if (Number.isInteger(half) && Math.abs(half) % 2 === 1) {
    let n = Math.floor(Math.abs(x) * 10 ** digits);
    if (n % 2 === 1) n += 1;
    const whole = String(n).padStart(digits + 1, "0");
    body = digits ? `${whole.slice(0, -digits)}.${whole.slice(-digits)}` : whole;
  } else {
    body = Math.abs(x).toFixed(digits);
  }
  return (x < 0 || Object.is(x, -0) ? "-" : "") + body;
}
const signed = (x, digits) => (x < 0 || Object.is(x, -0) ? "" : "+") + fixed(x, digits);

// The shortest general form with 6 significant digits (1 -> "1", 0.5 -> "0.5", 1e-5 -> "1e-05")
function general(x) {
  if (Number.isNaN(x)) return "nan";
  if (!Number.isFinite(x)) return x < 0 ? "-inf" : "inf";
  if (x === 0) return Object.is(x, -0) ? "-0" : "0";
  const [mantissa, exponent] = x.toExponential(5).split("e");
  const exp = Number(exponent);
  const trim = (s) => (s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s);
  if (exp < -4 || exp >= 6) return `${trim(mantissa)}e${exp < 0 ? "-" : "+"}${String(Math.abs(exp)).padStart(2, "0")}`;
  return trim(x.toFixed(5 - exp));
}

function median(values) {
  const sorted = [...values].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function parseArgs(argv) {
  const paths = [];
  let limit = 1.0;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log(USAGE);
      process.exit(0);
    }
    if (arg === "--limit" || arg.startsWith("--limit=")) {
      const value = arg === "--limit" ? argv[++i] : arg.slice("--limit=".length);
      if (value === undefined || !/^\s*[+-]?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:e[+-]?[0-9]+)?\s*$/i.test(value)) fail(`argument --limit: invalid float value: ${value}`);
      limit = Number(value);
    } else if (arg.startsWith("--")) {
      fail(`unrecognized arguments: ${arg}`);
    } else {
      paths.push(arg);
    }
  }
  if (paths.length !== 2) fail("the reference and the render transcribe outputs are required");
  return { ref: paths[0], out: paths[1], limit };
}

function fail(message) {
  console.error(`${USAGE}\nlinestart.mjs: error: ${message}`);
  process.exit(2);
}

const args = parseArgs(process.argv.slice(2));
const ref = load(args.ref);
const out = load(args.out);
const pos = new Map();
for (const [i, j, size] of matchingBlocks(ref.chars, out.chars)) for (let k = 0; k < size; k++) pos.set(i + k, j + k);
const offs = [];
const report = [];
for (const { start, idx, words, id } of ref.lines) {
  let hit = null;
  for (let i = idx; i < idx + words.length; i++) {
    if (pos.has(i)) {
      hit = i;
      break;
    }
  }
  if (hit === null) {
    report.push(`MISSING ${id} ${words.join("")}`);
    continue;
  }
  const o = out.times[pos.get(hit)] - (ref.times[hit] - ref.times[idx]);
  const d = o - start;
  offs.push(Math.abs(d));
  const mark = Math.abs(d) > args.limit ? `  <-- over ${general(args.limit)}s` : "";
  report.push(`${fixed(start, 2).padStart(7)} -> ${fixed(o, 2).padStart(7)}  ${signed(d, 2).padStart(6)}  ${words.slice(0, 20).join("")}${mark}`);
}
if (offs.length) {
  const over = offs.filter((x) => x > args.limit).length;
  report.push(`lines ${offs.length}  over ${general(args.limit)}s ${over}  median ${fixed(median(offs), 2)}  max ${fixed(offs.reduce((x, y) => Math.max(x, y)), 2)}`);
}
if (report.length) process.stdout.write(report.join("\n") + "\n");
