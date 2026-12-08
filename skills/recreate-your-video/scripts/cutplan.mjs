#!/usr/bin/env node
// Where the NoLang cuts break, from the reference's transitions and silences (no API; node only).
//
//   node cutplan.mjs <analysis.json> <transcribe.json> [--out cuts.json] [--bgm auto|weak|strong] [--offset s]
//
// <analysis.json> is what `nolang observe analyze` wrote for the reference, over the same range as the transcription
// (`nolang transcribe --from F --to T` and `observe analyze --from F --to T`): its times are the original's seconds and
// the ledger counts from the start of the range, so the range's start (analysis.json's "range"[0]) is taken off;
// --offset sets that second by hand. For every two neighbouring sentences of the ledger (lines with words; wordless lines
// between them are skipped), it finds the gap from the voice end of the first to the voice start of the next, and counts
// the reference's transitions in it (the starts of analyze's shots: cuts and dissolves, at 10 frames a second):
//   1   the transition is the cut boundary; the rest of the gap goes as [silence:] on the line before / after
//   2+  each transition is a boundary, and each shot between two of them is a voiceless cut (`@n: [silence:…]`)
//   0   no boundary: do not split cuts where there is no transition
// The video's head (before the first voice) and tail (after the last) count as gaps too. With no line with words (or no
// transcription), every transition is a boundary. Transitions outside every gap are listed in "inside" with their line:
// no boundary there (switch the footage on the word, `[<#a][>#b]`).
//
// Voice end / start:
//   weak BGM    the sound between analyze's silences (below -40 dBFS for 0.3 s or more, at 0.05 s), each sounding stretch
//               given to the ledger line it overlaps most (sound in a wordless line is not voice; a stretch counts
//               at most 0.3 s past its line's edges); a transition within 0.1 s of the gap counts
//   strong BGM  the silences cannot see the gaps; the ledger's edges ([silence:] notes taken off), and a transition counts
//               only within 0.2 s of them
// With --bgm auto it is chosen per gap: weak where analyze found a silence that overlaps the gap (or the head / tail),
// strong where it found none (fast talk with no breath, or music under the gap). Each gap's choice is its "bgm".
// The transitions are at 0.1 s (analyze's 10 fps): put each boundary on the frame of the shot change you see in
// analyze's sheets when it matters to the frame.
// Results are JSON on stdout (and in --out): "bgm" (weak, strong or mixed), "gaps" (after / before, bgm = ledger line numbers, voice_end, voice_start,
// transitions, kind, boundaries, silence_before / silence_after, voiceless_cuts), "inside" and "boundaries" (all of them).
import { readFileSync, writeFileSync } from "node:fs";

const USAGE = "usage: node cutplan.mjs <analysis.json> <transcribe.json> [--out cuts.json] [--bgm auto|weak|strong] [--offset s]";
const WEAK_TOL = 0.1;
const STRONG_TOL = 0.2;

const WS = "\\t-\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const LINE = new RegExp(`(?<![^\\n])[0-9]+\\. ([^${WS}]+) \\| \\[([0-9.]+)-([0-9.]+)\\] duration=[0-9]+ms ([^\\n]*)(?![^\\n])`, "gu");
const r3 = (x) => Math.round(x * 1000) / 1000;

function ledger(path) {
  let text = readFileSync(path, "utf8").replace(/\r\n?/g, "\n");
  if (path.endsWith(".json")) text = JSON.parse(text).brief ?? "";
  const out = [];
  for (const m of text.matchAll(LINE)) {
    const t = m[4].trim();
    const lead = /^\[silence:(\d+)ms\]/.exec(t);
    const tail = /\[silence:(\d+)ms\]$/.exec(t);
    out.push({
      s: Number(m[2]),
      e: Number(m[3]),
      words: t.replace(/\[.*?\]|\(.*?\)|\s/gu, "").length > 0,
      lead: lead ? Number(lead[1]) / 1000 : 0,
      tail: tail && t !== tail[0] ? Number(tail[1]) / 1000 : 0,
    });
  }
  return out;
}

function parse(argv) {
  const a = { pos: [], out: null, bgm: "auto", offset: null };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === "-h" || v === "--help") return null;
    if (v === "--out") a.out = argv[++i];
    else if (v === "--bgm") a.bgm = argv[++i];
    else if (v === "--offset") a.offset = Number(argv[++i]);
    else a.pos.push(v);
  }
  if (a.pos.length !== 2 || !["auto", "weak", "strong"].includes(a.bgm) || Number.isNaN(a.offset)) return null;
  return a;
}

const a = parse(process.argv.slice(2));
if (!a) {
  console.log(USAGE);
  process.exit(process.argv.length > 2 && !process.argv.includes("--help") && !process.argv.includes("-h") ? 2 : 0);
}
const an = JSON.parse(readFileSync(a.pos[0], "utf8"));
if (!Array.isArray(an.shots) || !Array.isArray(an.range)) {
  console.error("the first argument must be the analysis.json of `nolang observe analyze`");
  process.exit(2);
}
const off = a.offset ?? an.range[0];
const dur = r3(an.range[1] - off);
const cuts = an.shots.slice(1).map((sh) => r3(sh.start - off)).filter((t) => t > 0 && t < dur);
const silences = (an.silences ?? []).map(([s, e]) => [s - off, e - off]).filter(([s, e]) => e > 0 && s < dur);
const L = ledger(a.pos[1]);

const emit = (res) => {
  const s = JSON.stringify(res, null, 1);
  if (a.out) writeFileSync(a.out, s, "utf8");
  console.log(s);
};

const words = L.flatMap((ln, k) => (ln.words ? [k] : []));
if (!words.length) {
  emit({ bgm: a.bgm, duration: dur, transitions: cuts, gaps: [], inside: [], boundaries: cuts });
  process.exit(0);
}

const edgeEnd = (k) => L[k].e - L[k].tail;
const edgeStart = (k) => L[k].s + L[k].lead;
const pairs = [[null, words[0]], ...words.slice(0, -1).map((k, i) => [k, words[i + 1]]), [words.at(-1), null]];
const overlaps = (x0, x1, y0, y1) => Math.min(x1, y1) - Math.max(x0, y0) > 0;
const seen = ([i, j]) => {
  const g0 = i === null ? 0 : edgeEnd(i);
  const g1 = j === null ? dur : edgeStart(j);
  return silences.some(([s, e]) => overlaps(s, e, g0 - 0.3, g1 + 0.3));
};
const gapBgm = pairs.map((p) => (a.bgm === "auto" ? (seen(p) ? "weak" : "strong") : a.bgm));
const kinds = [...new Set(gapBgm)];
const bgm = kinds.length === 1 ? kinds[0] : "mixed";

// sounding stretches = the complement of the silences; each belongs to the ledger line it overlaps most
// (and to a neighbour it covers by more than 0.15 s)
const own = new Map();
if (gapBgm.includes("weak")) {
  const segs = [];
  let t = 0;
  for (const [s, e] of [...silences].sort((x, y) => x[0] - y[0])) {
    if (s - t >= 0.06) segs.push([t, s]);
    t = Math.max(t, e);
  }
  if (dur - t >= 0.06) segs.push([t, dur]);
  for (const [x, y] of segs) {
    const ov = L.flatMap((ln, k) => (y > ln.s && x < ln.e ? [[Math.min(y, ln.e) - Math.max(x, ln.s), k]] : []));
    if (!ov.length) continue;
    const best = ov.reduce((p, q) => (q[0] > p[0] || (q[0] === p[0] && q[1] > p[1]) ? q : p))[1];
    for (const [o, k] of ov) {
      if (k === best || o > 0.15) {
        if (!own.has(k)) own.set(k, []);
        own.get(k).push([Math.max(x, L[k].s - 0.3), Math.min(y, L[k].e + 0.3)]);
      }
    }
  }
}
const vEnd = (k, w) => (w && own.has(k) ? Math.max(...own.get(k).map((p) => p[1])) : edgeEnd(k));
const vStart = (k, w) => (w && own.has(k) ? Math.min(...own.get(k).map((p) => p[0])) : edgeStart(k));

const used = new Set();
const gaps = pairs.map(([i, j], n) => {
  const weak = gapBgm[n] === "weak";
  const tol = weak ? WEAK_TOL : STRONG_TOL;
  const end = i === null ? 0 : vEnd(i, weak);
  const start = j === null ? dur : vStart(j, weak);
  const g = { after: i === null ? null : i + 1, before: j === null ? null : j + 1, bgm: gapBgm[n], voice_end: r3(end), voice_start: r3(start) };
  const lo = i !== null ? end - tol : 0;
  const hi = j !== null ? start + tol : dur;
  const sc = !weak || start - end >= 0.02 ? cuts.filter((t) => lo <= t && t <= hi && !used.has(t)) : [];
  sc.forEach((t) => used.add(t));
  g.transitions = sc;
  g.kind = sc.length > 1 ? "2+" : String(sc.length);
  g.boundaries = sc;
  if (sc.length) {
    g.silence_before = i !== null ? r3(Math.max(0, sc[0] - end)) : null;
    g.silence_after = j !== null ? r3(Math.max(0, start - sc.at(-1))) : null;
    g.voiceless_cuts = sc.slice(0, -1).map((x, n) => [x, sc[n + 1]]);
  }
  return g;
});
const inside = cuts.filter((t) => !used.has(t)).map((t) => {
  const k = L.findIndex((ln) => ln.s <= t && t < ln.e);
  return { t, line: k < 0 ? null : k + 1 };
});
emit({
  bgm,
  offset: off,
  duration: dur,
  transitions: cuts,
  gaps,
  inside,
  boundaries: [...new Set(gaps.flatMap((g) => g.boundaries))].sort((x, y) => x - y),
});
