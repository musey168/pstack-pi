# pstack in Pi

pstack skills use Cursor names. In Pi, read this whole file once per session (about 170 lines; do not stop at a `head` cut), then apply these mappings wherever a skill or its references use those names. `<pstack>` is the installed folder that holds `skills/`, `docs/` and `agents/` (the skill catalog's `location` points at `<pstack>/skills/<name>/SKILL.md`; go up two levels from the skill folder). Use the tools and argument schemas the current session exposes. Clients can expose different tools. Test log and known gaps: [pi-audit.md](pi-audit.md).

Pi agents get direct file and shell tools (`read`, `write`, `edit`, `bash`) and, behind code mode, namespaced tools called as `tools.<namespace>__<name>(args)` inside a script. `api("<namespace>")` lists a namespace's tools and their signatures.

## Install

The skills in this repo are already adapted: each one that uses Cursor names carries the Pi adapter line, and `poteto-mode` and `setup-pstack` have `disable-model-invocation` removed so Pi keeps them in the automatic catalog.

```sh
mkdir -p ~/.config/pi/skills
ln -sfn <pstack> ~/.config/pi/skills/pstack-pi
```

Link the package root, not `skills/`: then a skill's catalog path is `~/.config/pi/skills/pstack-pi/skills/<name>/SKILL.md`, and the relative links inside `SKILL.md` (`../<name>/SKILL.md`, `../../docs/...`, `../../agents/...`) resolve lexically to `<pstack>/docs/...` without needing to resolve the link first. Pi reads user skills from `~/.config/pi/skills` and `~/.agents/skills`; it walks into the link and finds the 60 `SKILL.md` files under `skills/`. The Global `pi.prompt.skills` thing must also have its Home folder skills switch on, or no user skill reaches any prompt. The 58 explicit-only skills carry `disable-model-invocation: true`: Pi leaves them out of the prompt's automatic catalog, still offers them by `@` mention, and the model can read them by path.

`tools/pi-router.md` is an optional standing routing instruction (Chinese, like the Codex port's `tools/codex-router.md`). On a Pi with the `musey.pstack` plugin (or the text pasted into `~/.config/pi/AGENTS.md` or a Pi instructions thing), non-trivial tasks route through `poteto-mode` without being named. Without it, Pi still sees `poteto-mode` in the automatic catalog, but no instruction makes it the default for every task.

Companion plugins on this Pi (all optional; use them when the tools are present, fall back to the notes here when not):

- `musey.tasks` (formerly `powerpack.tasks`) — the session todo list: direct tool `task_list` (kind tools `musey__tasks__list__make/read/set_status/set_priority` in code mode).
- `superdao.automations` — timed, webhook and watched-folder automations that wake a session with a prompt: tools `superdao__automations__automation__make/read/change/switch/run/runs/times`.
- `thurstonsand.sessions` (Pi Sessions) — cross-session history: direct tools `session_search`, `session_recall`, `session_launch`.
- `fu5ha.web-access` — web research: direct tools `web_search`, `fetch_content`, `get_search_content`, `source_check`.
- `cursor-team-kit` skills `deslop`, `control-ui`, `control-cli` live in `<pstack>/skills-extra/` (MIT, from `cursor/plugins`) and are offered in the automatic catalog like any skill.

## Tools and invocation

| Cursor | Pi |
| --- | --- |
| `Task` | `pi__subagents__tools__spawn` (in code mode: `tools.pi__subagents__tools__spawn(...)`). |
| `AskQuestion` | `pi__things__workspace__ask({ question, choices?, why? })`: asks people in this session, returns a receipt at once, and the answer arrives as a message, so independent work goes on meanwhile. When the tool is absent (some subagents, places with things tools off), ask in your reply. `worker.md`'s rule stands: subagents never ask a person. |
| Open a todolist | Use the direct `task_list` tool (`musey.tasks`, a clean fork of `powerpack.tasks`): omit `tasks` to read, pass `tasks` with stable ids to replace the session checklist (keep one `in_progress` while pending work remains). When a playbook starts, create the checklist first with its steps; update it as phases land. In code mode use the kind tools `musey__tasks__list__make/read/set_status/set_priority`. The checklist shows in a session side pane and a compact summary returns after compaction. If the plugin is off or the tool is missing, keep the checklist in your working notes instead and say so. |
| Run another pstack skill (`/name` or "the **name** skill") | Read `<pstack>/skills/<name>/SKILL.md` directly and follow it. Most pstack skills are explicit-only and absent from the automatic catalog. When telling the person how to invoke one, say `@<name>` in the composer (Pi expands a mentioned skill inline, hidden ones included), not a Cursor slash command. |
| Cursor's `/loop` command (repeat a check on an interval or event) | Use `superdao.automations` (tools `superdao__automations__automation__make/read/change/switch/run/runs/times`, behind code mode). `make({ name, prompt, when, workspace? })` creates an automation: `when` is `once` (`at` local date-time), `daily`/`weekdays`/`weekly` at `HH:MM`, `interval` (`minutes`), an rrule `rule`, `webhook`, or a watched folder; `times({ when })` previews the next runs without making anything. At each run the plugin sends `prompt` to the session's main conversation (`target.session`: `new` chat or `one` chat woken each time); webhook and file runs start read-only unless `tools: "all"` is set. External webhooks need Pi's public address (`pi__public_address__address`); a local call needs no token. Limits: default 12 runs/hour, 10s apart, missed runs catch up once within 6h. Never claim a schedule is armed without making one and reading back its `next` times. A loop the person only watches (poll PR checks) can instead be a watcher subagent messaging you on the event. |
| Custom Mode (keep `poteto-mode` on every turn) | Pi attaches a skill per message. Put the standing route in the `musey.pstack` plugin (a prompt section), or paste `tools/pi-router.md` into `~/.config/pi/AGENTS.md` / a Pi instructions thing. Mention `@poteto-mode` when the person wants it on one message. |
| `Read`, `Grep`, `Glob`, `Bash` | Pi's `read`, `write`, `edit` and `bash` tools. Use `rg` for searches. |
| `create-skill`, `deslop`, `control-cli`, `control-ui` | `deslop`, `control-ui`, `control-cli` are shipped as skills in `<pstack>/skills-extra/<name>/SKILL.md` (MIT, from `cursor/plugins/cursor-team-kit`); read them like any pstack skill. `create-skill` is Cursor's built-in: write a skill's `SKILL.md` per Pi's layout below. For UI, the control-ui skill's browser harness can use the session's `ego-browser` skill or a browser plugin. |
| Web search / page reading | Direct tools from `fu5ha.web-access`: `web_search({ queries, numResults?, recencyFilter?, includeContent? })`, `fetch_content({ url | urls })`, `get_search_content({ responseId, query?, findText? })`, `source_check({ claim })`. Cite what you fetched; never invent a URL. |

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

The sheet on this install adds two conventions on top of the Cursor shape:

- **Day/night values**: a role line's value may be `<day entries> | <night entries>` (each side one value or a comma-separated panel list). Use the left side from 08:00 to 21:59 local time and the right side from 22:00 to 07:59; check the clock with `date '+%H%M'` before spawning. This is how `qwen4-max` (daytime) and `qwen3.8-max` / `qwen3.8-flash` (night, 40% off) are routed without a scheduler.
- **Extra lines**: `hard escalation` (only for genuinely hard architecture design or long-chain reasoning; overrides the role's line) and `mechanical` (summaries, classification, extraction only; never real code). The provider id in the sheet is the `provider` field from `pi__providers__model_provider__models` (`e0aa6d9d-...` = `bailian-cli` on this Pi). Models in the sheet's `# Avoid` comment are never picked.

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
| `plugins/cache/` | Pi has no plugin cache path for skills. pstack skills are read through `~/.config/pi/skills/pstack-pi`, a link to the git checkout: edit the file there and commit, or copy the skill to `~/.config/pi/skills/<name>/` for a personal variant. Never edit anything under `node_modules`. |
| `.cursor/rules/`, always-applied rules | Global `~/.config/pi/AGENTS.md`, a project `AGENTS.md`, or a Pi instructions thing. The model sheet above is the exception. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | Read `<pstack>/<path>`; give the public URL to the person when they need a link. |
| `agent-transcripts/`, `~/.cursor/projects/<slug>/...` | Pi Sessions (`thurstonsand.sessions`) gives every agent direct tools over this Pi's transcript index: 
- `session_search({ query?, files?, repo?, cwd?, time?, sort?, kind?, limit? })`: finds sessions and subagents (archived ones too; `kind: "user"` excludes helpers); a hit carries `session_id` (a subagent's is `session:conversation`, pass it unchanged), name, snippet, relation and parent.
- `session_recall({ session, question })`: asks a question about that session; returns matching excerpts, recent entries and file paths from the target's transcript. It cannot inspect the target's working tree and can miss details on long transcripts.
- `session_launch({ title, briefing, project?, shared? })`: starts a new session from a briefing and sends it at once.
Older sessions are indexed once their worker opens; open one (or search again after it was opened) before relying on it. The plugin is for single-user Pis and ignores sharing rules. For this conversation's own earlier messages, `pi__context__tools__search` / `read` still work (also after compaction or handoff). Never open Pi's server database (`store.sqlite`, `search.sqlite`) directly. |

What this means per skill:

- **recall**, **reflect**, **automate-me**: use `session_search` (scope by query, files, repo, cwd, time window) then `session_recall` on the promising sessions; `kind: "subagent"` reaches helper chats. For this conversation itself use `pi__context__tools__search` / `read`. If the plugin is absent, fall back to what the person supplies plus this conversation. Never substitute another workspace's history unless scoped in.
- **show-me-your-work** and **eval**: verify the log against live state (git, files, rerun the checks the log claims); `session_recall` shows transcript excerpts but no tool-call rows, so per-tool-call audit rows and candidate-transcript adherence checks still cannot be read back. Check each candidate's output folder and rerun its checks instead. Do not promise what the harness does not expose.
- **session-pickup**: find the prior session with `session_search` and ask it with `session_recall`, then check live git and forge state. `session_launch` starts a fresh child session when a briefing should carry the work.
- **worktree-cleanup**: `scripts/worktree-audit.sh` reads Cursor history, so on Pi its `LAST_CHAT` column is always `-` and the `verify-recent-chat` bucket never fires (the script degrades cleanly). It still classifies by size, age, merge state, uncommitted work and forge PR state. A worktree that looks `safe` may have recent activity the audit cannot see: list the bucket output to the person, and confirm before deleting as the skill says.

## Cursor-only features

Cursor Automations map to `superdao.automations` on this Pi: time schedules (once, daily, weekdays, weekly, interval, rrule), webhook triggers (`POST /x/superdao.automations/hook/<id>`; token, GitHub HMAC or Standard Webhooks proof; read-only unless `tools: "all"`) and watched folders; settings and run history live on the Automations page in the coding rail. External calls need Pi's public address; localhost calls may use the `none` proof. Cursor cloud-agent dashboards have no Pi equivalent. A workflow step with no Pi substitute is marked `Skipped in Pi: <step>. <reason>.` and independent steps continue; a step that depends on the missing result stays blocked. **make-bot-ui** still needs a bot webhook (Cursor's `update_state` routine creation and `SendToUser` secret-request do not exist in Pi): skip its routine-creation steps unless the person supplies a webhook URL and sender key by another channel, and say what is missing; with those, build the page, serve it locally (`bash` + `pi__ports__forwards`) and bind it to Tailscale.

Bugbot findings on a GitHub PR are normal review threads: Bugbot is a GitHub app and works without the Cursor editor, so read its comments through `gh` (or the GitHub plugin) and triage them with `references/bugbot-triage.md`. If no Bugbot check exists, omit steps that start or await it and report that omission; alternatives are any PR review bot (CodeRabbit, Greptile, self-hosted PR-Agent) or a GitHub Actions reviewer (claude-code-action, codex-action), and a Pi subagent posted through `gh`. Retain the workflow's own review and verification requirements. For a built-in PR tool, use the forge command the workflow gives, subject to the person's authorization.

`ketchup-video` needs a video pipeline Pi does not ship; on this install the person does not use it, so do `ketchup` in text when asked to catch up.

**autonomous-run / autopilot / babysit / shipping / visual-parity** lean on `environment: "cloud"` and `/loop`. In Pi they run as local subagents and in-turn checks: parallel owners or verifiers get their own worktrees, a watcher subagent messages you on the event, and a `superdao.automations` schedule or webhook can wake the session later. Long unattended work only keeps running while the session's worker and the machine stay up; a loop with no Pi substitute is skipped and reported.

Pi keeps its own permission and access rules (the person's AGENTS.md, the session's roles, tool switches). A missing driver, unsupported feature, or declined operation is not permission to weaken a required check or claim it passed.
