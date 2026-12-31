# 在 Codex 中安装

版本：0.0.22

## Lingstyle Skill

将当前目录下的 `pde` 目录复制到用户级 Skill 目录 `~/.agents/skills/`，然后开启新会话。Codex 桌面客户端和 CLI 使用相同的安装方式。告诉 Codex 使用 Lingstyle 画布创建或修改项目。

需要 Node.js 18 或更高版本。

## 版本升级
升级时请移除旧版 Skill 或 Plugin，避免新旧版本共存引发更大的问题，一个Skill的操作危险性很小，并且我脚本里有CDN持续提供最新版本，无需备份旧版本。

### 变更记录
- Skill 名称变更：`lingstyle design` 和 `lingstyle-pde` 已废弃，统一使用 `lingstyle`；
- 独立 Codex Skill 废弃：Codex 仅支持桌面端的 Codex Plugin（包含 MCP + Skill），请移除不包含 MCP 服务的独立 Codex Skill，并使用 Codex Plugin；
