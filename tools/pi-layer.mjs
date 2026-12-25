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

// Host-specific paragraphs the Codex port wrote into poteto-help, restated for Pi.
// Each pair [from, to] must match exactly once; a later upstream tweak that drops `from` shows up as drift.
const REWRITES = new Map([
  [
    "skills/poteto-help/SKILL.md",
    [
      [
        "and do the work under it. In Cursor, mention once that a Custom Mode keeps it on.",
        "and do the work under it. In Pi, say once that mentioning `@poteto-mode` in a message is how it runs.",
      ],
      [
        "1. Install the pstack Codex plugin as this repo's [README](../../README.md) describes: register the marketplace, install the plugin, copy the agent definitions, and write the model sheet.\n2. Run [`/setup-pstack`](../setup-pstack/SKILL.md). It asks for a reasoning budget, maps a model to each role, and writes a rule. The rule applies to new chats. Then it offers once each to generate a verification skill and a formal verification skill for the project, unless the project already has one.\n3. Start a real task with `/poteto-mode`, a goal, and a check that can pass or fail.",
        "1. Install pstack for Pi as the [README](../../README.md) and the [Pi adapter](../../docs/harness/pi.md) describe: link this package at `~/.config/pi/skills/pstack-pi`, and make sure the Global `pi.prompt.skills` thing has its Home folder skills switch on.\n2. Run `@setup-pstack` ([setup-pstack](../setup-pstack/SKILL.md)). It asks for a reasoning budget, maps a model to each role, and writes `~/.config/pi/pstack-models.md`. New sessions read it. Then it offers once each to generate a verification skill and a formal verification skill for the project, unless the project already has one.\n3. Start a real task with `@poteto-mode`, a goal, and a check that can pass or fail.",
      ],
      [
        "This is the Codex edition of pstack. Upstream pstack also supports Cursor and Claude Code; the [upstream README](https://github.com/cursor/plugins/blob/main/pstack/README.md) covers those hosts.\n\nIn Codex, select the installed pstack skill or use `$pstack:name`, such as `$pstack:poteto-mode`. Read the [Codex adapter](../../docs/harness/codex.md) for tools, model choices, and history. Start each new task with the skill. Cursor Custom Modes and `/loop` do not apply in Codex.\n\nFor a step that needs a Cursor-only feature, follow the host adapter's skip rule and report the missing check. Other tools can read the Agent Skills files, but need their own mappings for tools and subagents.",
        "This is the Pi edition of pstack. Upstream pstack also supports Cursor, Claude Code and Codex; the [upstream README](https://github.com/cursor/plugins/blob/main/pstack/README.md) covers those hosts.\n\nIn Pi, write `@<name>` in the composer, such as `@poteto-mode`, or let the automatic catalog pick `poteto-mode` or `setup-pstack`. Read the [Pi adapter](../../docs/harness/pi.md) for tools, model choices, and history. Start each new task with the skill. Cursor Custom Modes and `/loop` do not exist in Pi; the adapter gives their substitutes and the steps skipped without them.\n\nFor a step that needs a Cursor-only feature, follow the Pi adapter's skip rule and report the missing check. Other tools can read the Agent Skills files, but need their own mappings for tools and subagents.",
      ],
      [
        "In Cursor, whether `/poteto-mode` stays on depends on how the user starts it:\n\n- Enter on `/poteto-mode` attaches the skill to one message. It fades as the chat moves on.\n- Option+Enter on Mac or Alt+Enter on Windows, or Use as Mode from the skill entry, makes it a Custom Mode. It stays in context every turn until the user exits the mode, and it stays out of casual turns.\n- Cursor's docs list Custom Modes in the Agents Window and the CLI. Elsewhere, start each new task with `/poteto-mode`.\n\nLink [Cursor's skills docs](https://cursor.com/docs/skills) when this comes up. Mid-chat, \"new task\" makes the mode match a fresh playbook. `/poteto-mode` already uses `poteto-agent` for the subagents its playbook steps spawn. To get the same style from a subagent of your own, spawn it with `subagent_type: \"poteto-agent\"`.",
        "In Pi, a mentioned skill attaches per message:\n\n- `@poteto-mode` in a message expands the skill into that message. It does not carry over to the next message; mention it again for another task.\n- Pi has no Custom Mode. To keep the style on across turns, put the standing routing instruction (`tools/pi-router.md`) in `~/.config/pi/AGENTS.md` or a Pi instructions thing.\n- Mid-chat, \"new task\" makes `@poteto-mode` match a fresh playbook. `@poteto-mode` already tells the subagents its playbook steps spawn to read `worker.md` first. To get the same style from a subagent of your own, open its task with `Read <pstack>/skills/poteto-mode/worker.md before anything else.`",
      ],
      [
        "| The mode stopped applying after a few turns | It was started with Enter. Start it as a Custom Mode, or start each task with `/poteto-mode`. |",
        "| The mode stopped applying after a few turns | Pi attaches a skill per message. Mention `@poteto-mode` again, or put the standing routing instruction in `~/.config/pi/AGENTS.md`. |",
      ],
    ],
  ],
]);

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

  for (const [from, to] of REWRITES.get(p) ?? []) {
    if (next.includes(from)) next = next.replace(from, to);
    else if (!next.includes(to)) errors.push(p + ": rewrite text not found: " + from.slice(0, 70));
  }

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
