#!/usr/bin/env node
// Narrow the font catalog (catalog.json) by family, weight, words or expression, and write the candidates (no API; node only).
//
//   node pick.mjs [--cat maru,kaku] [--any-cat] [--min-weight 700] [--max-weight 900] [--kw 'regex'] [--no-condensed] [--all-lang]
//                 [--expr fierce[,eerie]] [--avoid gentle] [--weights 700,900] [--limit 60] [--out cands.json] [--txt fonts.txt]
//
//   --cat      family: pixel antique mincho brush hand maru pop kaku other. By default the main family (cat) must match.
//   --any-cat  also take the side families guessed from the description (cats) (a Mincho with round ends counts as maru too).
//   --kw       a regex on the name or the description (for example 'bold|heavy|太').
//   --expr     the expressions the scene needs (classify.mjs's EXPRS): fierce eerie tense cheerful gentle wistful elegant
//              traditional retro futuristic pixel-game impact manga handwritten plain. Only fonts with one of them, highest score first.
//   --avoid    drop fonts with this expression (for example drop gentle, rounded fonts from an angry scene).
//   --weights  for fonts that carry weights under one Regular name, also list these weights. A weight the font does not have is
//              drawn as a synthetic bold: check in the stills that it is a real weight.
//   --all-lang keep fonts without Japanese glyphs too (by default only fonts with Japanese glyphs).
//   --txt      also write the font names one per line (the --fonts input of ../font_lineup.mjs).
//
// catalog.json is a snapshot of `nolang assets search font --language ja` (font = the name to write in the script, cat / cats =
// family, weight, jp = has Japanese glyphs, condensed, exprs = expression scores, description). The family, weight and expressions
// are guessed from the names and descriptions: shoot the candidates with `draft stills` and choose by eye. For another video
// language, or when a font is missing, rebuild it: collect.mjs <language> -> classify.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
if (argv.includes("--help") || argv.includes("-h")) {
  // The usage is the comment at the head of this file
  const head = readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1);
  const doc = head.slice(0, head.findIndex((line) => !line.startsWith("//")));
  console.log(doc.map((line) => line.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(0);
}

// The value after a flag, true when the flag stands alone (or another flag follows it), the default when it is absent
function opt(flag, fallback) {
  const i = argv.indexOf(flag);
  if (i < 0) return fallback;
  return i + 1 < argv.length && !argv[i + 1].startsWith("--") ? argv[i + 1] : true;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const text = (value) => (value === true ? "True" : String(value));
function int(value) {
  if (value === true) return 1;
  if (typeof value === "number") return value;
  if (!/^\s*[+-]?[0-9]+(?:_[0-9]+)*\s*$/.test(value)) fail(`not a whole number: ${value}`);
  return Number(value.replaceAll("_", ""));
}
const byCodePoint = (x, y) => {
  const a = Array.from(x);
  const b = Array.from(y);
  for (let i = 0; i < a.length && i < b.length; i++) if (a[i] !== b[i]) return a[i].codePointAt(0) - b[i].codePointAt(0);
  return a.length - b.length;
};

// --kw is read as it always was: letters of any script are word characters (`\b太` has an edge only where a space or a mark comes
// before 太), digits and spaces are the Unicode ones, and a backslash before a mark (`\-`, `\"`) is that mark.
const WORD = "\\p{L}\\p{N}_";
const SPACE = "\\t-\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const EDGE = `(?:(?<=[${WORD}])(?![${WORD}])|(?<![${WORD}])(?=[${WORD}]))`;
function keywordRegex(source) {
  let out = "";
  let inClass = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === "\\" && i + 1 < source.length) {
      const e = source[++i];
      const sets = { w: WORD, d: "\\p{Nd}", s: SPACE };
      if (sets[e]) out += inClass ? sets[e] : `[${sets[e]}]`;
      else if (sets[e.toLowerCase()] && !inClass) out += `[^${sets[e.toLowerCase()]}]`;
      else if (e === "b" && !inClass) out += EDGE;
      else if (e === "B" && !inClass) out += `(?!${EDGE})`;
      else if (/[A-Za-z0-9]/.test(e)) out += `\\${e}`;
      else out += /[\^$\\.*+?()[\]{}|/-]/.test(e) ? `\\${e}` : e;
    } else {
      if (c === "[" && !inClass) inClass = true;
      else if (c === "]" && inClass) inClass = false;
      out += c;
    }
  }
  return new RegExp(out, "iu");
}

const cat = text(opt("--cat", "")).split(",").filter(Boolean);
const lo = int(opt("--min-weight", 0));
const hi = int(opt("--max-weight", 1000));
const kw = opt("--kw");
const lim = int(opt("--limit", 60));
const out = opt("--out", "cands.json");
const weights = text(opt("--weights", "")).split(",").filter(Boolean).map(int);
let fonts = JSON.parse(readFileSync(opt("--catalog", fileURLToPath(new URL("catalog.json", import.meta.url))), "utf8"));
const expr = text(opt("--expr", "")).split(",").filter(Boolean);
const avoid = text(opt("--avoid", "")).split(",").filter(Boolean);
const knownCats = new Set(fonts.flatMap((r) => [r.cat, ...(r.cats ?? [])]));
for (const c of cat) {
  if (!knownCats.has(c)) fail(`unknown family: ${c} (known: ${[...knownCats].sort(byCodePoint).join(" ")})`);
}
const known = new Set(fonts.flatMap((r) => Object.keys(r.exprs ?? {})));
for (const m of [...expr, ...avoid]) {
  if (!known.has(m)) fail(`unknown expression: ${m} (known: ${[...known].sort(byCodePoint).join(" ")})`);
}
const score = (r) => expr.reduce((sum, m) => sum + (r.exprs?.[m] ?? 0), 0);
if (expr.length) fonts = [...fonts].sort((x, y) => score(y) - score(x)); // a stable sort: equal scores keep the catalog's order
const has = (r, m) => Object.hasOwn(r.exprs ?? {}, m);
if (kw === true) fail("--kw needs a regex");
const kwRegex = kw ? keywordRegex(kw) : null;
let cands = [];
for (const r of fonts) {
  if (expr.length && !expr.some((m) => has(r, m))) continue;
  if (avoid.length && avoid.some((m) => has(r, m))) continue;
  if (cat.length && !(opt("--any-cat") ? cat.some((c) => r.cats.includes(c)) : cat.includes(r.cat))) continue;
  if (!opt("--all-lang") && !r.jp) continue;
  if (opt("--no-condensed") && r.condensed) continue;
  if (kwRegex && !kwRegex.test(`${r.font} ${r.description}`)) continue;
  const ws = weights.length && r.weight_from !== "name" ? [...new Set(weights)].sort((x, y) => x - y) : [r.weight];
  for (const w of ws) if (lo <= w && w <= hi) cands.push([r.font, w]);
}
cands = cands.slice(0, lim);
// One value per line with no indent (the form cands.json has always had)
const body = cands.length ? `[\n${cands.map(([f, w]) => `[\n${JSON.stringify(f)},\n${w}\n]`).join(",\n")}\n]` : "[]";
if (out === true) fail("--out needs a path");
writeFileSync(out, body, "utf8");
const txt = opt("--txt");
if (txt) {
  if (txt === true) fail("--txt needs a path");
  writeFileSync(txt, [...new Set(cands.map(([f]) => f))].join("\n") + "\n", "utf8");
}
console.log(`${cands.length} candidates -> ${out}`);
for (const [f, w] of cands) console.log(`${f} ${w}`);
