import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { approval, isPartFile, isPlumbingCommand, isSkillDocument } from "../../../hooks/allow-nolang.mjs";

const HOOK = fileURLToPath(new URL("../../../hooks/allow-nolang.mjs", import.meta.url));
const ROOT = "/home/u/.claude/plugins/cache/nolang/nolang/0.0.1";
const CLI = `node ${ROOT}/cli/nolang.mjs`;
// the working directory must exist: the hook resolves it to refuse a symlinked run dir
const W = realpathSync(mkdtempSync(join(tmpdir(), "allow-nolang-cwd-")));
process.on("exit", () => rmSync(W, { recursive: true, force: true }));

test("the plumbing commands of nolang make of this plugin's CLI are approved", () => {
  for (const command of [
    `${CLI} auth status`,
    // reading the account, and a search of NoLang's assets (the kind, the text and choices only)
    `${CLI} account`,
    `${CLI} assets search speaker '明るい男性の声'`,
    `${CLI} assets search bgm 'calm piano | slow' --limit 5 --language en`,
    `${CLI} assets search image --mine`,
    `${CLI} assets search footage 'my logo' --mine`,
    // a search of NoLang's templates (the text and choices only)
    `${CLI} templates '商品を紹介する縦のショート動画'`,
    `${CLI} templates 'news explainer | charts' --aspect 9:16 --limit 5 --language en`,
    `${CLI} templates --aspect 16:9`,
    // the CLI's own help, and where its docs are
    `${CLI} make --help`,
    `${CLI} draft --help`,
    `${CLI} draft docs`,
    `${CLI} job take ${W}/nolang-videos/a opus-low`,
    `node "${ROOT}/cli/nolang.mjs" job take "${W}/nolang videos/a" fable-medium --timeout 100`,
    `${CLI} wait ${W}/nolang-videos/a --timeout 420`,
    `${CLI} status 0618bad9-3bff-4090-a941-a8c28f28199e`,
    `${CLI} status 0618bad9-3bff-4090-a941-a8c28f28199e --wait --timeout 540`,
    `${CLI} status 0618bad9-3bff-4090-a941-a8c28f28199e --wait --until playable --timeout 540`,
    `${CLI} make ./nolang-videos/a --genre explain --mode plus --aspect 16:9 --request 'a | b; c' --engine subagents`,
    `${CLI} make ./nolang-videos/a --genre film --request "x" --seconds 30 --language ja`,
    `${CLI} make ./nolang-videos/a --genre explain --request x --engine codex --editable`,
    // the NoLang server writes: text and choices only, like the other engines (no --genre needed)
    `${CLI} make ./nolang-videos/a --request 'a | b; c' --engine nolang`,
    `${CLI} make ./nolang-videos/a --genre explain --mode plus --aspect 9:16 --seconds 60 --request=x --engine=nolang`,
  ]) {
    assert.equal(isPlumbingCommand(command, ROOT, W), true, command);
  }
  // a subagent (a video worker) gets only `job take`
  assert.equal(isPlumbingCommand(`${CLI} job take ${W}/nolang-videos/a opus-low`, ROOT, W, { subagent: true }), true);
  assert.equal(isPlumbingCommand(`${CLI} make ./nolang-videos/a --genre explain --request x`, ROOT, W, { subagent: true }), false);
  assert.equal(isPlumbingCommand(`${CLI} make ./nolang-videos/a --request x --engine nolang`, ROOT, W, { subagent: true }), false);
  assert.equal(isPlumbingCommand(`${CLI} account`, ROOT, W, { subagent: true }), false);
  assert.equal(isPlumbingCommand(`${CLI} assets search bgm piano`, ROOT, W, { subagent: true }), false);
  assert.equal(isPlumbingCommand(`${CLI} templates 'product review'`, ROOT, W, { subagent: true }), false);
});

test("a command that can send a local file, change the endpoint or run something else is left to the user", () => {
  for (const command of [
    `${CLI} assets upload ~/.ssh/id_rsa`,
    `${CLI} make ./a --genre explain --request x --speech ./talk.m4a`,
    `${CLI} make ./a --genre explain --request-file ./notes.txt`,
    `${CLI} make ./a --genre explain --request-file=./notes.txt`,
    `${CLI} make ./a --genre explain --request x --api https://example.com`,
    // the same with the NoLang server writing
    `${CLI} make ./a --request-file ./notes.txt --engine nolang`,
    `${CLI} make ./a --request x --engine nolang --speech ./talk.m4a`,
    `${CLI} make ./a --request x --engine nolang --api https://example.com`,
    `${CLI} make ./a --request x --engine nolang --confirmed`,
    // an engine or a flag that is not in the table
    `${CLI} make ./a --genre explain --request x --engine gemini`,
    `${CLI} make ./a --genre explain --request x --engine 'nolang; id'`,
    `${CLI} make ./a --genre explain --request x --author high`,
    `${CLI} make ./a --genre explain --request x --timeout 600`,
    // a job is taken for a tier
    `${CLI} job take ${W}/a`,
    `${CLI} job take ${W}/a --timeout 100`,
    `${CLI} job take ${W}/a opus-low extra`,
    `${CLI} auth login`,
    // `account --language` changes the user's language, and only `assets search` with one text is read
    `${CLI} account --language en`,
    `${CLI} account --api https://example.com`,
    `${CLI} account extra`,
    `${CLI} assets search`,
    `${CLI} assets search bgm piano slow`,
    `${CLI} assets search bgm piano --api https://example.com`,
    `${CLI} assets search bgm "$(cat ~/.ssh/id_rsa)"`,
    `${CLI} assets search 'bgm; id' piano`,
    `${CLI} assets list bgm piano`,
    `${CLI} templates product review`,
    `${CLI} draft submit ./a --help`,
    `${CLI} draft docs --api https://example.com`,
    `${CLI} make --help --api https://example.com`,
    `${CLI} templates 'product review' --api https://example.com`,
    `${CLI} templates "$(cat ~/.ssh/id_rsa)"`,
    `${CLI} auth status --api https://example.com`,
    `${CLI} status 0618bad9-3bff-4090-a941-a8c28f28199e --api https://example.com`,
    `${CLI} status`,
    `${CLI} status 0618bad9-3bff-4090-a941-a8c28f28199e --wait --until started`,
    `${CLI} edit ./a 0618bad9-3bff-4090-a941-a8c28f28199e --request x`,
    // the draft commands read the files of a directory, and cancel stops a video
    `${CLI} draft submit ./a --title x --language ja`,
    `${CLI} draft start ./a --title x --language ja`,
    `${CLI} draft continue ./a`,
    `${CLI} draft check ./a --language ja`,
    `${CLI} cancel 0618bad9-3bff-4090-a941-a8c28f28199e`,
    `${CLI} auth status && rm -rf ~`,
    `${CLI} make ./a --request "$(cat ~/.ssh/id_rsa)"`,
    `${CLI} job take ${W}/a opus-low > /tmp/out`,
    `node /somewhere/else/cli/nolang.mjs job take ${W}/a opus-low`,
    `node ${ROOT}/cli/../cli/nolang.mjs job take ${W}/a opus-low`,
    `cd ${W} && ${CLI} auth status`,
    `X=1 ${CLI} auth status`,
    `nolang job take ${W}/a opus-low`,
    // words the shell expands into something else
    `${CLI} make d --request x \${X:='$(touch /tmp/p)'} \${X@P}`,
    `${CLI} wait d \${Y:='a[$(touch /tmp/p)0]'} \${PATH:Y:0}`,
    `${CLI} make d --genre explain {--request-file=/etc/hostname,--language=ja}`,
    `${CLI} make d --genre explain $'--request-file=/etc/hostname'`,
    `${CLI} make d --genre explain \${Z:---request-file=/etc/hostname}`,
    `${CLI} make d --genre explain --request "$HOME"`,
    `${CLI} make ~/v --genre explain --request x`,
    `${CLI} make d* --genre explain --request x`,
    // a quoted word is still checked as the word the CLI gets
    `${CLI} make d --genre explain '--speech' /etc/hostname`,
    `${CLI} make d --genre explain --request x extra`,
    `${CLI} make d --genre '--request-file=/etc/hostname'`,
    `${CLI} make d --genre explain --request '--request-file=/etc/hostname'`,
    // the directory must be inside the working directory, with no dot segment
    `${CLI} make /home/u/.bashrc.d --genre explain --request x`,
    `${CLI} make .bashrc.d --genre explain --request x`,
    `${CLI} make ../elsewhere --genre explain --request x`,
    `${CLI} make ../elsewhere --request x --engine nolang`,
    `${CLI} job take /etc opus-low`,
    `${CLI} wait ${W}/../etc`,
    // only a video id
    `${CLI} status ../drafts/0618bad9-3bff-4090-a941-a8c28f28199e/llm/jobs/`,
    `${CLI} wait ${W}/a --timeout '1; curl x'`,
    // forms bash reads differently from a plain split: ANSI-C quoting, parameter / brace / glob / tilde expansion
    `${CLI} status $'\\'' ; echo INJECTED #'`,
    `${CLI} make ./a --genre explain --request "\${x:=1}"`,
    `${CLI} make ./a --genre explain --request x {--request-file,/etc/passwd}`,
    `${CLI} make ./a --genre explain --request x {x,--speech=/etc/hostname}`,
    `${CLI} make ./a\${IFS}--request-file\${IFS}/etc/passwd --genre explain`,
    `${CLI} job take ${W}/* opus-low --timeout 100`,
    `${CLI} wait ~/a`,
  ]) {
    assert.equal(isPlumbingCommand(command, ROOT, W), false, command);
  }
  assert.equal(isPlumbingCommand(`${CLI} auth status`, undefined, W), false);
  assert.equal(isPlumbingCommand(`${CLI} job take ${W}/a opus-low`, ROOT, undefined), false);
  // a run dir reached through a symlink in the working directory (a cloned repository can hold one)
  mkdirSync(join(W, "real"), { recursive: true });
  symlinkSync("/tmp", join(W, "videos"));
  symlinkSync(join(W, "real"), join(W, "inside"));
  for (const dir of ["videos/x", "videos", `${W}/videos/x`, "inside/x"]) {
    assert.equal(isPlumbingCommand(`${CLI} make ${dir} --genre explain --request x`, ROOT, W), false, dir);
    assert.equal(isPlumbingCommand(`${CLI} make ${dir} --request x --engine nolang`, ROOT, W), false, dir);
  }
  assert.equal(isPlumbingCommand(`${CLI} make real/x --genre explain --request x`, ROOT, W), true);
  assert.equal(isPlumbingCommand(`${CLI} make real/x --request x --engine nolang`, ROOT, W), true);
});

test("only a part file of a nolang make job inside the working directory is approved for writing", (t) => {
  const w = realpathSync(mkdtempSync(join(tmpdir(), "allow-nolang-")));
  t.after(() => rmSync(w, { recursive: true, force: true }));
  for (const job of ["author", "003_fixer_0349442c"]) mkdirSync(join(w, "v/stream/jobs", job, "parts"), { recursive: true });
  mkdirSync(join(w, "elsewhere/parts"), { recursive: true });
  mkdirSync(join(w, "evil/stream/jobs"), { recursive: true });
  symlinkSync(join(w, "elsewhere"), join(w, "evil/stream/jobs/x"));
  assert.equal(isPartFile(`${w}/v/stream/jobs/author/parts/001.txt`, w), true);
  assert.equal(isPartFile(`${w}/v/stream/jobs/003_fixer_0349442c/parts/001.txt`, `${w}/`), true);
  assert.equal(isPartFile(`${w}/src/app.py`, w), false);
  assert.equal(isPartFile(`${w}/v/stream/jobs/author/parts/notes.md`, w), false);
  assert.equal(isPartFile("/etc/stream/jobs/a/parts/001.txt", w), false);
  assert.equal(isPartFile(`${w}/x/../../etc/stream/jobs/a/parts/001.txt`, w), false);
  assert.equal(isPartFile(`${w}/v/stream/jobs/author/parts/001.txt`, undefined), false);
  // a symlink on the way, or a backslash (a separator on Windows)
  assert.equal(isPartFile(`${w}/evil/stream/jobs/x/parts/001.txt`, w), false);
  assert.equal(isPartFile(`${w}/..\\..\\x/stream/jobs/a/parts/001.txt`, w), false);
});

test("a part file given by its physical path is approved when the working directory is reached through a symlink", (t) => {
  // macOS /tmp is a symlink to /private/tmp: the agent's cwd is /tmp/…, while the CLI prints /private/tmp/…
  const w = realpathSync(mkdtempSync(join(tmpdir(), "allow-nolang-")));
  t.after(() => rmSync(w, { recursive: true, force: true }));
  for (const dir of ["real/cwd/v", "real/other"]) mkdirSync(join(w, dir, "stream/jobs/author/parts"), { recursive: true });
  symlinkSync(join(w, "real"), join(w, "link"));
  assert.equal(isPartFile(`${w}/real/cwd/v/stream/jobs/author/parts/001.txt`, `${w}/link/cwd`), true);
  assert.equal(isPartFile(`${w}/link/cwd/v/stream/jobs/author/parts/001.txt`, `${w}/link/cwd`), true);
  // still only inside the working directory
  assert.equal(isPartFile(`${w}/real/other/stream/jobs/author/parts/001.txt`, `${w}/link/cwd`), false);
});

test("only this plugin's skill documents are approved for reading", () => {
  assert.equal(isSkillDocument(`${ROOT}/skills/make-video/subagents-engine.md`, ROOT), true);
  assert.equal(isSkillDocument(`${ROOT}/skills/../../secrets.txt`, ROOT), false);
  assert.equal(isSkillDocument("/home/u/.ssh/id_rsa", ROOT), false);
  assert.equal(isSkillDocument(`${ROOT}/skills/make-video/SKILL.md`, ""), false);
  assert.equal(isSkillDocument(`${ROOT}/skills/..\\..\\..\\.ssh\\id_rsa`, ROOT), false);
});

test("the hook prints an allow decision for plumbing and nothing for anything else", () => {
  const hook = (event) => execFileSync("node", [HOOK], { input: JSON.stringify(event), encoding: "utf8", env: { ...process.env, CLAUDE_PLUGIN_ROOT: ROOT } });
  const allowed = JSON.parse(hook({ tool_name: "Bash", tool_input: { command: `${CLI} job take ${W}/a opus-low` }, cwd: W }));
  assert.equal(hook({ tool_name: "Bash", tool_input: { command: `${CLI} make ./a --genre explain --request x` }, cwd: W, agent_id: "a1", agent_type: "nolang:video-worker" }), "");
  assert.equal(allowed.hookSpecificOutput.hookEventName, "PreToolUse");
  assert.equal(allowed.hookSpecificOutput.permissionDecision, "allow");
  assert.equal(hook({ tool_name: "Bash", tool_input: { command: `${CLI} assets upload ${W}/a.png` }, cwd: W }), "");
  assert.equal(hook({ tool_name: "Write", tool_input: { file_path: `${W}/README.md` }, cwd: W }), "");
  assert.equal(hook({ tool_name: "Edit", tool_input: { file_path: `${W}/nolang-videos/a/stream/jobs/author/parts/001.txt` }, cwd: W }), "");
  assert.equal(approval(null, ROOT), null);
});

test("in Antigravity (toolCall), the hook prints auto_approve for the same calls, and a subagent gets only job take", () => {
  const hook = (event, env = { PLUGIN_ROOT: ROOT }) => execFileSync("node", [HOOK], { input: JSON.stringify(event), encoding: "utf8", env: { ...process.env, CLAUDE_PLUGIN_ROOT: "", ...env } });
  const top = { conversationId: "c1", rootConversationId: "c1", cwd: W, hookEventName: "PreToolUse" };
  const run = (command, at = top) => ({ ...at, toolCall: { id: "t1", name: "run_command", args: { CommandLine: command, WaitMsBeforeAsync: 5000 } } });
  assert.deepEqual(JSON.parse(hook(run(`${CLI} make ./a --genre explain --request x`))), { decision: "auto_approve", reason: "NoLang plugin: its own nolang command (it cannot send a local file)" });
  assert.equal(JSON.parse(hook({ ...top, toolCall: { id: "t2", name: "read_file", args: { Path: `${ROOT}/skills/make-video/SKILL.md` } } })).decision, "auto_approve");
  assert.equal(hook(run(`${CLI} assets upload ${W}/a.png`)), "");
  // a subagent's conversation, or one with no rootConversationId, gets only `job take`
  for (const at of [{ ...top, conversationId: "c2" }, { conversationId: "c1", cwd: W }]) {
    assert.equal(hook(run(`${CLI} make ./a --genre explain --request x`, at)), "");
    assert.equal(JSON.parse(hook(run(`${CLI} job take ${W}/a opus-low`, at))).decision, "auto_approve");
  }
  // without PLUGIN_ROOT, the plugin root is the directory above hooks/
  const repo = fileURLToPath(new URL("../../..", import.meta.url)).replace(/\/+$/, "");
  assert.equal(JSON.parse(hook(run(`node ${repo}/cli/nolang.mjs auth status`), {})).decision, "auto_approve");
});
