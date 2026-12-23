#!/usr/bin/env node
// Codex adaptation layer for this pstack mirror.
// Usage: node tools/codex-layer.mjs [--check]
// Keeps derived Codex metadata in sync with the upstream skill tree:
//  - the Codex adapter pointer in SKILL.md files that use Cursor names
//  - skills/<name>/agents/openai.yaml invocation policy
//  - links to files that are not shipped (dropped Cursor-only docs) now point at upstream GitHub
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CHECK = process.argv.includes("--check");
const SKILLS = join(ROOT, "skills");
const ADAPTER = "docs/harness/codex.md";
const ADAPTER_LINE = "In Codex, read [the Codex adapter](../../" + ADAPTER + ") once per session before you follow this skill. It maps the Cursor names in pstack skills to Codex.";
const GITHUB = "https://github.com/cursor/plugins";
const LINK = /\]\(([^)\s]+)\)/g;

const TERMS = [
  /`Task`|\bTask (tool|subagent|call)/,
  /AskQuestion/,
  /\btodo ?list\b/i,
  /generalPurpose/,
  /poteto-agent/,
  /comment-sicko/,
  /readonly: (true|false)|readonly\/Ask/,
  /environment: "(cloud|local)"/,
  /cloud_base_branch/,
  /run_in_background/,
  /`resume`/,
  /file_attachments/,
  /\bclaude-[a-z]+-\d/,
  /\bgrok-\d/,
  /\bgpt-\d/,
  /inherit-parent/,
  /pstack-models\.mdc/,
  /\.cursor\/skills/,
  /\.cursor\/plugins|\.cursor-plugin/,
  /\.cursor\/rules|always-applied rule/,
  /agent-transcripts|\.cursor\/projects/,
  /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/,
];

const errors = [];
const drift = [];
const writes = new Map();

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function rel(p) { return relative(ROOT, p).split(sep).join("/"); }

function desiredPath(path, text) {
  writes.set(path, text);
}

const skillNames = readdirSync(SKILLS).filter((n) => existsSync(join(SKILLS, n, "SKILL.md")));

function classify(skill) {
  const dir = join(SKILLS, skill);
  const others = skillNames.filter((n) => n !== skill).join("|");
  const route = new RegExp("the \\*\\*(" + others + ")\\*\\* skill|`/(" + others + ")`", "g");
  const linksToSkill = (line, name) => line.includes("(../" + name + "/");
  const namesBareSkill = (line) => {
    for (const m of line.matchAll(route)) {
      const name = m[1] ?? m[2];
      if (!linksToSkill(line, name)) return true;
    }
    return false;
  };
  let uses = false;
  for (const p of walk(dir).filter((f) => f.endsWith(".md"))) {
    const text = readFileSync(p, "utf8");
    if (TERMS.some((re) => re.test(text))) uses = true;
    if (text.split("\n").some(namesBareSkill)) uses = true;
  }
  const skillText = readFileSync(join(dir, "SKILL.md"), "utf8");
  const wrap = uses && /^# /m.test(skillText);
  return { uses, wrap };
}

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  return m ? m[1] : "";
}

const OPENAI_YAML = "policy:\n  allow_implicit_invocation: false\n";

for (const skill of skillNames) {
  const skillPath = join(SKILLS, skill, "SKILL.md");
  const p = rel(skillPath);
  const text = readFileSync(skillPath, "utf8");
  const { wrap } = classify(skill);
  let next = text;
  if (wrap && !text.includes(ADAPTER_LINE)) {
    next = text.replace(/^(# .*)\n+/, (m, h1) => h1 + "\n\n" + ADAPTER_LINE + "\n\n");
  }
  if (wrap && !next.includes(ADAPTER_LINE)) errors.push(p + ": uses Cursor names but has no H1 for the adapter line");
  if (next !== text) desiredPath(p, next);
  const fm = frontmatter(text);
  const implicitVisible = skill === "poteto-mode" || skill === "setup-pstack";
  const explicitOnly = !implicitVisible && (/^disable-model-invocation:\s*true\s*$/m.test(fm) || /^paths:/m.test(fm));
  const yamlPath = join(SKILLS, skill, "agents", "openai.yaml");
  const yamlRel = rel(yamlPath);
  if (explicitOnly) {
    if (!existsSync(yamlPath) || readFileSync(yamlPath, "utf8") !== OPENAI_YAML) desiredPath(yamlRel, OPENAI_YAML);
  } else if (existsSync(yamlPath)) {
    errors.push(yamlRel + ": skill is not explicit-only; delete this file if implicit invocation is intended");
  }
}

let upstreamCache = null;
function upstreamKind(target) {
  if (upstreamCache === null) {
    upstreamCache = new Map();
    try {
      const out = execFileSync("git", ["-C", ROOT, "ls-tree", "-r", "-t", "upstream"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
      for (const line of out.split("\n")) {
        const m = line.match(/^\d+ (\w+) [0-9a-f]+\t(.+)$/);
        if (m) upstreamCache.set(m[2], m[1]);
      }
    } catch {
      errors.push("cannot read the upstream branch with git ls-tree; create the upstream branch first");
    }
  }
  return upstreamCache.get(target) === "tree" ? "tree" : upstreamCache.get(target) === "blob" ? "blob" : null;
}

const mdFiles = [
  ...walk(SKILLS).filter((f) => f.endsWith(".md")),
  ...walk(join(ROOT, "agents")).filter((f) => f.endsWith(".md")),
  join(ROOT, ADAPTER),
] .filter((f) => existsSync(f));

for (const file of mdFiles) {
  const r = rel(file);
  const text = readFileSync(file, "utf8");
  let changed = false;
  const next = text.replace(LINK, (link, href) => {
    const targetRaw = href.replace(/[#?].*/, "");
    if (!targetRaw || /^[a-z][a-z0-9+.-]*:/i.test(targetRaw) || targetRaw.startsWith("/")) return link;
    const target = posix.normalize(posix.join(posix.dirname(r), targetRaw)).replace(/\/$/, "");
    if (existsSync(join(ROOT, target))) return link;
    const kind = upstreamKind(target);
    if (!kind) {
      errors.push(r + ": link target missing locally and in upstream: " + href);
      return link;
    }
    changed = true;
    const suffix = href.slice(href.search(/[#?]|$/));
    return "](" + GITHUB + "/" + kind + "/main/pstack/" + target + suffix + ")";
  });
  if (changed) desiredPath(r, next);
}

const forbidden = [".cursor-plugin", "automations", "assets", "docs/guide", "docs/harness/claude-code.md"];
for (const f of forbidden) if (existsSync(join(ROOT, f))) errors.push("should not ship: " + f);

const required = ["plugin.json", ".codex-plugin/plugin.json", ".agents/plugins/marketplace.json", "README.md", "LICENSE", ADAPTER, "docs/harness/codex/sessions.mjs", "docs/harness/codex/worktree-audit.mjs", "agents/poteto-agent.toml", "agents/comment-sicko.toml"];
for (const f of required) if (!existsSync(join(ROOT, f))) errors.push("missing required file: " + f);
for (const f of ["plugin.json", ".codex-plugin/plugin.json", ".agents/plugins/marketplace.json"]) {
  try { JSON.parse(readFileSync(join(ROOT, f), "utf8")); } catch (e) { errors.push(f + ": invalid JSON: " + e.message); }
}

for (const [p, want] of [...writes].sort()) {
  const disk = existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), "utf8") : null;
  if (disk === want) continue;
  if (CHECK) drift.push(p);
  else { mkdirSync(dirname(join(ROOT, p)), { recursive: true }); writeFileSync(join(ROOT, p), want); }
}

for (const e of errors) console.log("ERROR " + e);
for (const d of drift) console.log("DRIFT " + d);
if (errors.length) process.exit(1);
if (CHECK && drift.length) { console.log("run: node tools/codex-layer.mjs"); process.exit(1); }
console.log(CHECK ? "codex layer is up to date (" + skillNames.length + " skills)" : "codex layer applied (" + (writes.size) + " file changes, " + skillNames.length + " skills)");
