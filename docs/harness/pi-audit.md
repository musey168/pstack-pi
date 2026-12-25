# Pi 适配复盘（2026-12-25）

真实测试记录与已知问题。测试机：Pi Roam 1.10.0、Node 26.15.1（Pi 自带）、`bailian-cli` 单一 provider（DeepSeek/Qwen/GLM 等 17 个模型）。

## 已验证

| 项目 | 测试方式 | 结果 |
| --- | --- | --- |
| 技能发现 | 新子代理读自己提示词里的 `<available_skills>` | 自动目录只有 `poteto-mode`、`setup-pstack`（+ ego-browser 与 skills-extra 的 3 个）；其余 58 个 hidden 但可按路径读；共 63 个技能、无重名、无断链 |
| 适配层可读 | 子代理按 `poteto-mode/SKILL.md` 的相对链接读 `../../docs/harness/pi.md` | 通过（必须软链仓库根，不能只软链 `skills/`；只链 `skills/` 时相对链接词法解析会错） |
| 子代理（Task） | `spawn` fresh/fork、工具白名单 `["read"]`、结构化 `schema` 返回、并行 `Promise.all` 两个子代理（4.2s 同时完成） | 通过 |
| 换模型 | 子代理 `model: {provider, model:"deepseek-v4-pro", thinking:"high"}` | 会话记录确认生效（模型自报名称不可信） |
| 路由真实效果 | 新子代理跑两文件任务（给 `math.mjs` 加 `clamp` + 补测试） | 初版路由文案被跳过（子代理直接改文件）；改成“改代码前必须先读”并把触发条件写成“两个及以上文件/签名/取舍/原因不明 bug/性能/测试”后，子代理先读 `poteto-mode/SKILL.md` 与 `pi.md`，回复里复述目标并引用 Laziness Protocol、Test Behavior 两条原则，测试通过 |
| 单文件小改 | 新子代理修复 `/tmp/pstack-smoke/sum.mjs` 的 off-by-one | 直接修好并跑通测试（按路由约定不走 poteto-mode） |
| 插件工具 | `task_list` 建/读/改状态；`superdao__automations__automation` 的 `times/make/read/switch`；`session_search`、`session_recall`；`web_search` | 通过（测试用的任务清单和自动化已删除/关闭） |
| 页面汉化 | ego-browser 打开 Pi 自动化页（owner 链接） | 侧栏“自动化”、页面“日历 / 运行记录 / 全部 / 新建自动化 / 还没有自动化”及说明文字均为中文；`pi__control__plugins__errors` 无页面错误 |

## 发现的问题与处理

- **社区插件全是英文界面**：`superdao.automations`、`powerpack.tasks`、`pi-sessions`、`fu5ha.web-access` 都只带英文目录。处理：新增 `musey.zh` 语言包插件（`musey168/pi-roam-plugins`），只贡献 `zh-Hans` 目录与插件页标题描述，不改上游文件。提示词、工具描述按 Pi 规则仍为英文。
- **Powerpack 插件整套被装进来**：6 个插件里只留 `powerpack.tasks`，其余 5 个在 Pi 里关掉；其他机器安装后需手动关或按本仓库 README 说明。
- **测试残留**：装插件时建的 3 条任务清单留在了会话侧栏；已删除，测试自动化已删除。
- **路由段初版太软**：见上表；已改强并写入 `musey.pstack` 与 `tools/pi-router.md`。后续如遇模型仍跳过，可把 `poteto-mode/SKILL.md` 全文作为常驻段注入（每轮多约 2–3k tokens，是取舍）。
- **`pi.md` 偏长**：子代理用 `head -120` 只读了前半。文件开头已写明先读完整文件；后续可拆分。
- **`worktree-audit.sh` 的 LAST_CHAT**：读 Cursor 历史，在 Pi 里永远为空；分类只看大小/合并/PR 状态，删除前要确认。
- **`/loop`、Cursor 云代理、Automations、Bugbot**：由 `superdao.automations`、本机子代理+worktree、GitHub 评论分别替代；无替代的步骤按 `Skipped in Pi` 标注。
- **模型表未配置**：没有 `~/.config/pi/pstack-models.md` 时所有角色继承父会话模型（`arena`/`swarm` 面板实际是同一模型）。要用多模型需跑 `@setup-pstack`。
- **未做端到端验证**：完整 `poteto-mode` playbook 全流程；多模型面板实际输出差异。

## 第二轮复盘（2026-12-25 晚）

新增真实测试：

| 项目 | 测试方式 | 结果 |
| --- | --- | --- |
| 自动化 webhook 触发 | 建 `when: webhook auth: none`、`session: new` 自动化，本机 `curl -X POST` 其 `/x/superdao.automations/hook/<id>` | HTTP 202，run 状态 done，自动新建会话并回复正确文本；测试自动化与会话已删除/归档 |
| 自动化文件夹触发 | 建 `when: file`（`/tmp/pstack-watch/*.txt`），写文件 | 约 1 秒静置后触发，run done，新会话回复正确；已清理 |
| Pi Sessions 启会话 | `session_launch` 发简报 | 新会话生成并立即回复；已归档 |
| Task list 直连工具 | 直接调 `task_list` 读/写，kind 工具 `make/read/set_status` | 通过；临时清单已删除 |
| 技能 @ 提及展开 | ego-browser 在真实输入框输入 `@` → 选 `bro` → 发消息 | 自动完成菜单列出隐藏技能（`bro`、`control-ui` 等）；选中后消息带技能块，回复按 bro 风格；子代理检索可确认用户输入里含展开后的 SKILL.md 文本 |
| 任务面板汉化 | 浏览器打开会话任务面板 | 文字全中文（已完成 1/2、隐藏已完成、清空、下一步、阻塞、取消、删除…） |
| 语言包完整性 | 比对英/中目录键数量 | Automations 262/262、Task list 36/36，无漏键 |
| 联网读页 | `fetch_content` 抓 raw GitHub README、`web_search` 带内容 | 通过；`example.com` 这类极短动态页会被内容完整性检查拒绝（可配置 Jina 回退） |
| pstack 相对链接 | 扫全仓 63 个技能 + 文档 + agents 的 markdown 相对链接 | 0 断链 |
| 适配词表覆盖 | 在 `pi.md` 查 Cursor 术语是否都有映射 | 除 `plugins/cache` 外均覆盖；已补该行 |

仍存在的问题（非阻断）：

- `powerpack.tasks` 面板汉化后按钮仍偏多（下一步/阻塞/取消/高/删除逐条排列），属上游默认交互；功能正常。可后续自写或精简。
- 外部 webhook 还不能用：`pi__public_address__address__config` 的 `hosts` 为空、Tailscale 未启动；目前只有本机调用免密钥可用。要接 GitHub webhook 需先配公网地址。
- `pi-sessions` 自动起标题可能起成英文（取决于模型），不影响功能。
- `setup-pstack` 未运行（无 `~/.config/pi/pstack-models.md`），多模型角色未实际配置。
- Bugbot/PR 评论流程、云端机器（SSH/Radius）未在本机实际走通（无对应 PR/机器），只能按文档路径。

## 环境限制

- Pi Roam 1.10.0（桌面 appcast 最新）；要求 `^1.11.0` 的插件（`badlogic.automation`、`monk3yd.tasks`）装不上。
- `superdao.automations` 的运行时开关：webhook/文件夹触发的运行默认只读，要 `tools: "all"` 才可写；外部 webhook 需要 Pi 有公网地址（当前未配，Tailscale 未启动）。
- `pi-sessions` 是单人版：绕过共享权限，每个 agent 能读这台 Pi 上所有会话；旧会话要先打开过一次才进索引。
