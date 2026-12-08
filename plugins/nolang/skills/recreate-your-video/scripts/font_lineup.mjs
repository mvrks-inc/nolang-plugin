#!/usr/bin/env node
// Write the script (design.txt / timeline.txt) for comparing fonts (no API; node only).
//
// It lines up the candidate fonts, PER_CUT per screen, drawn with the same words and the same color and stroke.
// With --fill it writes up to the candidate cuts (b, c, …); make them stills with `nolang draft stills <dir> b,c,… --language <language>`
// before starting (no video is made). Without --fill, it writes only cut a (a 1-second screen) and leaves the candidate cuts as headings only
// (the earlier form: start with draft start, fill them in with --fill, and shoot one cut at a time with stills after starting).
//
// The text goes down to a size that fits the width of one column (TEXT_W) (so that it does not overlap the next column).
//
// usage:
//   node font_lineup.mjs <dir> --fonts fonts.txt --text "あたった！キタ！" --color "#8B1A00" --stroke "12px #FFFFFF" [--weight 700] [--fill]
//
//   --fonts   one per line, written as the search result's ref (without quotes)
//   --size    the upper limit of the font size (default 92; long text goes down until it fits the column)
//   --weight  font-weight (e.g. 700), when the reference is bold
//   --stroke  the outline of the text (default "10px #000000": white text with a black outline). `--stroke none` draws no outline:
//             pass it when the reference text has none (a dark color with the default outline becomes a black lump)
//   --bg      the ground color (default #4A6A88)
//   --fill    also write the candidate cuts (for stills before starting, add it from the start)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const USAGE = 'usage: node font_lineup.mjs <dir> --fonts fonts.txt --text "…" [--color "#FFFFFF"] [--stroke "10px #000000" | none] [--bg "#4A6A88"] [--size 92] [--weight 700] [--fill]';
const PER_CUT = 14;
const COLS = 2;
const ROW_H = 150;
const CANVAS_W = 1920;
const CANVAS_H = 1080;
const TEXT_W = Math.floor(CANVAS_W / COLS) - 80 - 60; // the width for the text, without the number's 80px and the margin to the next column

const two = (n) => String(n).padStart(2, "0");
const cutNames = (nFonts) => Array.from({ length: Math.ceil(nFonts / PER_CUT) }, (_, i) => String.fromCharCode("b".charCodeAt(0) + i));

// The size that fits the column width, taking one full-width character as about one font size (half-width characters are narrower,
// so the error falls on the side that fits).
const fitSize = (text, size) => Math.max(24, Math.min(size, Math.floor(TEXT_W / Math.max(1, Array.from(text).length))));

function write(dir, fonts, { text, color, stroke, bg, size, fill, weight }) {
  mkdirSync(dir, { recursive: true });
  const cuts = cutNames(fonts.length);
  const root = ["#v2", `canvas ${CANVAS_W}x${CANVAS_H} bg=${bg}`, ...fonts.map((name, i) => `fonts f${two(i + 1)}="${name}"`), "sfx off", "", "section#a", "p#a_t(left: 120px; top: 460px; font-size: 80px; color: #FFFFFF) 書体の見比べ"];
  const timeline = ["#v2", 'cast n = "落ち着いた男性のナレーター"', "", "*** a", "@n: [silence:1s]"];
  cuts.forEach((cut, ci) => {
    timeline.push("", `*** ${cut}`);
    if (!fill) return;
    timeline.push("@n: [silence:2s]");
    root.push("", `section#${cut}`);
    for (let k = 0; k < PER_CUT; k++) {
      const i = ci * PER_CUT + k;
      if (i >= fonts.length) break;
      const perCol = Math.floor(PER_CUT / COLS);
      const col = Math.floor(k / perCol);
      const row = k % perCol;
      const x = 30 + col * Math.floor(CANVAS_W / COLS);
      const y = 20 + row * ROW_H;
      const num = two(i + 1);
      root.push(`p#${cut}n${num}(left: ${x}px; top: ${y + 40}px; font-size: 40px; color: #FFE629; -webkit-text-stroke: 6px #000000; white-space: nowrap) ${num}`);
      root.push(`p#${cut}t${num}(left: ${x + 80}px; top: ${y}px; font-family: f${num}; font-size: ${size}px;${weight ? ` font-weight: ${weight};` : ""} color: ${color};${stroke === "none" ? "" : ` -webkit-text-stroke: ${stroke};`} white-space: nowrap) ${text}`);
    }
  });
  writeFileSync(join(dir, "design.txt"), root.join("\n") + "\n", "utf8");
  writeFileSync(join(dir, "timeline.txt"), timeline.join("\n") + "\n", "utf8");
  writeFileSync(join(dir, "fonts.tsv"), fonts.map((name, i) => `${two(i + 1)}\t${cuts[Math.floor(i / PER_CUT)]}\t${name}\n`).join(""), "utf8");
}

function fail(message) {
  console.error(`${USAGE}\nfont_lineup.mjs: error: ${message}`);
  process.exit(2);
}

function parseArgs(argv) {
  const a = { dir: null, fonts: null, text: null, color: "#FFFFFF", stroke: "10px #000000", bg: "#4A6A88", size: "92", weight: null, fill: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      console.log(USAGE);
      process.exit(0);
    }
    if (arg === "--fill") {
      a.fill = true;
    } else if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      const name = arg.slice(2, eq < 0 ? undefined : eq);
      if (!["fonts", "text", "color", "stroke", "bg", "size", "weight"].includes(name)) fail(`unrecognized arguments: ${arg}`);
      const value = eq < 0 ? argv[++i] : arg.slice(eq + 1);
      if (value === undefined) fail(`argument --${name}: expected one argument`);
      a[name] = value;
    } else if (a.dir === null) {
      a.dir = arg;
    } else {
      fail(`unrecognized arguments: ${arg}`);
    }
  }
  if (a.dir === null || a.fonts === null || a.text === null) fail("the following arguments are required: dir, --fonts, --text");
  if (!/^\s*[+-]?[0-9]+\s*$/.test(a.size)) fail(`argument --size: invalid int value: '${a.size}'`);
  a.size = Number(a.size);
  return a;
}

// Blank at the ends of a line as the font list has always been read (Unicode spaces and the ASCII separators; not U+FEFF)
const WS = "[\\t-\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]";
const strip = (line) => line.replace(new RegExp(`^${WS}+|${WS}+$`, "gu"), "");

const a = parseArgs(process.argv.slice(2));
const fonts = readFileSync(a.fonts, "utf8")
  .split(/\r\n?|\n/)
  .filter((line) => strip(line))
  .map((line) => strip(line).replace(/^"+|"+$/g, ""));
const size = fitSize(a.text, a.size);
if (size < a.size) console.error(`--size ${a.size}px would overlap the next column, so the size is ${size}px`);
write(a.dir, fonts, { ...a, size });
console.log(`${fonts.length} fonts [${cutNames(fonts.length).map((c) => `'${c}'`).join(", ")}]`);
