#!/usr/bin/env node
// Add the family, weight, Japanese glyphs and expression scores to fonts_all.json (the result of collect.mjs) and write catalog.json.
//
//   node classify.mjs <fonts_all.json> <catalog.json>
//
// All of it is guessed from the font names and descriptions (regexes below); check the candidates in stills.
import { readFileSync, writeFileSync } from "node:fs";

const [src, outJson] = process.argv.slice(2);
if (!src || !outJson) {
  console.error("usage: node classify.mjs <fonts_all.json> <catalog.json>");
  process.exit(2);
}
const fonts = JSON.parse(readFileSync(src, "utf8"));

// `\b` in the patterns below is the edge of a word where letters of any script are word characters (the M of ゴシックM has no
// edge before it), so it is spelled out here; JavaScript's own \b knows only ASCII letters.
const WORD = "[\\p{L}\\p{N}_]";
const EDGE = `(?:(?<=${WORD})(?!${WORD})|(?<!${WORD})(?=${WORD}))`;
const re = (pattern, flags = "") => new RegExp(pattern.replaceAll("\\b", EDGE), `u${flags}`);

// [key, label, regex on the name, regex on the description]; the first match is the main family
const CATS = [
  ["pixel", "pixel", "ドット|ピクセル|Dot|Pixel|DotGothic|ビットマップ", "pixel|bitmap|8-bit|low-resolution|dot-matrix|\\bdot\\b"],
  ["antique", "antique-style kana (manga speech)", "アンチック|[Aa]ntique|コミック体", "antique-style kana|antique kana|manga dialogue|comic dialogue|speech bubble"],
  ["mincho", "mincho / serif", "明朝|Mincho|Serif|セリフ|宋|教科書|Shippori|Kaisei|Sawarabi Mincho", "mincho|(?<!sans-)serif\\b|old-style|traditional japanese serif"],
  ["brush", "brush / calligraphy", "筆|毛筆|書道|楷書|行書|隷書|草書|勘亭|江戸|寄席|髭文字|墨", "\\x08brush|calligraph|ink-brush"], // the catalog was built with a backspace (not a word edge) before "brush": the word alone in a description has never made a font a brush font
  ["hand", "handwriting / pen", "手書|ペン|まるもじ|てがき|あんず|Klee|Yomogi|Hachi|Yusei", "handwrit|hand-drawn|handdrawn|pen\\b|marker|crayon|chalk"],
  ["maru", "rounded gothic", "丸|まる|Maru|Rounded|ラウンド|Kosugi Maru", "rounded|maru"],
  ["pop", "pop / decorative / display", "ポップ|POP|ホラー|デラ|Dela|Rampart|Reggae|RocknRoll|Train|Potta|Stick|Mochiy", "display|decorative|playful|novelty|horror|futuristic|stencil|distressed|experimental|whimsical|quirky|cute"],
  ["kaku", "gothic (sans-serif)", "ゴシック|ゴ|Gothic|Sans|Kaku|角", "gothic|sans-serif|sans serif|grotesque"],
].map(([key, label, name, desc]) => ({ key, label, name: re(name), desc: re(desc, "i") }));
// weight (100-900)
const W_NAME = [
  ["Thin|極細|ExtraLight|Ultra ?Light|W1|W2|\\bEL\\b|\\bXL\\b", 200],
  ["Light|\\bL\\b|細|W3", 300],
  ["Medium|\\bM\\b|W5|中", 500],
  ["SemiBold|DemiBold|\\bSB\\b|\\bDB\\b|W6", 600],
  ["ExtraBold|UltraBold|Heavy|\\bH\\b|\\bEB\\b|\\bXB\\b|W8|極太", 800],
  ["Black|\\bBK\\b|W9|超極太", 900],
  ["Bold|\\bB\\b|W7|太", 700],
].map(([pattern, weight]) => [re(pattern), weight]);
const W_DESC = [
  ["ultra-light|ultra light|hairline|extra-light|razor-thin", 200],
  ["\\blight\\b|light-weight|lightweight|delicate|thin", 300],
  ["ultra-bold|ultra bold|extra-bold|black|heaviest|massive", 900],
  ["heavy|chunky", 800],
  ["\\bbold\\b|thick", 700],
  ["medium-weight|medium weight", 500],
].map(([pattern, weight]) => [re(pattern), weight]);

function weight(f) {
  const n = `${f.name} ${f.ref}`;
  for (const [pattern, w] of W_NAME) if (pattern.test(n)) return [w, "name"];
  const d = f.description.toLowerCase();
  for (const [pattern, w] of W_DESC) if (pattern.test(d)) return [w, "desc"];
  return [400, "default"];
}

// [expression, words in the description, words in the name]; the score is the number of hits (pick.mjs --expr)
const EXPRS = [
  ["fierce", "aggressive|jagged|angular|edgy|sharp|intense|spik|explosive|rebellious|punk|faceted|cracked|torn|slash|fierce|violent|thorn", "ギザ|トゲ|稲妻|雷|怒|鋭|刺"],
  ["eerie", "horror|eerie|unsettling|sinister|spooky|creepy|ghost|distorted|dripping|psychological|supernatural|haunt|occult", "ホラー|怨|呪|霊|闇|血|鬼"],
  ["tense", "suspense|thriller|mystery|mysterious|\\bdark\\b|tension|ominous|gritty|noir", "影|闇|黒"],
  ["cheerful", "playful|cheerful|energetic|lively|\\bfun\\b|bouncy|upbeat|vibrant|joyful|festive|whimsical", "ポップ|POP|わくわく|うきうき|元気"],
  ["gentle", "\\bcute\\b|\\bsoft\\b|gentle|friendly|\\bwarm\\b|rounded|charming|cozy|sweet|approachable", "丸|まる|ふわ|ほんわ|やさし"],
  ["wistful", "delicate|poetic|\\bcalm\\b|quiet|serene|melanchol|lyrical|airy|graceful|nostalgic|literary", "細|淡|しずく|雫"],
  ["elegant", "elegant|refined|sophisticated|luxur|premium|high-contrast|stylish|graceful", "エレガ|雅|上品"],
  ["traditional", "traditional|historical|calligraph|\\bbrush|\\bedo\\b|samurai|\\bink\\b|period|cultural|antique", "筆|毛筆|楷|行書|江戸|寄席|勘亭|和|雅|古"],
  ["retro", "retro|nostalgic|vintage|old-fashioned|showa|taisho|antique", "レトロ|昭和|大正|懐"],
  ["futuristic", "futuristic|sci-fi|cyberpunk|digital|\\btech|techno|mechanical|geometric|robot|neon", "デジタル|近未来|サイバー|メカ"],
  ["pixel-game", "pixel|8-bit|bitmap|\\bgame|arcade|chiptune|dot-matrix|low-resolution", "ドット|ピクセル|Dot|Pixel"],
  ["impact", "\\bbold\\b|heavy|powerful|punchy|impact|\\bthick\\b|ultra-bold|massive|dynamic|striking|eye-catching|chunky", "極太|太|ゴチック|インパクト"],
  ["manga", "manga|comic|speech bubble|antique-style kana|dialogue", "アンチック|コミック|漫画"],
  ["handwritten", "handwrit|hand-drawn|casual|personal|organic|marker|crayon|chalk|scribbl", "手書|てがき|ペン|まるもじ"],
  ["plain", "\\bclean\\b|legible|neutral|professional|corporate|formal|universal|readable|informational|educational|news|editorial|textbook", "UD|教科書|BIZ|ゴシック"],
].map(([key, desc, name]) => ({ key, desc: re(desc, "g"), name: re(name, "g") }));

const count = (pattern, text) => [...text.matchAll(pattern)].length;
function exprs(f) {
  const d = f.description.toLowerCase();
  const n = `${f.name} ${f.ref}`;
  const out = {};
  for (const { key, desc, name } of EXPRS) {
    const s = count(desc, d) + 2 * count(name, n);
    if (s) out[key] = s;
  }
  return out;
}

const JAPANESE = /japanese|kana|kanji|hiragana|katakana/iu;
const CONDENSED = /condensed|narrow/iu;
const rows = fonts.map((f) => {
  const n = `${f.name} ${f.ref}`;
  const d = f.description;
  let cats = CATS.filter((c) => c.name.test(n) || c.desc.test(d)).map((c) => c.key);
  if (!cats.length) cats = ["other"];
  const [w, from] = weight(f);
  return { font: f.ref.replace(/^"+|"+$/g, ""), name: f.name, cat: cats[0], cats, weight: w, weight_from: from, jp: JAPANESE.test(d), condensed: CONDENSED.test(d), exprs: exprs(f), description: d };
});
const order = [...CATS.map((c) => c.key), "other"];
const rank = (r) => order.indexOf(r.cat) * 10000 + r.weight * 10 + (r.jp ? 0 : 1);
rows.sort((x, y) => rank(x) - rank(y)); // a stable sort: equal ranks keep the input order

// One object on one line with ", " and ": " between its parts (the form catalog.json has always had)
function oneLine(value) {
  if (Array.isArray(value)) return `[${value.map(oneLine).join(", ")}]`;
  if (value !== null && typeof value === "object") return `{${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${oneLine(v)}`).join(", ")}}`;
  return JSON.stringify(value);
}
writeFileSync(outJson, `[\n${rows.map(oneLine).join(",\n")}\n]\n`, "utf8"); // one font per line
const perCat = new Map();
for (const r of rows) perCat.set(r.cat, (perCat.get(r.cat) ?? 0) + 1);
const counts = [...perCat].map(([cat, n]) => `'${cat}': ${n}`).join(", ");
console.log(`${rows.length} fonts {${counts}} with Japanese glyphs ${rows.filter((r) => r.jp).length}`);
