# pstack for Codex and Pi

> **Pi:** the `pi` branch carries a Pi adaptation layer on top of the Codex port. Install and mappings: [docs/harness/pi.md](docs/harness/pi.md). It also ships `cursor-team-kit`'s `deslop`, `control-ui` and `control-cli` under `skills-extra/` (MIT, from `cursor/plugins`). `node tools/pi-layer.mjs --check` keeps the pstack skill tree in sync; the Codex material below still applies to the `main` branch.
>
> Companion Pi Roam plugins used with these skills: `musey.pstack` (standing routing, in [`musey168/pi-roam-plugins`](https://github.com/musey168/pi-roam-plugins)), plus community `superdao.automations`, `powerpack.tasks`, `thurstonsand.sessions`, `fu5ha.web-access` (see `docs/harness/pi.md`).

[Lauren Tan's pstack](https://github.com/cursor/plugins/tree/main/pstack) (0.15.51), ported to OpenAI Codex. The skill text stays as close to upstream as possible; only the Codex-required layer is added.

## Repo layout

- `upstream` branch: upstream `cursor/plugins/pstack` verbatim (0.15.51, commit `aa9d1df`, 2026-12-04).
- `main` branch (default): upstream + the Codex adaptation layer. This is the installable plugin.

## Install

```bash
# 1. Register this repo as a Codex marketplace and install the plugin
codex plugin marketplace add musey168/pstack-codex
codex plugin add pstack@pstack-codex

# 2. Copy the custom subagents (Codex plugins cannot bundle agents)
mkdir -p ~/.codex/agents
cp ~/.codex/plugins/cache/pstack-codex/pstack/*/agents/*.toml ~/.codex/agents/

# 3. Model sheet (optional; without it every role inherits the session model)
cp ~/.codex/plugins/cache/pstack-codex/pstack/*/tools/pstack-models.example.md ~/.codex/pstack-models.md
# edit the model names in it to the ones your provider lists

# 4. Turn on Codex's plan tool (append to ~/.codex/config.toml)
cat >> ~/.codex/config.toml <<'TOML'
[tools.update_plan]
enabled = true
TOML

# 5. Standing routing instruction (optional): append the content of
#    tools/codex-router.md to ~/.codex/AGENTS.md
```

Or from a local clone: `codex plugin marketplace add /path/to/pstack-codex` then the same `codex plugin add pstack@pstack-codex`.

After installing, open a new Codex session. `/skills` lists the `pstack:` skills. In this port `pstack:poteto-mode` and `pstack:setup-pstack` are visible to automatic skill selection (so the standing routing instruction and natural setup requests work); the other 58 skills stay explicit-only like upstream's `disable-model-invocation` intends, invoked with `$pstack:<name>` or from the picker.

## Use

- Terminal Codex: type `$` and pick a skill (`$pstack:poteto-mode`, `$pstack:how`, ...), or rely on the standing routing instruction for non-trivial tasks.
- Non-interactive (`codex exec`): put `$pstack:poteto-mode` in the prompt; the model then loads `poteto-mode/SKILL.md` and its Codex adapter.
- Inside `poteto-mode`: read `docs/harness/codex.md` once per session (pointed to from the skill), then follow the playbook it picks.

## Differences from upstream

Only what Codex needs; everything else is copied verbatim:

- **Kept**: all 60 skills under `skills/`, `agents/poteto-agent.md`, `agents/comment-sicko.md`, `LICENSE`.
- **Dropped** (Cursor/Claude-only): `.cursor-plugin/`, `automations/`, `assets/`, `docs/guide/`, `docs/harness/claude-code.md`, upstream `README.md` / `plugin.json`.
- **Added Codex layer**:
  - `.codex-plugin/plugin.json` + `plugin.json` + `.agents/plugins/marketplace.json`: Codex plugin and local marketplace manifests.
  - `skills/<name>/agents/openai.yaml`: upstream uses `disable-model-invocation: true` for explicit-only skills; Codex ignores that field, so 58 skills get `policy.allow_implicit_invocation: false`. Exceptions are `poteto-mode` and `setup-pstack`, which stay in the automatic catalog.
  - An adapter pointer line at the top of the 23 `SKILL.md` files that use Cursor names.
  - `docs/harness/codex.md`: maps Cursor tools, subagents, models, paths and session history to Codex.
  - `agents/poteto-agent.toml`, `agents/comment-sicko.toml`: the two upstream subagents converted to Codex custom agent TOMLs.
  - `docs/harness/codex/sessions.mjs`, `worktree-audit.mjs`: Codex session/history and worktree helpers used by `recall`, `reflect`, `automate-me`, `worktree-cleanup`.
- **Links**: relative links to dropped docs point at upstream GitHub; `poteto-help`'s install steps point at this README.
- **`tools/codex-layer.mjs`**: regenerates/checks the mechanical parts (adapter lines, `agents/openai.yaml`, broken-link rewrites). `--check` exits 1 on drift.

## Verified (real runs, Codex 0.180.0)

| Test | Result |
| --- | --- |
| Model-facing skill catalog (`codex debug prompt-input`) | Skill root points at the installed plugin's `skills/`; `pstack:poteto-mode` and `pstack:setup-pstack` visible, the rest explicit-only |
| `codex exec` with `$pstack:poteto-mode` on a repo with a failing test | Read `poteto-mode/SKILL.md`, `docs/harness/codex.md`, the `bug-fix` playbook and matching principle skills; spawned a `poteto-agent` via `spawn_agent` (`agent_type`, child read `worker.md`), waited with `wait_agent`, re-ran tests and reported before/after evidence |
| `codex exec` with no pstack mention, multi-file feature task | Auto-routed: read `poteto-mode`, adapter, `feature` playbook, `architect`; delegated implementation to a subagent and verified |
| Explicit `$pstack:how` (hidden skill, not in auto catalog) | Worked: spawned a read-only subagent and answered |
| `spawn_agent(model="<catalog-model>", reasoning_effort="low")` | Accepted: subagent session used the requested model and effort |
| `[tools.update_plan] enabled = true` | Model called it and got `Plan updated` |
| Non-interactive `codex exec -C <dir> --skip-git-repo-check -s workspace-write "<task>"` (how Pi Roam invokes Codex) | Same as above; all tests above ran through this path |

Note: when a mentioned skill is large, Codex 0.180 may emit a warning `skill ... exceeded the main prompt context limit and was truncated`; the model then reads the full `SKILL.md` by its catalog path and follows it.

### Hosts with an isolated CODEX_HOME

Hosts that give each task a fresh `CODEX_HOME` (copying `config.toml` and exposing the plugin cache) still load the plugin skills, but may not copy `~/.codex/agents/` or `~/.codex/pstack-models.md`. The adapter covers that: it falls back to a plain subagent brief that tells the child to read `poteto-mode/SKILL.md`, and unconfigured model roles inherit the parent session. Such hosts also usually do not copy `~/.codex/AGENTS.md`, so invoke `$pstack:poteto-mode` explicitly there.

## Syncing upstream

```bash
# Point the upstream branch at the new upstream pstack/ (branch stays verbatim)
git checkout upstream
rsync -a --delete --exclude .git --exclude .DS_Store <cursor/plugins clone>/pstack/ ./
git commit -am "upstream: cursor/plugins pstack <version> (<commit>)"

# Merge into main; resolve conflicts keeping the Codex layer
git checkout main
git merge upstream
node tools/codex-layer.mjs
node tools/codex-layer.mjs --check
git commit -am "sync: codex layer for upstream <version>"
```

Keep the version in `plugin.json` and `.codex-plugin/plugin.json` equal to upstream, then `codex plugin remove pstack@pstack-codex && codex plugin add pstack@pstack-codex` to refresh the cache.

## Credits and license

MIT. Skills and principles are by Lauren Tan ([cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack)); see `LICENSE`. The Codex adaptation borrows from these MIT projects:

- [cursor/plugins PR #1518](https://github.com/cursor/plugins/pull/1518) — Codex adapter, `agents/openai.yaml`, agent TOMLs, session/worktree helpers;
- [michael-denyer/pstack-claude](https://github.com/michael-denyer/pstack-claude) — Codex mapping details, routing instruction, model sheet path;
- [backnotprop/pstack](https://github.com/backnotprop/pstack) — explicit-invocation policy script, mirror sync workflow;
- [ScriptedAlchemy/pstack-codex](https://github.com/ScriptedAlchemy/pstack-codex) — Codex-native boundary checklist.
