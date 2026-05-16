// Shared types for A2A Dashboard

export interface Agent {
  id: string               // slug, e.g. "ruolan"
  name: string             // display name, e.g. "若兰"
  title: string            // role / description
  reportsTo: string | null // parent agent id (null for flat networks)
  directReports: string[]  // child agent ids
  soulPath: string | null  // kept for compatibility, always null
  soul: string | null      // kept for compatibility, filled from description
  voiceId: string | null   // kept for compatibility, always null
  color: string            // hex color for node
  emoji: string            // emoji identifier
  model: string | null     // LLM model identifier
  tools: string[]          // capability keys
  crons: CronJob[]         // kept for compatibility, always []
  memoryPath: string | null // kept for compatibility, always null
  description: string      // one-liner description
  // ── A2A-specific fields ──
  url: string              // Agent HTTP endpoint
  host: string             // IP or hostname
  port: number             // port number
  healthy: boolean         // health check result
  lastHeartbeat: string | null  // ISO timestamp
  capabilities: Record<string, boolean>  // capability → enabled
  skills: string[]         // skill names
  a2aVersion: string | null // A2A server version
}

export interface A2ARegistryAgent {
  name: string
  host: string
  port: number
  description: string
  emoji?: string
  skills: string[]
  capabilities: Record<string, boolean>
  url: string
  agentCard: string
  lastHeartbeat: string
  registeredAt: string
}

export interface HealthStatus {
  agentId: string
  healthy: boolean
  status: 'online' | 'degraded' | 'offline'
  responseTime: number
  version: string | null
  error: string | null
  lastCheck: string
}

export interface CronDelivery {
  mode: string
  channel: string
  to: string | null
}

export interface CronRun {
  ts: number
  jobId: string
  status: 'ok' | 'error'
  summary: string | null
  error: string | null
  durationMs: number
  deliveryStatus: string | null
  model: string | null
  provider: string | null
  usage: { input_tokens: number; output_tokens: number; total_tokens: number } | null
}

export interface CronJob {
  id: string
  name: string
  schedule: string
  scheduleDescription: string
  timezone: string | null
  status: 'ok' | 'error' | 'idle'
  lastRun: string | null
  nextRun: string | null
  lastError: string | null
  agentId: string | null
  description: string | null
  enabled: boolean
  delivery: CronDelivery | null
  lastDurationMs: number | null
  consecutiveErrors: number
  lastDeliveryStatus: string | null
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}
