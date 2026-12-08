#!/usr/bin/env node
// Compare by counts whether a same-format or different-format script adds style that the base does not have (no API; node only).
import { readFileSync } from "node:fs";

const DOC = `Compare by counts whether a same-format or different-format script adds style that the base does not have.

usage: node style_gate.mjs <base design.txt> <new design.txt>

What it counts (from the text of the draft src lines; it does not look at the render):
- boxes of text on a ground (elements and defs with a background), rounded corners, shadows, borders
- bouncy entrances (back.out, elastic, pop) and zoom-in entrances
- stock-photo words in the picture descriptions (明るい, 自然光, 窓, etc.)
- whether the font lines (font / fonts) are the same as the base

An item is NG when the new script has "1.25 times and at least 2 more" than the base. For stock-photo words, a word the base does not have is NG.
Exit code 1 if there is even one NG.

When the base places its own footage or pictures over the whole screen (a recreation that places the original's footage), the
boxes, motion and lettering in that footage are not in its text and cannot be counted: a counted item is "frames" instead of NG
— compare it on the base's frames (nolang observe compare) and keep only what they have.
`;

// The patterns read the script as they always have: a space is any Unicode space, a word character is a letter or digit of any
// script or _ (so 枠border: 2px has no word edge before "border"), a digit is any Unicode digit, and a line ends at \n only.
const S = "[\\t-\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]";
const W = "[\\p{L}\\p{N}_]";
const NO_WORD_BEFORE = `(?<!${W})`;
const NO_WORD_AFTER = `(?!${W})`;
const re = (source, flags = "") => new RegExp(source, `u${flags}`);

const COUNTS = [
  ["boxes on a ground", re(`background:${S}*(?:#|\\$|rgba|linear|radial)`, "g")],
  ["rounded corners", re(`border-radius${S}*:`, "g")],
  ["shadows (box-shadow)", re(`box-shadow${S}*:`, "g")],
  ["borders", re(`${NO_WORD_BEFORE}border${S}*:${S}*\\p{Nd}`, "g")],
  ["bouncy entrances", re(`back\\.out|elastic|${NO_WORD_BEFORE}in:${S}*pop${NO_WORD_AFTER}`, "g")],
  ["zoom-in entrances", re(`in:${S}*\\{[^}]*scale`, "g")],
];
const STOCK_WORDS = ["明るい", "自然光", "大きな窓", "窓辺", "木の", "観葉植物", "暖色", "柔らかい光", "やわらかい光", "シネマティック", "映画のような", "清潔"];

const PICTURE_LINE = re(`^${S}*(?:img#|image |photo_style|art )`);
// A picture or footage of one's own over the whole screen: `video#v(inset: 0; …) @name` or `… id=<id>`
const PLACED_FULL = re(`^${S}*(?:video|img)#[^(${S.slice(1, -1)}]*\\(([^)]*)\\)${S}*(?:@${W}+|id=\\S+)${S}*$`);
const INSET_0 = re(`(?:^|;)${S}*inset${S}*:${S}*0(?:px)?${S}*(?:;|$)`);
const FONT_LINES = re(`(?<![^\\n])${S}*fonts?${S}+(?:${W}+=)?"[^"]+"`, "g");
const LINE_BREAK = /\r\n|[\n\r\v\f\x1c\x1d\x1e\x85\u2028\u2029]/u;

// The number of the base's full-screen placements of its own footage or pictures
function placedFull(text) {
  return text.split(LINE_BREAK).filter((line) => {
    const m = line.match(PLACED_FULL);
    return m && INSET_0.test(m[1]);
  }).length;
}

const read = (path) => readFileSync(path, "utf8").replace(/\r\n?/g, "\n");
const count = (pattern, text) => [...text.matchAll(pattern)].length;

// Picture descriptions: the img# / image / photo_style / art lines.
function pictureLines(text) {
  const lines = text.split(LINE_BREAK);
  if (lines.at(-1) === "") lines.pop();
  return lines.filter((line) => PICTURE_LINE.test(line)).join("\n");
}

const byCodePoint = (x, y) => {
  const a = Array.from(x);
  const b = Array.from(y);
  for (let i = 0; i < a.length && i < b.length; i++) if (a[i] !== b[i]) return a[i].codePointAt(0) - b[i].codePointAt(0);
  return a.length - b.length;
};
const fontLines = (text) => [...new Set(text.match(FONT_LINES) ?? [])].sort(byCodePoint);

// A string in quotes with what cannot be seen written as escapes (the form the font lines have always been printed in)
function quoted(text) {
  const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (ch === quote || ch === "\\") out += `\\${ch}`;
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "\t") out += "\\t";
    else if (cp >= 0x20 && cp < 0x7f) out += ch;
    else if (cp < 0x100 && (cp < 0xa1 || cp === 0xad)) out += `\\x${cp.toString(16).padStart(2, "0")}`;
    else if (/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\p{Zs}]/u.test(ch)) out += cp > 0xffff ? `\\U${cp.toString(16).padStart(8, "0")}` : `\\u${cp.toString(16).padStart(4, "0")}`;
    else out += ch;
  }
  return quote + out + quote;
}
const list = (items) => `[${items.map(quoted).join(", ")}]`;

function main(argv) {
  if (argv.length !== 2 || argv[0] === "-h" || argv[0] === "--help") {
    console.log(DOC);
    return argv.length === 1 ? 0 : 2;
  }
  const base = read(argv[0]);
  const fresh = read(argv[1]);
  let ng = 0;
  let frames = 0;
  const placed = placedFull(base);
  // Over: what the base has in its text is exceeded. With placed footage the base may have it in the footage
  const verdict = (over) => {
    if (!over) return "ok";
    if (placed) {
      frames += 1;
      return "frames";
    }
    ng += 1;
    return "NG";
  };
  console.log(`${"item".padEnd(26)}${"base".padStart(6)}${"new".padStart(6)}  verdict`);
  for (const [name, pattern] of COUNTS) {
    const b = count(pattern, base);
    const n = count(pattern, fresh);
    console.log(`${name.padEnd(26)}${String(b).padStart(6)}${String(n).padStart(6)}  ${verdict(n >= b * 1.25 && n - b >= 2)}`);
  }
  const basePictures = pictureLines(base);
  const freshPictures = pictureLines(fresh);
  const isNew = (word) => freshPictures.includes(word) && !basePictures.includes(word);
  const added = STOCK_WORDS.filter(isNew);
  if (added.length) ng += 1;
  console.log(`${"picture-description words".padEnd(26)}  ${added.length ? `NG: ${added.join(", ")}` : "ok"}`);
  const baseFonts = fontLines(base);
  const freshFonts = fontLines(fresh);
  const fontsDiffer = baseFonts.length !== freshFonts.length || baseFonts.some((line, i) => line !== freshFonts[i]);
  if (fontsDiffer) {
    console.log(`the font lines differ from the base (they should be the same, in a different format too): base ${list(baseFonts)} / new ${list(freshFonts)}`);
  }
  if (placed && (frames || fontsDiffer)) {
    console.log(`frames: the base places its own footage or pictures over the whole screen (${placed} lines), and what is in them (boxes, motion, lettering) is not in its text. Compare the "frames" items and the fonts on the base's frames (nolang observe compare); what the frames do not have is NG`);
  }
  console.log(ng ? "NG" : "OK");
  return ng ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
