#!/usr/bin/env node
// Collect every font NoLang offers for a video language by searching with many words (one search returns at most 20).
//
//   node collect.mjs <video language (ja etc.)> [<out.json>]      -> fonts_all.json (pass it to classify.mjs)
//
// Round 1 searches words for families, weights, uses and moods; later rounds search the font names found so far and their words,
// until no new font comes. The fonts offered depend on the video language, so collect per language. Each search takes 2-3 seconds
// and it runs a few hundred, so it takes a while; it can be stopped and run again (it keeps what it found).
// How to run nolang is in the environment variable NOLANG (default: nolang on PATH; for the plugin, NOLANG="node <plugin>/cli/nolang.mjs").
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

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

const NOLANG = shellWords(process.env.NOLANG ?? "nolang");
const lang = process.argv[2] ?? "ja";
const OUT = process.argv[3] ?? "fonts_all.json";
// prettier-ignore
const SEED = ["ゴシック", "角ゴシック", "丸ゴシック", "明朝", "極太明朝", "細い明朝", "太いゴシック", "極太ゴシック", "細いゴシック",
  "手書き", "ペン字", "筆", "毛筆", "書道", "行書", "楷書", "勘亭流", "江戸文字", "ポップ", "かわいい", "デザイン書体", "装飾",
  "レトロ", "アンチック", "漫画 吹き出し", "漫画 擬音", "コミック", "ゲーム", "ドット", "ピクセル", "近未来", "ホラー", "かすれ",
  "マジック", "チョーク", "子ども", "絵本", "ニュース 字幕", "テロップ", "バラエティ", "サムネイル", "見出し", "本文", "読みやすい",
  "高級", "エレガント", "serif", "sans-serif", "rounded", "script", "handwriting", "display", "monospace", "bold", "black",
  "light", "thin", "condensed", "stencil", "brush", "pixel", "horror", "retro", "futuristic", "cute", "calligraphy",
  "和風", "英字", "数字", "ロゴ", "看板", "新聞", "教科書", "フォント", "書体"];

// Strings in the order of their characters (code points), which is not the order of UTF-16 units for rare kanji and emoji
const byCodePoint = (x, y) => {
  const a = Array.from(x);
  const b = Array.from(y);
  for (let i = 0; i < a.length && i < b.length; i++) if (a[i] !== b[i]) return a[i].codePointAt(0) - b[i].codePointAt(0);
  return a.length - b.length;
};
// The breaks inside a font name: spaces (the Unicode ones), ・, _ and -
const BREAKS = /[\t-\r\x1c-\x1f \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000・_-]+/u;

const seen = new Map(); // id -> font, in the order found
if (existsSync(OUT)) for (const f of JSON.parse(readFileSync(OUT, "utf8"))) seen.set(f.id, f);

function search(q) {
  const r = spawnSync(NOLANG[0], [...NOLANG.slice(1), "assets", "search", "font", q, "--limit", "20", "--language", lang], { encoding: "utf8", stdio: ["inherit", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  try {
    return JSON.parse(r.stdout.slice(r.stdout.indexOf("{"))).results ?? [];
  } catch {
    return [];
  }
}

const done = new Set();
let queue = [...SEED];
let round = 0;
while (queue.length) {
  round += 1;
  let added = 0;
  for (const q of queue) {
    done.add(q);
    for (const f of search(q)) {
      if (seen.has(f.id)) continue;
      seen.set(f.id, Object.fromEntries(["id", "name", "ref", "description"].map((k) => [k, Object.hasOwn(f, k) ? f[k] : ""])));
      added += 1;
    }
  }
  const byName = [...seen.values()].sort((x, y) => byCodePoint(x.name, y.name)); // a stable sort: equal names keep the order found
  writeFileSync(OUT, JSON.stringify(byName, null, 1), "utf8");
  console.log(`round ${round}: ${queue.length} queries, +${added}, total ${seen.size}`);
  const tokens = new Set();
  for (const f of seen.values()) {
    tokens.add(f.name);
    for (const w of f.name.split(BREAKS)) if (Array.from(w).length >= 2) tokens.add(w);
  }
  queue = [...tokens].filter((t) => !done.has(t)).sort(byCodePoint);
  if (added === 0) break;
}
console.log(`TOTAL ${seen.size}`);
