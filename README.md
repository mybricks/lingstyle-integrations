# Lingstyle 能力集

版本：0.0.21

使用 Lingstyle 的工作流以及可视化画布创建和修改项目

## 安装方式

| 使用环境 | 如何判断 | 安装建议 |
| --- | --- | --- |
| Codex 桌面客户端 | 在 Codex 桌面客户端中使用 | [安装 Codex Plugin](codex-plugin/INSTALL.md) |
| WorkBuddy | 在 WorkBuddy 中对话或开发 | [安装 WorkBuddy Skill](workbuddy-skills/INSTALL.md) |
| WorkBuddy 连接器 | 在 WorkBuddy 中使用连接器和画布 | [安装 WorkBuddy 连接器](workbuddy-connector/INSTALL.md) |
| MyFlicker 客户端 | 在 MyFlicker 客户端中使用，无论选择 MyFlicker 自研、Codex 还是 Claude Agent SDK | [安装 Flicker Skill](flicker-skills/INSTALL.md) |
| Claude Code | 在终端运行 `claude` 使用 Claude Code | [安装 Claude Code Skill](claude-code-skills/INSTALL.md) |
| 其他 Harness 工程 | 以上都不满足时，兜底使用 | [安装通用 Skill](common-skills/INSTALL.md) |
| Codex CLI | 在 Codex CLI 中使用 | [安装 Codex Skill](codex-skills/INSTALL.md)（已废弃，请安装上方的codex-plugin） |
| Cursor | 在 Cursor 中使用 | 安装 [通用 Skill](common-skills/INSTALL.md) |

Codex 插件的 marketplace 清单位于仓库的 `.agents/plugins/`；通用 Agent Skill 位于 `skills/lingstyle/`。

## 平台地址配置

项目根目录的 `.env` 文件统一配置 `LINGSTYLE_PLATFORM_URL`。构建时地址会写入 Skill 和插件，运行时无需配置环境变量；缺少配置时构建会失败。

## 版本与更新
在安装的 Skill 目录中，运行 `node scripts/upgrade.mjs` 检查更新，如需更新根据返回的指引进行更新。

## 版本升级
升级时请移除旧版 Skill 或 Plugin，避免新旧版本共存引发更大的问题，一个Skill的操作危险性很小，并且我脚本里有CDN持续提供最新版本，无需备份旧版本。

### 变更记录
- Skill 名称变更：`lingstyle design` 和 `lingstyle-pde` 已废弃，统一使用 `lingstyle`；
- 独立 Codex Skill 废弃：Codex 仅支持桌面端的 Codex Plugin（包含 MCP + Skill），请移除不包含 MCP 服务的独立 Codex Skill，并使用 Codex Plugin；
