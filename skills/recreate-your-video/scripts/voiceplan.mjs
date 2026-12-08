#!/usr/bin/env node
// Stage 2 of choosing each role's voice: write the test script where the candidates read the original's lines (no API; node only).
//
//   node voiceplan.mjs <plan2.json> <draft_dir>
//       -> draft_dir/design.txt and timeline.txt (1 candidate per cut, no BGM, 1 s between lines; each cut starts with 2.5 s and ends with 1.5 s of silence, so a cut takes its lines + 4 s) and
//          draft_dir/keys.json (the role, label, voice id and manner of each cut, in order).
//
// The whole choice, in order:
//   1. nolang observe voices <original> <roles.json> <out_dir> <search.json>… [--n 8] [--language <video language>]
//        search.json = the stdout of `nolang assets search speaker "<description>" --language <video language> --limit 20`
//        saved as it is (search several descriptions per role to widen the pool). Per role, it lists the voices of the role's
//        gender by pitch difference (semitones) with formant and range ratios, measured on their previews.
//        The previews read other sentences in another manner: use this only to choose the candidates for stage 2.
//   2. node voiceplan.mjs <plan2.json> <draft_dir> -> `nolang draft check` -> render the test video.
//   3. nolang observe voicetest <test video or its id> <original> <roles.json> <draft_dir>/keys.json <out_dir>
//        per role, each candidate's pitch difference (semitones), range of intonation and its ratio to the original's, and
//        the largest formant difference (F1-F3, %).
//
// roles.json = {"roles": {"<role>": {"segs": [[start s, end s], ...], "gender": "female|male", "cur": "<current voice id or null>"}}}
//   segs are the spans of that role's lines in the original (from the transcription; prefer lines with little BGM; 3 s or more per role).
// plan2.json = {"roles": {"<role>": {"lines": ["the original's line", ...], "cands": [["<label>", "<voice id>", "<manner or null>", "<speed % or null>"], ...]}}}
//   3-5 candidates per role from the top of stage 1 (and the current voice, to compare).
//
// This measures pitch, intonation and formants, not who the voice sounds like: there is no voice-likeness model in it. The agent
// cannot hear: write "chosen by measurement, not listened to" and let the user listen.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const USAGE = "usage: node voiceplan.mjs <plan2.json> <draft_dir>";

// JSON with every object as a Map in the order written. A plain object would move number-like keys (a role named "2") to the front,
// and the cuts follow the order of the roles. Keys get a prefix while parsing so that none is number-like.
function parseInOrder(text) {
  const marked = text.replace(/"(?:[^"\\]|\\.)*"(\s*:)?/g, (token, colon) => (colon ? `"_${token.slice(1)}` : token));
  const ordered = (value) => {
    if (Array.isArray(value)) return value.map(ordered);
    if (value === null || typeof value !== "object") return value;
    return new Map(Object.entries(value).map(([key, inner]) => [key.slice(1), ordered(inner)]));
  };
  return ordered(JSON.parse(marked));
}

// JSON on one line with ", " between items (the form keys.json has always had)
function oneLine(value) {
  return Array.isArray(value) ? `[${value.map(oneLine).join(", ")}]` : JSON.stringify(value);
}

const [planPath, dir] = process.argv.slice(2);
if (!planPath || !dir || planPath === "-h" || planPath === "--help") {
  console.error(USAGE);
  process.exit(planPath === "-h" || planPath === "--help" ? 0 : 2);
}
mkdirSync(dir, { recursive: true });
const roles = parseInOrder(readFileSync(planPath, "utf8")).get("roles");
const timeline = ["#v2"];
const design = ["#v2", "canvas 1080x1920 bg=#101418", "sfx off", "lint off=text_only_cut,sparse_cut", ""];
const body = [];
const keys = [];
let n = 0;
for (const [role, plan] of roles) {
  const lines = plan.get("lines");
  for (const [label, voiceId, manner, speed] of plan.get("cands")) {
    n += 1;
    const cut = `c${String(n).padStart(2, "0")}`;
    timeline.push(`cast ${cut} = id=${voiceId}` + (speed ? ` speed=${speed}%` : "") + (manner ? ` manner="${manner}"` : ""));
    keys.push([role, label, voiceId, manner]);
    design.push(`section#${cut}`, `p#${cut}_n(left: 0px; top: 820px; width: 1080px; text-align: center; font-size: 90px; color: #FFFFFF) ${cut}`, "");
    body.push(`*** ${cut}`);
    lines.forEach((line, j) => {
      body.push(`@${cut}: [silence:${j === 0 ? 2500 : 1000}ms]${line}` + (j === lines.length - 1 ? "[silence:1500ms]" : ""));
    });
    body.push("");
  }
}
timeline.push("silence head=0ms tail=0ms", "", ...body);
writeFileSync(join(dir, "design.txt"), design.join("\n"), "utf8");
writeFileSync(join(dir, "timeline.txt"), timeline.join("\n"), "utf8");
writeFileSync(join(dir, "keys.json"), oneLine(keys), "utf8");
console.log(`${n} cuts`);
