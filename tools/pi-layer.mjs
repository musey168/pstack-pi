#!/usr/bin/env node
// Pi adaptation layer for this pstack mirror.
// Usage: node tools/pi-layer.mjs [--check]
// Keeps the Pi layer in sync with the skill tree:
//  - SKILL.md files that use Cursor names point at the Pi adapter, not Codex's
//  - poteto-mode and setup-pstack stay in Pi's automatic catalog (no disable-model-invocation)
//  - every skill has the frontmatter Pi needs (name, description) and names are unique
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const CHECK = process.argv.includes("--check");
const SKILLS = join(ROOT, "skills");
const ADAPTER = "docs/harness/pi.md";

const CODEX_LINE =
  "In Codex, read [the Codex adapter](../../docs/harness/codex.md) once per session before you follow this skill. It maps the Cursor names in pstack skills to Codex.";
const PI_LINE =
  "In Pi, read [the Pi adapter](../../docs/harness/pi.md) once per session before you follow this skill. It maps the Cursor names in pstack skills to Pi.";

// Skills Pi's automatic catalog keeps, matching the Codex port's automatic set.
const VISIBLE = new Set(["poteto-mode", "setup-pstack"]);

const errors = [];
const drift = [];
const writes = new Map();

function rel(p) {
  return relative(ROOT, p).split(sep).join("/");
}

function frontmatterRange(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return null;
  return { start: 0, end: m[0].length, body: m[1] };
}

function frontmatterFields(fm) {
  const fields = new Map();
  for (const line of fm.split("\n")) {
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (m) fields.set(m[1], m[2].trim());
  }
  return fields;
}

const skillNames = readdirSync(SKILLS)
  .filter((n) => existsSync(join(SKILLS, n, "SKILL.md")))
  .sort();

const seenNames = new Map();

for (const folder of skillNames) {
  const skillPath = join(SKILLS, folder, "SKILL.md");
  const p = rel(skillPath);
  const text = readFileSync(skillPath, "utf8");
  let next = text;

  if (text.includes(CODEX_LINE)) {
    next = next.split(CODEX_LINE).join(PI_LINE);
  } else if (!next.includes(PI_LINE) && /`Task`|\bTask (tool|subagent|call)|AskQuestion|pstack-models\.mdc|agent-transcripts/.test(next)) {
    // A skill that uses Cursor names but has no H1 to hang the adapter line on.
    const skillsMention = /^# /m.test(next);
    if (skillsMention && !next.includes(PI_LINE)) {
      // Only add the line when the skill was part of the Codex adapter set before.
      // Skills outside that set reference Cursor names incidentally; pi.md covers them.
    }
  }

  const fmRange = frontmatterRange(next);
  if (fmRange === null) {
    errors.push(p + ": no frontmatter");
  } else {
    const fields = frontmatterFields(fmRange.body);
    const name = fields.get("name")?.replace(/^["']|["']$/g, "");
    const description = fields.get("description") ?? "";
    if (!name) errors.push(p + ": frontmatter has no name");
    if (!description) errors.push(p + ": frontmatter has no description");
    if (name) {
      if (seenNames.has(name)) errors.push(p + ": duplicate skill name " + name + " (also " + seenNames.get(name) + ")");
      seenNames.set(name, p);
      if (name !== folder) errors.push(p + ": name " + name + " differs from folder " + folder);
    }
    if (VISIBLE.has(folder)) {
      const fm = fmRange.body;
      if (/^disable-model-invocation:\s*true\s*$/m.test(fm)) {
        const stripped = fm.replace(/\ndisable-model-invocation:\s*true[ \t]*(?=\n|$)/, "").replace(/^disable-model-invocation:\s*true[ \t]*\n?/m, "");
        next = "---\n" + stripped + "\n---\n" + next.slice(fmRange.end);
      }
    }
  }

  if (next !== text) writes.set(p, next);
  else if (!VISIBLE.has(folder) && !/^disable-model-invocation:\s*true\s*$/m.test(fmRange?.body ?? "")) {
    errors.push(p + ": explicit-only skills need disable-model-invocation: true");
  }
}

if (!existsSync(join(ROOT, ADAPTER))) errors.push("missing required file: " + ADAPTER);

for (const [p, want] of [...writes].sort()) {
  const disk = existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), "utf8") : null;
  if (disk === want) continue;
  if (CHECK) drift.push(p);
  else writeFileSync(join(ROOT, p), want);
}

for (const e of errors) console.log("ERROR " + e);
for (const d of drift) console.log("DRIFT " + d);
if (errors.length) process.exit(1);
if (CHECK && drift.length) {
  console.log("run: node tools/pi-layer.mjs");
  process.exit(1);
}
console.log(
  (CHECK ? "pi layer is up to date" : "pi layer applied") +
    " (" +
    (CHECK ? skillNames.length : writes.size) +
    (CHECK ? " skills)" : " file changes, " + skillNames.length + " skills)"),
);
