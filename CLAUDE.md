# A2A Dashboard — Developer Guide

## Quick Reference

```bash
npm run dev          # Start dev server (Turbopack, port 3000)
npm run build        # Production build
npm test             # Run tests via Vitest
npx tsc --noEmit     # Type-check (expect 0 errors)
```

## Project Overview

A2A Dashboard is a Next.js 16 dashboard for managing A2A (Agent-to-Agent) agent networks. It provides an org chart (Org Map), direct agent chat via SSE, health monitoring, and theming. Agent data comes from the A2A Registry HTTP API; chat goes directly to each agent's `/v1/chat/completions` endpoint.

## Tech Stack

- Next.js 16.1.6 (App Router, Turbopack)
- React 19.2.3, TypeScript 5
- Tailwind CSS 4 with CSS custom properties for theming
- Vitest 4 with jsdom environment
- React Flow (@xyflow/react) for org chart
- Native `fetch` for all HTTP calls (no OpenAI SDK)

## Environment Variables

```env
A2A_REGISTRY_URL=http://47.121.28.125:3099   # A2A Registry address
```

Only one variable needed. Falls back to the default Registry URL if not set.

### Dev Server

`next.config.mjs` sets `allowedDevOrigins: ["*"]` so the dev server works over Tailscale, LAN, or any non-localhost origin.

## Architecture

### Agent Data Pipeline

```
A2A Registry (GET /agents)
  -> lib/a2a-client.ts (fetchRegistryAgents)
  -> Concurrent health checks (each agent's /health)
  -> lib/agents-registry.ts (loadRegistry, 10s TTL cache)
  -> lib/agents.ts (getAgents, Agent type conversion)
  -> app/api/agents/route.ts (GET /api/agents)
  -> Client: lib/useAgents.ts (poll fingerprint every 15s)
  -> React context: app/agents-provider.tsx
```

### Chat Pipeline

```
Client -> POST /api/chat/[id]
  -> Fetch agent.url/v1/chat/completions (OpenAI-compatible format)
  -> Non-streaming response wrapped as SSE chunks (20 chars each)
  -> Client SSE parser renders streaming text
```

A2A agents currently return non-streaming responses. The API route wraps the full response in SSE chunks so the existing ConversationView streaming UI works without changes.

### Health Monitoring

```
GET /api/health
  -> getAgents() (cached, 10s TTL)
  -> Concurrent Promise.allSettled health checks (5s timeout each)
  -> Returns per-agent: healthy, status, responseTime, version, error
```

### operatorName Flow

```
OnboardingWizard / Settings page
  -> Settings.operatorName (localStorage)
  -> settings-provider.tsx (React context)
  -> NavLinks.tsx (dynamic initials + display name)
  -> ConversationView.tsx (sends operatorName in POST body)
  -> /api/chat/[id] route (injects into system prompt)
```

## File Map

### API Routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/agents` | GET | All agents from A2A Registry with health status |
| `/api/agents/fingerprint` | GET | Registry `updatedAt` timestamp for polling |
| `/api/chat/[id]` | POST | Direct agent chat (SSE-wrapped) |
| `/api/health` | GET | Full health check of all agents |

### Core Libraries

| File | Purpose |
|------|---------|
| `lib/a2a-client.ts` | A2A HTTP client: registry fetch, health checks, message queue stats |
| `lib/agents-registry.ts` | `loadRegistry()` — Registry fetch + health merge + 10s TTL cache |
| `lib/agents.ts` | `getAgents()` — Agent type builder from registry entries |
| `lib/agent-emoji-map.ts` | Name-to-emoji mapping + rotating color palette |
| `lib/types.ts` | Agent, A2ARegistryAgent, HealthStatus, CronJob types |
| `lib/env.ts` | `getRegistryUrl()`, `requireEnv()` |
| `lib/conversations.ts` | Client-side conversation store (localStorage), server sync helpers |
| `lib/settings.ts` | Settings type, load/save (localStorage) |
| `lib/slash-commands.ts` | Chat slash commands: /clear, /help, /info, /tools, /skills |
| `lib/sanitize.ts` | `renderMarkdown()`, `escapeHtml()` |
| `lib/validation.ts` | `validateChatMessages()` |
| `lib/id.ts` | `generateId()` — UUID generator |
| `lib/teams.ts` | `buildTeams()` — flat agent list (A2A agents are solo ops) |
| `lib/useAgents.ts` | Client hook: fetch agents, poll fingerprint every 15s |
| `lib/themes.ts` | Theme definitions (Dark, Glass, Color, Light, System) |
| `lib/utils.ts` | General utilities |

### Components

| Component | Purpose |
|-----------|---------|
| `AgentAvatar.tsx` | Agent emoji/image avatar |
| `AgentNode.tsx` | React Flow node for Org Map |
| `OrgMap.tsx` | React Flow org chart |
| `GridView.tsx` | Agent grid view |
| `FeedView.tsx` | Agent feed/list view |
| `ConversationView.tsx` | Main chat: messages, input, slash commands, file staging |
| `AgentList.tsx` | Desktop agent sidebar with unread badges |
| `FileAttachment.tsx` | File bubble with icon, name, size |
| `MediaPreview.tsx` | Pre-send attachment strip |
| `NavLinks.tsx` | Sidebar nav (Map, Health, Messages, Settings) |
| `Sidebar.tsx` | Desktop sidebar shell |
| `MobileSidebar.tsx` | Mobile drawer sidebar |
| `OnboardingWizard.tsx` | 6-step first-run setup wizard |
| `ThemeToggle.tsx` | Theme switcher |
| `GlobalSearch.tsx` | Agent search |
| `DynamicFavicon.tsx` | Dynamic favicon from settings |
| `ErrorState.tsx` | Error display |
| `Breadcrumbs.tsx` | Page breadcrumbs |

## Onboarding

6-step first-run wizard:

1. **Welcome** — intro to A2A Dashboard
2. **System Check** — verify A2A Registry connection, set operator name
3. **Name Dashboard** — portal name and subtitle
4. **Theme** — pick from 5 themes
5. **Accent Color** — 12-color preset grid
6. **Overview** — feature summary (Map, Chat, Health)

First-run detection: checks `localStorage('a2a-dash-onboarded')` + server `/api/onboarded`.

## Conventions

- CSS custom properties for theming — no Tailwind color classes directly
- Inline styles referencing CSS vars (e.g., `style={{ color: 'var(--text-primary)' }}`)
- Agent chat goes directly to agent's own HTTP endpoint, not through a gateway
- Health checks use 5-second timeout, errors don't block the dashboard
- 10-second TTL cache on agent data to avoid excessive Registry polling
- No hardcoded operator names — use `operatorName` from settings context
