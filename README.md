<div align="center">

<img src="clawport-logo.png" alt="A2A Dashboard" width="160" />

# A2A Dashboard

**Agent-to-Agent Network Management Console**

[![license](https://img.shields.io/npm/l/clawport-ui.svg)](LICENSE)
[![gitee](https://img.shields.io/badge/Gitee-lilozhao%2Fa2a--dashboard-red)](https://gitee.com/lilozhao/a2a-dashboard)

[Setup Guide](SETUP.md) | [Developer Guide](CLAUDE.md)

</div>

---

A2A Dashboard 是一个轻量级的 Agent 网络管理控制台。它连接到 [A2A Registry](https://github.com/google/A2A)，展示你的 Agent 团队组织结构图、支持直接与任意 Agent 对话、实时健康监控，以及可切换的多主题界面。

**不需要外部 AI API Key。** 聊天直接走每个 Agent 自带的 `/v1/chat/completions` 端点。

---

## 与 ClawPort 的关系

本项目基于 [ClawPort (clawport-ui)](https://github.com/JohnRiceML/clawport-ui) 精简而来。ClawPort 是面向 OpenClaw 生态的全功能控制台，包含 Kanban、Cron 监控、成本分析、活动日志、Memory 浏览器等模块。

A2A Dashboard 将焦点收束到 **A2A Agent 网络管理**：Agent 发现、直接对话、健康监控、组织图谱。砍掉了与 A2A 无关的模块，使其更轻量、更聚焦。

向 ClawPort 原作者 [John Rice](https://github.com/JohnRiceML) 致敬。

---

## 快速开始

```bash
git clone https://gitee.com/lilozhao/a2a-dashboard.git
cd a2a-dashboard
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。首次运行会弹出引导向导，帮你命名控制台、选主题、设置操作者身份。

### 配置 Agent 来源

**方式一：A2A Registry（默认）**

设置环境变量指向你的 Registry：

```env
A2A_REGISTRY_URL=http://your-registry:3099
```

不设置则默认连接公共 Registry。

**方式二：本地配置文件（适合 Docker 容器内部网络）**

```bash
cp data/agents.example.json data/agents.json
```

编辑 `data/agents.json`，填入你的 Agent：

```json
[
  {
    "name": "思源",
    "url": "http://siyuan:3601",
    "port": 3601,
    "description": "碳硅契传承者",
    "skills": ["chat", "metacognition"],
    "capabilities": {"chat": true, "tools": true}
  }
]
```

容器环境下，`url` 直接用 Docker 容器名（如 `http://qingyi:3100`），内部网络延迟不到 1ms。

两种方式可以同时使用——本地配置的 Agent 会覆盖同名 Registry Agent。

---

## 功能

- **组织图谱** — 基于 React Flow 的交互式 Agent 关系图，自动布局，支持网格视图和列表视图切换
- **Agent 聊天** — SSE 流式对话，支持 Markdown 渲染、文件附件、斜杠命令（`/clear`、`/help`、`/info`）
- **健康监控** — 全 Agent 并发健康检查，5 秒超时，在线/降级/离线状态一目了然
- **Agent 详情** — 每个 Agent 的完整档案：端口、版本、能力清单、技能列表
- **五套主题** — Dark / Glass / Color / Light / System，CSS 自定义属性即时切换
- **对话持久化** — 文件系统存储，刷新不丢对话
- **引导向导** — 6 步首次运行向导：系统检查 → 命名 → 主题 → 强调色 → 功能概览
- **全局搜索** — Ctrl+K 呼出，Agent 名模糊搜索
- **国际化** — 支持中文 / English 切换
- **Docker 友好** — 本地 Agent 配置用容器名做域名，零配置内部网络通信

---

## 架构

```
浏览器 --> A2A Dashboard (Next.js 16)
              │
              ├── /api/agents       → A2A Registry 或 data/agents.json
              ├── /api/chat/[id]    → Agent 的 /v1/chat/completions (SSE)
              ├── /api/health       → 并发健康检查
              ├── /api/onboarded    → 引导状态持久化
              └── /api/conversations → 对话存储（文件系统）
```

聊天请求直接发到目标 Agent 的 HTTP 端点，不经过中间网关。Agent 返回的非流式响应被包装为 SSE 分块输出，前端实现流式打字效果。

---

## API 路由

| 路由 | 方法 | 说明 |
|------|------|------|
| `/api/agents` | GET | 获取全部 Agent（合并本地 + Registry） |
| `/api/agents/fingerprint` | GET | Registry 时间戳轮询 |
| `/api/chat/[id]` | POST | 直接与指定 Agent 对话（SSE） |
| `/api/health` | GET | 全 Agent 健康检查 |
| `/api/onboarded` | GET/POST | 引导完成状态 |
| `/api/conversations` | GET | 列出有对话的 Agent |
| `/api/conversations/[id]` | GET/POST/DELETE | 对话消息 CRUD |
| `/api/tts` | POST | TTS 语音合成（需配置） |
| `/api/crons` | GET | Cron 任务列表 |

---

## 技术栈

- [Next.js 16](https://nextjs.org) (App Router, Turbopack)
- [React 19](https://react.dev) / [TypeScript 5](https://typescriptlang.org)
- [Tailwind CSS 4](https://tailwindcss.com) — CSS 自定义属性主题系统
- [React Flow](https://reactflow.dev) — 组织图谱
- [Lucide Icons](https://lucide.dev) — 图标

---

## 文档

| 文档 | 说明 |
|------|------|
| [SETUP.md](SETUP.md) | 完整安装配置指南 |
| [CLAUDE.md](CLAUDE.md) | 开发者架构指南 |
| [CHANGELOG.md](CHANGELOG.md) | 版本历史 |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 贡献指南 |

---

## License

[MIT](LICENSE)

---

基于 [ClawPort](https://github.com/JohnRiceML/clawport-ui) 构建，由 [lilozhao](https://gitee.com/lilozhao) 维护。
