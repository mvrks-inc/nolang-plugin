#!/usr/bin/env node
// Font comparison: make one image with the rows of the chosen candidate numbers, at the same width, right under the reference cut-out.
//
// usage:
//   node font_pick_sheet.mjs <draft dir> <ref crop png> <out_dir> 41 18 05 12
// The draft dir is one made with font_lineup.mjs on which `nolang draft stills <dir> <cut>` has been run (stills/<cut>/00_*.jpg).
//
// This works out which still holds each number and where its row is, and has `nolang observe sheet` put them together
// (the image is made on NoLang's server: 10 credits) -> <out_dir>/sheet.jpg. The rows are, from the top: the reference cut-out,
// then the numbers in the order given (printed after the sheet is made, with the font names).
// How to run nolang is in the environment variable NOLANG (default: nolang on PATH; for the plugin, NOLANG="node <plugin>/cli/nolang.mjs").
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PER_CUT = 14;
const ROWS = 7;
const ROW_H = 150;
const COL_W = 960;
const MAX_IMAGES = 40; // what one sheet takes

function fail(message) {
  console.error(message);
  process.exit(1);
}

// Split a command line into words the way a POSIX shell does (quotes and backslashes; no expansion)
function shellWords(line) {
  const words = [];
  let word = null;
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote === "'") {
      if (c === "'") quote = null;
      else word += c;
    } else if (quote === '"') {
      if (c === '"') quote = null;
      else if (c === "\\" && (line[i + 1] === '"' || line[i + 1] === "\\")) word += line[++i];
      else word += c;
    } else if (c === "'" || c === '"') {
      quote = c;
      word ??= "";
    } else if (c === "\\" && i + 1 < line.length) {
      word = (word ?? "") + line[++i];
    } else if (/[ \t\r\n]/.test(c)) {
      if (word !== null) words.push(word);
      word = null;
    } else {
      word = (word ?? "") + c;
    }
  }
  if (quote) throw new Error("NOLANG: no closing quotation");
  if (word !== null) words.push(word);
  return words;
}

// The width of a PNG or JPEG in px, or null when the file is neither
function imageWidth(path) {
  const data = readFileSync(path);
  if (data.length >= 24 && data.readUInt32BE(0) === 0x89504e47) return data.readUInt32BE(16);
  if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8) return null;
  let at = 2;
  while (at + 9 < data.length && data[at] === 0xff) {
    const marker = data[at + 1];
    if (marker === 0xff) {
      at += 1; // a fill byte before the marker
      continue;
    }
    // the frame header (SOF0-SOF15, without the table and arithmetic markers) carries the size
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return data.readUInt16BE(at + 7);
    at += 2 + data.readUInt16BE(at + 2);
  }
  return null;
}

// The still that holds a candidate number, and its row's box (x, y, w, h in the still's px)
function row(draft, num) {
  const k = num - 1;
  const cut = String.fromCharCode("b".charCodeAt(0) + Math.floor(k / PER_CUT));
  const i = k % PER_CUT;
  const col = Math.floor(i / ROWS);
  const line = i % ROWS;
  const dir = join(draft, "stills", cut);
  let stills;
  try {
    stills = readdirSync(dir).filter((name) => name.endsWith(".jpg") && !name.startsWith(".")).sort();
  } catch {
    stills = [];
  }
  if (!stills.length) fail(`no still of cut ${cut} for number ${num} (run nolang draft stills <dir> ${cut} first): ${dir}`);
  const still = join(dir, stills[0]);
  const width = imageWidth(still);
  if (!width) fail(`not a JPEG: ${still}`);
  const scale = width / 1920;
  const [left, top, right, bottom] = [col * COL_W * scale, (10 + line * ROW_H) * scale, (col + 1) * COL_W * scale, (10 + (line + 1) * ROW_H) * scale].map(Math.trunc);
  return { still, crop: [left, top, right - left, bottom - top] };
}

const [draft, refPath, outDir, ...nums] = process.argv.slice(2);
if (!draft || !refPath || !outDir || !nums.length || draft === "-h" || draft === "--help") {
  console.error("usage: node font_pick_sheet.mjs <draft dir> <ref crop png> <out_dir> 41 18 05 12");
  process.exit(draft === "-h" || draft === "--help" ? 0 : 2);
}
for (const n of nums) if (!/^[0-9]+$/.test(n) || Number(n) < 1) fail(`not a candidate number: ${n}`);
if (nums.length + 1 > MAX_IMAGES) fail(`one sheet takes the reference and up to ${MAX_IMAGES - 1} numbers`);
const names = new Map(
  readFileSync(join(draft, "fonts.tsv"), "utf8")
    .split(/\r\n?|\n/)
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .map((cells) => [cells[0], cells[2] ?? ""]),
);
const rows = nums.map((n) => row(draft, Number(n)));
// Every row at one width: the narrowest of the pieces (a sheet shrinks its images to the width and does not enlarge them)
const width = Math.min(COL_W, imageWidth(refPath) ?? COL_W, ...rows.map((r) => r.crop[2]));
const crops = ["", ...rows.map((r) => r.crop.join(","))].join(";"); // the reference (the first image) is not cropped
const nolang = shellWords(process.env.NOLANG ?? "nolang");
const args = [...nolang.slice(1), "observe", "sheet", outDir, refPath, ...rows.map((r) => r.still), "--crops", crops, "--columns", "1", "--width", String(width)];
const run = spawnSync(nolang[0], args, { stdio: "inherit" });
if (run.error) fail(`could not run ${nolang[0]}: ${run.error.message} (set NOLANG to the way you run nolang)`);
if (run.status !== 0) process.exit(run.status ?? 1);
const two = (n) => String(Number(n)).padStart(2, "0");
console.log(["row 1: REF", ...nums.map((n, j) => `row ${j + 2}: ${two(n)} ${names.get(two(n)) ?? ""}`.trimEnd())].join("\n"));
