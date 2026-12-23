# pstack model sheet (Codex)
# Read and written by setup-pstack and the model-selecting skills.
# Role names must stay the same as in setup-pstack. Delete a line to inherit the parent session model.
# Format: <model>[@<effort>], comma-separated for panels.
# Replace the placeholders with model slugs your Codex provider actually lists
# (the model parameter of spawn_agent), or run $pstack:setup-pstack to detect and write them.

# defaults: 3
# budget: large (high)
feature, refactoring: your-fast-model@high
bug-fix: your-fast-model@high
perf-issue: your-fast-model@high
hillclimb: your-fast-model@high
judgment and prose: your-strong-model@high
arena runners: your-model-a@high, your-model-b@high, your-model-c@high
arena cross-judge pool: your-model-a@high, your-model-b@high
swarm workers: your-fast-model@medium
interrogate reviewers: your-model-a@high, your-model-b@high, your-model-c@high
