## pstack (Pi)

pstack 装在 Pi 的用户技能目录里（`~/.config/pi/skills/pstack-pi`）。`poteto-mode`、`setup-pstack` 在自动技能目录里，其余用 `@名字` 点名。`musey.pstack` 插件（`musey168/pi-roam-plugins`）会把下面这段自动放进每个会话的提示词，无需手动粘贴。

> pstack (Pi) — 重要：在改代码、写文件之前，必须先读并遵循 `~/.config/pi/skills/pstack-pi/skills/poteto-mode/SKILL.md`（它和随后的技能会带你读 `~/.config/pi/skills/pstack-pi/docs/harness/pi.md`）。
> 以下开发任务必须走它：改动涉及两个及以上文件；改了别的文件会调用的签名；设计或架构取舍；原因不明的 bug；性能问题；需要新增或修改测试。
> 真正的单行小改、纯提问、只读查询可以直接做，并在真实产物上验证。
> 开始一个 playbook 时，先用 task_list 工具把它的步骤建成清单，并在每个阶段更新；不要跳过这一步。
> 用户点名具体 pstack 技能（tdd、architect、how、why、arena、interrogate、unslop 等）时，直接读 `~/.config/pi/skills/pstack-pi/skills/<name>/SKILL.md` 并遵循；其余技能用 `@名字` 调用。
> 用户指令（AGENTS.md、直接要求）优先于本段。
