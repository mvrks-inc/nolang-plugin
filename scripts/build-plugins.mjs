#!/usr/bin/env node
// Build the plugin package (plugins/nolang) from the sources of truth (packages/cli, skills/, agents/, hooks/, antigravity/).
// The Claude Code and Codex manifests carry no `version`: Claude Code then takes the commit as the plugin's version, so
// every pushed commit reaches users on update (a fixed version keeps them on their copy until someone bumps it).
// Antigravity's Marketplace lists only a plugin with a `version`, so its manifest gets the bootstrap's version
// (packages/cli/package.json): bump it on every release, or Antigravity does not see the update.
// The CLI body (including the docs) is not in the package — the NoLang server serves it at `agent/client/` and
// the bootstrap fetches it on every start.
// The package has no MCP connection (clients without a shell connect to the hosted MCP as a connector).
// Codex copies only the plugin directory into its cache, so the CLI (bootstrap) and the skills are real files inside the
// package (no symlinks).
// hooks/ is written for Claude Code. Codex finds hooks/hooks.json too (it asks the user once whether to trust the hooks),
// but the approval hook's decision has no effect there.
// Antigravity reads its own files from antigravity/: .antigravity-plugin/plugin.json (it takes precedence over the other
// manifests there), .antigravity-plugin/README.md (the Marketplace page), hooks.json at the package root (only the approval
// hook: the notification and the wake-up hooks read Claude Code's events) and the logo. The subagents in agents/ are written
// for Claude Code (its model names and tools), so the package keeps them in claude-agents/, which the Claude Code manifest
// names, and not in agents/, which Antigravity would load.
// LICENSE at the repo root is copied into the plugin package.
// `--check` writes nothing and only verifies that the package matches the sources, that it holds nothing else, that the
// Claude Code and Codex manifests have no `version` or MCP connection and that the Claude Code manifest lists every
// subagent (for CI; exits 1 on drift).
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PLUGIN = "nolang";
const CLI_FILES = ["nolang.mjs", "package.json"]; // package.json carries the version the bootstrap reports
const MANIFESTS = [".claude-plugin/plugin.json", ".codex-plugin/plugin.json"]; // written by hand; the build does not touch them
const CLAUDE_AGENTS = "claude-agents"; // where the package keeps agents/ (the Claude Code manifest lists each file in it)
// Not copied into the package
const IGNORED = new Set([".DS_Store"]);
const keep = (src) => !IGNORED.has(src.split("/").pop());

async function buildInto(pluginDir) {
  await rm(join(pluginDir, "cli"), { recursive: true, force: true });
  for (const name of CLI_FILES) await cp(join(ROOT, "packages/cli", name), join(pluginDir, "cli", name));
  // The Claude Code hooks. A plugin's hooks/hooks.json is read when the plugin is enabled
  await rm(join(pluginDir, "hooks"), { recursive: true, force: true });
  await cp(join(ROOT, "hooks"), join(pluginDir, "hooks"), { recursive: true, filter: keep });
  await rm(join(pluginDir, "skills"), { recursive: true, force: true });
  await cp(join(ROOT, "skills"), join(pluginDir, "skills"), { recursive: true, filter: keep });
  // The subagents that take the roles for `nolang make --engine subagents` (read by Claude Code only)
  await rm(join(pluginDir, CLAUDE_AGENTS), { recursive: true, force: true });
  await cp(join(ROOT, "agents"), join(pluginDir, CLAUDE_AGENTS), { recursive: true, filter: keep });
  await cp(join(ROOT, "LICENSE"), join(pluginDir, "LICENSE"));
  // Antigravity
  const { version } = JSON.parse(await readFile(join(ROOT, "packages/cli/package.json"), "utf8"));
  const source = JSON.parse(await readFile(join(ROOT, "antigravity/plugin.json"), "utf8"));
  // `version` goes right after `description`
  const manifest = Object.fromEntries(Object.entries(source).flatMap((entry) => (entry[0] === "description" ? [entry, ["version", version]] : [entry])));
  await rm(join(pluginDir, ".antigravity-plugin"), { recursive: true, force: true });
  await mkdir(join(pluginDir, ".antigravity-plugin"), { recursive: true });
  await writeFile(join(pluginDir, ".antigravity-plugin/plugin.json"), JSON.stringify(manifest, null, 2) + "\n");
  await cp(join(ROOT, "antigravity/README.md"), join(pluginDir, ".antigravity-plugin/README.md"));
  await cp(join(ROOT, "antigravity/hooks.json"), join(pluginDir, "hooks.json"));
  await rm(join(pluginDir, "assets"), { recursive: true, force: true });
  await cp(join(ROOT, "antigravity/assets"), join(pluginDir, "assets"), { recursive: true, filter: keep });
}

async function listFiles(dir, prefix = "") {
  const found = new Map();
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (IGNORED.has(entry.name)) continue;
    const rel = prefix + entry.name;
    if (entry.isDirectory()) for (const [k, v] of await listFiles(join(dir, entry.name), rel + "/")) found.set(k, v);
    else found.set(rel, await readFile(join(dir, entry.name)));
  }
  return found;
}

async function check() {
  const real = join(ROOT, "plugins", PLUGIN);
  const tmp = await mkdtemp(join(tmpdir(), "nolang-build-"));
  try {
    // Build into an empty dir that holds only the hand-written manifests, so a file that the build does not make
    // (an MCP setting, a leftover) shows up as extra
    const expected = join(tmp, PLUGIN);
    for (const manifest of MANIFESTS) await cp(join(real, manifest), join(expected, manifest));
    await buildInto(expected);
    const [have, want] = await Promise.all([listFiles(real), listFiles(expected)]);
    const drift = [];
    for (const [path, body] of want) if (!have.has(path) || !have.get(path).equals(body)) drift.push(`${have.has(path) ? "changed" : "missing"} ${path}`);
    for (const path of have.keys()) if (!want.has(path)) drift.push(`extra ${path}`);
    for (const manifest of MANIFESTS) {
      const json = JSON.parse(have.get(manifest) ?? "{}");
      if ("mcpServers" in json) drift.push(`mcpServers in ${manifest} (the package has no MCP connection)`);
      if ("version" in json) drift.push(`version in ${manifest} (a fixed version keeps users on their copy; the commit is the version)`);
    }
    const agents = [...want.keys()].filter((path) => path.startsWith(`${CLAUDE_AGENTS}/`)).map((path) => `./${path}`).sort();
    const listed = [...(JSON.parse(have.get(".claude-plugin/plugin.json") ?? "{}").agents ?? [])].sort();
    if (JSON.stringify(listed) !== JSON.stringify(agents)) drift.push(`"agents" in .claude-plugin/plugin.json is not the files in ${CLAUDE_AGENTS}/ (${agents.join(", ")})`);
    if ("version" in JSON.parse(await readFile(join(ROOT, "antigravity/plugin.json"), "utf8"))) drift.push("version in antigravity/plugin.json (the build takes it from packages/cli/package.json)");
    return drift;
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

if (process.argv.includes("--check")) {
  const drift = await check();
  if (drift.length) {
    console.error(`plugins/${PLUGIN} differs from the sources (run npm run build):\n  ${drift.slice(0, 20).join("\n  ")}${drift.length > 20 ? `\n  …and ${drift.length - 20} more` : ""}`);
    process.exit(1);
  }
  console.error(`plugins/${PLUGIN}: matches the sources`);
  process.exit(0);
}
await buildInto(join(ROOT, "plugins", PLUGIN));
console.error(`built plugins/${PLUGIN}`);
