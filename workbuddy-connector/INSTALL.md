# 在 WorkBuddy 中安装 Lingstyle 连接器

版本：0.0.21

将当前目录作为 WorkBuddy 连接器上传发布。需要 Node.js 22.12 或更高版本。

使用时让 AI 打开 Lingstyle 项目，并按面板提示完成登录。已知项目 ID 时可直接打开画布，也可以在项目列表中选择项目。画布连接由连接器自动管理。

## 版本升级
升级时请移除旧版 Skill 或 Plugin，避免新旧版本共存引发更大的问题，一个Skill的操作危险性很小，并且我脚本里有CDN持续提供最新版本，无需备份旧版本。

### 变更记录
- Skill 名称变更：`lingstyle design` 和 `lingstyle-pde` 已废弃，统一使用 `lingstyle`；
- 独立 Codex Skill 废弃：Codex 仅支持桌面端的 Codex Plugin（包含 MCP + Skill），请移除不包含 MCP 服务的独立 Codex Skill，并使用 Codex Plugin；
