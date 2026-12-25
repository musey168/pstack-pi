# pstack in Pi

pstack skills use Cursor names. In Pi, read this file once per session. Apply these mappings wherever a skill or its references use those names. `<pstack>` is the installed folder that holds `skills/`, `docs/` and `agents/` (the skill catalog's `location` points at `<pstack>/skills/<name>/SKILL.md`; go up two levels from the skill folder). Use the tools and argument schemas the current session exposes. Clients can expose different tools.

Pi agents get direct file and shell tools (`read`, `write`, `edit`, `bash`) and, behind code mode, namespaced tools called as `tools.<namespace>__<name>(args)` inside a script. `api("<namespace>")` lists a namespace's tools and their signatures.

## Install

The skills in this repo are already adapted: each one that uses Cursor names carries the Pi adapter line, and `poteto-mode` and `setup-pstack` have `disable-model-invocation` removed so Pi keeps them in the automatic catalog.

```sh
mkdir -p ~/.config/pi/skills
ln -sfn <pstack> ~/.config/pi/skills/pstack-pi
```

Link the package root, not `skills/`: then a skill's catalog path is `~/.config/pi/skills/pstack-pi/skills/<name>/SKILL.md`, and the relative links inside `SKILL.md` (`../<name>/SKILL.md`, `../../docs/...`, `../../agents/...`) resolve lexically to `<pstack>/docs/...` without needing to resolve the link first. Pi reads user skills from `~/.config/pi/skills` and `~/.agents/skills`; it walks into the link and finds the 60 `SKILL.md` files under `skills/`. The Global `pi.prompt.skills` thing must also have its Home folder skills switch on, or no user skill reaches any prompt. The 58 explicit-only skills carry `disable-model-invocation: true`: Pi leaves them out of the prompt's automatic catalog, still offers them by `@` mention, and the model can read them by path.

`tools/pi-router.md` is an optional standing routing instruction (Chinese, like the Codex port's `tools/codex-router.md`). Paste it into `~/.config/pi/AGENTS.md` or a Pi instructions thing so non-trivial tasks route through `poteto-mode` without being named. Without it, Pi still sees `poteto-mode` in the automatic catalog, but no instruction makes it the default for every task.

## Tools and invocation

| Cursor | Pi |
| --- | --- |
| `Task` | `pi__subagents__tools__spawn` (in code mode: `tools.pi__subagents__tools__spawn(...)`). |
| `AskQuestion` | `pi__things__workspace__ask({ question, choices?, why? })`: asks people in this session, returns a receipt at once, and the answer arrives as a message, so independent work goes on meanwhile. When the tool is absent (some subagents, places with things tools off), ask in your reply. `worker.md`'s rule stands: subagents never ask a person. |
| Open a todolist | Pi has no todo or plan tool. Copy the playbook's steps into a short checklist in your working notes (or a markdown document thing when a person watches a long multi-phase run) and tick it at each phase. Do not claim a todo tool call. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<pstack>/skills/<name>/SKILL.md` directly and follow it. Most pstack skills are explicit-only and absent from the automatic catalog. When telling the person how to invoke one, say `@<name>` in the composer (Pi expands a mentioned skill inline, hidden ones included), not a Cursor slash command. |
| Cursor's `/loop` command (repeat a check on an interval or event) | Pi has no `/loop` command and no built-in timer or self-wake. Closest substitutes: a watcher subagent that blocks on the event (`gh pr checks --watch`, a `terminals` session, a poll capped to the turn) and messages you with `send` when it fires, while you keep doing other work; or finish the bounded checks inside the current turn. For a time-only heartbeat with no event, run a bounded poll in `bash`/`terminals` within the turn, or ask the person to nudge the session. Never claim a `/loop` is armed. A workflow step that strictly needs an unattended wake after the turn ends is marked `Skipped in Pi: <step>. No self-wake without an event.` |
| Custom Mode (keep `poteto-mode` on every turn) | Pi attaches a skill per message. Mention `@poteto-mode` again, or put `tools/pi-router.md` in `~/.config/pi/AGENTS.md` (or a Pi instructions thing) as the standing route. |
| `Read`, `Grep`, `Glob`, `Bash` | Pi's `read`, `write`, `edit` and `bash` tools. Use `rg` for searches. |
| `create-skill`, `deslop`, `control-cli`, `control-ui` | Not bundled. Write a skill's `SKILL.md` per Pi's layout below. Clean code directly when no skill matches (for prose, use **unslop**). Run CLI checks through `bash`. Drive UI with the session's browser tools (the ego-browser skill when installed). Report any required live check that cannot run. |

Principle leaves live at `<pstack>/skills/principle-<title>/SKILL.md` (or the name a Principles entry gives). Cursor Custom Modes do not apply in Pi.

When creating or updating a skill, including `automate-me`'s `<handle>-mode`, use Pi's frontmatter: `name`, `description`, and `disable-model-invocation: true` when the skill must stay explicit-only. Pi reads only those three fields. A skill without `description` is skipped; a skill with `disable-model-invocation: true` is hidden from the automatic catalog and still offered by `@`.

## Subagents

Pi's subagent tools are behind code mode, in `pi__subagents__tools`. Spawn, update and stop are the main agent's; a subagent may send, answer and list. No file defines a custom agent in Pi: pass the role in the `task` text, and restrict it with `tools` when needed.

| Cursor | Pi |
| --- | --- |
| `subagent_type: generalPurpose` | `spawn({ name, task })` with no special role. |
| `poteto-agent` | Spawn a subagent whose `task` opens with `Read <pstack>/skills/poteto-mode/worker.md before anything else.` and gives the absolute path of `<pstack>/skills/poteto-mode/SKILL.md`. No custom agent definition exists in Pi. |
| `comment-sicko` | Spawn a reviewer and include the absolute path to `<pstack>/agents/comment-sicko.md` in its `task`, with the scoped diff. |
| `readonly: true` | Give a read-only brief, pass a `tools` allowlist without `write` and `edit` (for example `["read", "bash", "codemode"]`; `[]` leaves code mode with send, answer and list only), and verify the working tree afterward. A brief does not change permissions, and `bash` still writes. |
| `readonly: false` | Omit `tools`: the subagent gets every tool you have. |
| `environment: "cloud"`, `environment: "local"`, `Project worker`, `Cursor cloud agent` | Pi has no cloud agents or Project workers. Run a subagent on this machine, in its own `git worktree` for parallel writers, and give the absolute folder and branch in the `task` (`location: { folder, machine? }` if not yours). It shares the machine and stops if the session's worker or the machine stops; for overnight runs keep the session and machine awake. Omit the Cursor field. |
| `cloud_base_branch` | Put the exact starting branch or commit and the worktree path in the `task`. |
| `run_in_background: true` | Omit. Spawns run beside you; without `wait` the answer arrives later as a message. |
| `model` and reasoning level | `model: { provider, model, thinking }`: `provider` and `model` are ids from `pi__providers__model_provider__models`, `thinking` is `off`, `minimal`, `low`, `medium`, `high`, `xhigh` or `max`. Omit it (or `null`) to inherit the parent. `pi__sessions__session__config()` tells the caller's current model. |
| `resume` | `pi__subagents__tools__send({ to: "<name>", message })` continues an idle subagent. Keep poteto-mode's fresh-subagents rule. |
| `file_attachments` | Put absolute file paths in the `task`. |

Fan out in one script: `Promise.all` over several `spawn({ ..., once: true })` (or `wait: true`) starts them in parallel and resolves each answer; `once: true` archives each one when it answers. `schema` on a waiting spawn gives a structured result. Without `wait`, finish the script and end your turn: answers arrive as `<sender kind="subagent">` messages. Never poll with `answer` or `list`. A subagent's final answer is its report; its `send` is for questions and notes while it works. `stop({ name, archive: true })` stops and puts one away. There is no capacity cap.

`context: "fresh"` (the default) starts the subagent from the task alone, which is also how a different model or effort starts clean. `context: "fork"` starts from your conversation as it was before this turn. `location` defaults to your folder.

If the subagent tools are unavailable (switched off in this place, or code mode is off), report that limitation. Independent tasks can run sequentially, but a required independent review remains unverified until another agent or reviewer performs it. Do not count the parent's own second pass as independent review.

## Models and effort

| Cursor | Pi |
| --- | --- |
| `pstack-models.mdc`, `~/.cursor/rules/pstack-models.mdc` | Read `~/.config/pi/pstack-models.md` when a skill selects models. Pi does not load this sheet as instructions; the model-selecting skills read it. |
| An unconfigured Cursor model default, including `claude-*`, `gemini-*`, `grok-*`, `gpt-*` | Inherit the parent: omit `model`. |
| `auto` or `inherit-parent` | Omit `model` (or pass `null`). Each panel entry is one independent subagent. |
| A configured Pi model | Pass `{ provider, model, thinking }`, only for a provider and model that `pi__providers__model_provider__models` lists. |
| `<model>@<effort>` | In the sheet: `<provider>/<model>@<thinking>`; pass provider, model and thinking separately to `spawn`. |

Sheet shape (role names identical to `setup-pstack`; panel roles take a comma-separated list):

```
# pstack model configuration for Pi. One line per role. Delete a line to inherit the parent.
# Value: <provider>/<model>@<thinking> (both ids from pi__providers__model_provider__models), or inherit-parent / auto.
# defaults: 3
# budget: large (xhigh)
feature, refactoring: inherit-parent
bug-fix: inherit-parent
perf-issue: inherit-parent
hillclimb: inherit-parent
judgment and prose: inherit-parent
arena runners: inherit-parent, inherit-parent, inherit-parent
arena cross-judge pool: inherit-parent, inherit-parent
swarm workers: inherit-parent
interrogate reviewers: inherit-parent, inherit-parent, inherit-parent
```

Keep role names identical to `setup-pstack`. A bare model inherits the session's thinking level unless the row names one. A value of `auto` or `inherit-parent` means omit `model`. If a spawn rejects a model, never pass it again: fall back per the calling skill (the role's line, the skill's fallback, another confirmed model of the same family, then inherit), and say what was substituted. A model the session's providers do not offer is never available, however a skill's default reads.

With no `~/.config/pi/pstack-models.md`, every role inherits the parent model and nothing breaks; the Cursor default slugs the skills print (`claude-*`, `gemini-*`, `grok-*`, `gpt-*`) are never passed. On this install the only provider is whatever `pi__providers__model_provider__models` lists; a single provider can still hold several vendor families (`deepseek-*`, `qwen*`, `glm-*`), which are different vendors for Arena's cross-judge rule.

### setup-pstack

Follow the skill's steps with these substitutions:

- **Detect:** `pi__providers__model_provider__models({})` lists every provider's `provider` id and its models (`model`, `name`, `reasoning`). Offer those provider/model pairs and thinking levels `low` through `xhigh`. Never write a pair you did not confirm. If the tool is unavailable, offer only `inherit-parent` and `auto`.
- **Load:** read `~/.config/pi/pstack-models.md`, not a Cursor rule. Keep its existing budget and role values.
- **Defaults:** Pi has no bundled vendor models. For unconfigured roles use `inherit-parent` (keep panel list lengths). Changing the budget does not override inherited roles; say so.
- **Budget, show and confirm:** the same three labels (`large` — xhigh, `medium` — high, `small` — medium). Show every role with provider/model@thinking and panel size. Prefer `pi__things__workspace__ask` with choices when available; otherwise ask in your reply.
- **Write:** write `~/.config/pi/pstack-models.md` with the `# defaults: 3` line, the `# budget` line and one line per role. No Cursor frontmatter. Change only that file, never `AGENTS.md`.
- **Confirm:** the next model-selecting pstack skill reads the sheet. Continue the optional verification-skill offers with Pi paths (`.pi/skills/` for a project skill, `~/.config/pi/skills/` for a personal one).

## Paths and history

| Cursor | Pi |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | Project skills in `.pi/skills/` (Pi also reads `.agents/skills/` in the project and its parent folders up to the git root); personal skills in `~/.config/pi/skills/` (and `~/.agents/skills/`). |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | Use the installed `<pstack>` path (the real path behind `~/.config/pi/skills/pstack-pi`). |
| `.cursor/rules/`, always-applied rules | Global `~/.config/pi/AGENTS.md`, a project `AGENTS.md`, or a Pi instructions thing. The model sheet above is the exception. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | Read `<pstack>/<path>`; give the public URL to the person when they need a link. |
| `agent-transcripts/`, `~/.cursor/projects/<slug>/...` | Pi keeps conversations in its own store, not as readable transcript files. Use `pi__context__tools__search` and `pi__context__tools__read` for this conversation's earlier messages (they also work after a compaction or handoff). For another conversation or session, ask the person for the material, or use `pi__agent_to_agent__messages` when the other side is a peer agent session. Never open Pi's server database (`store.sqlite`, `search.sqlite`) directly: it is internal and holds other people's private chats. |

What this means per skill:

- **recall**, **reflect**, **automate-me**: the history source is this conversation, read through `pi__context__tools__search` / `read`. It quotes user and assistant messages, not tool calls or results. When a step needs another chat's transcript, mark it `Skipped in Pi: <step>. <reason>.` or ask the person for the material. Never substitute another workspace's history.
- **show-me-your-work** and **eval**: verify the log against live state (git, files, rerun the checks the log claims). `pi__context__tools` quotes messages, not tool calls or results, so per-tool-call transcript rows and candidate-transcript adherence checks cannot be read back; check each candidate's output folder and rerun its checks instead. Do not promise what the harness does not expose.
- **session-pickup**: rebuild from whatever the person supplies plus live git and forge state; this conversation's context tools cover the rest.
- **worktree-cleanup**: `scripts/worktree-audit.sh` reads Cursor history, so on Pi its `LAST_CHAT` column is always `-` and the `verify-recent-chat` bucket never fires (the script degrades cleanly). It still classifies by size, age, merge state, uncommitted work and forge PR state. A worktree that looks `safe` may have recent activity the audit cannot see: list the bucket output to the person, and confirm before deleting as the skill says.

## Cursor-only features

Cursor Automations, routine webhooks, and Cursor cloud-agent dashboards have no direct Pi equivalent. Mark the affected step `Skipped in Pi: <step>. <reason>.` and continue independent steps. A step that depends on the missing result stays blocked. This includes **make-bot-ui**, which is built on Cursor Automations (`update_state` routine creation, `SendToUser` secret-request, `api2.cursor.sh` webhook URLs): skip it unless the person already has a webhook endpoint they host, and say what is missing. Pi can still build the page, serve it locally (`bash` + `pi__ports__forwards`) and bind it to Tailscale if the person supplies a real webhook URL and sender key by another channel; never invent one.

Bugbot findings on a GitHub PR are normal review threads: read them through the forge CLI. If no Bugbot check exists, omit steps that start or await it and report that omission. Retain the workflow's own review and verification requirements. For a built-in PR tool, use the forge command the workflow gives, subject to the person's authorization.

`ketchup-video` needs a video pipeline Pi does not ship: do `ketchup` in text unless the session has tools to make the video (for example the html widget or canvas tools) and the person wants one.

**autonomous-run / autopilot / babysit / shipping / visual-parity** lean on `environment: "cloud"` and `/loop`. In Pi they run as local subagents and in-turn checks: parallel owners or verifiers get their own worktrees, a watcher subagent messages you on the event, and long unattended work only keeps running while the session's worker stays up. A loop that needs to wake after the turn ends with no event is skipped and reported.

`cursor-team-kit` (`/deslop`, `control-ui`, `control-cli`) is a separate Cursor plugin not installed with pstack. In Pi, clean code directly (for prose, **unslop**), drive UI with the session's browser tools (ego-browser when installed), and run CLI checks through `bash`; report any live check that cannot run.

Pi keeps its own permission and access rules (the person's AGENTS.md, the session's roles, tool switches). A missing driver, unsupported feature, or declined operation is not permission to weaken a required check or claim it passed.
