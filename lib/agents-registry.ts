import type { Agent, A2ARegistryAgent } from '@/lib/types'
import { fetchRegistryAgents, checkAllAgentsHealth, loadLocalAgents } from '@/lib/a2a-client'
import { getAgentEmoji, getAgentColor } from '@/lib/agent-emoji-map'

/** Raw agent data from registry (everything except runtime-loaded fields) */
export type AgentEntry = Omit<Agent, 'soul' | 'crons' | 'healthy' | 'lastHeartbeat' | 'a2aVersion'>

const TTL_MS = 10_000 // 10-second cache to limit registry calls

let _cache: { entries: AgentEntry[]; health: Map<string, { healthy: boolean; lastHeartbeat: string; a2aVersion: string | null }>; ts: number } | null = null

function clearRegistryCache() {
  _cache = null
}

export { clearRegistryCache }

/**
 * Convert a Registry agent into our internal Agent format.
 */
function mapRegistryAgent(ra: A2ARegistryAgent, index: number): AgentEntry {
  const capabilities = ra.capabilities || {}
  const tools = Object.keys(capabilities).filter(k => capabilities[k])

  return {
    id: ra.name,
    name: ra.name,
    title: ra.description || 'A2A Agent',
    reportsTo: null,
    directReports: [],
    soulPath: null,
    voiceId: null,
    color: getAgentColor(index),
    emoji: ra.emoji || getAgentEmoji(ra.name),
    model: null, // filled from health check
    tools,
    memoryPath: null,
    description: ra.description || '',
    url: ra.url,
    host: ra.host,
    port: ra.port,
    capabilities,
    skills: ra.skills || [],
  }
}

/**
 * Load the agent registry from the A2A Registry API.
 * Returns AgentEntry[] (without soul/crons — those are added by getAgents).
 */
export async function loadRegistry(): Promise<AgentEntry[]> {
  const now = Date.now()
  if (_cache && (now - _cache.ts) < TTL_MS) {
    return _cache.entries
  }

  // 1. Load local agents from data/agents.json (no registry needed)
  const localAgents = await loadLocalAgents()

  // 2. Fetch agents from A2A Registry (if configured; fails gracefully)
  let registryAgents: A2ARegistryAgent[] = []
  try {
    registryAgents = await fetchRegistryAgents()
  } catch {
    // Registry unreachable — that's fine if local agents are configured
  }

  // 3. Merge: local agents take precedence over registry agents with the same name
  const localNames = new Set(localAgents.map((a) => a.name))
  const merged = [
    ...localAgents,
    ...registryAgents.filter((ra) => !localNames.has(ra.name)),
  ]

  if (merged.length === 0) {
    return []
  }

  // 4. Concurrent health checks for all agents
  const healthMap = await checkAllAgentsHealth(merged)

  // 5. Build entries
  const entries = merged.map((ra, i) => {
    const entry = mapRegistryAgent(ra, i)
    const health = healthMap.get(ra.name)
    if (health) {
      ;(entry as Agent).healthy = health.healthy
      ;(entry as Agent).lastHeartbeat = health.lastCheck
      ;(entry as Agent).a2aVersion = health.version
    }
    return entry
  })

  // Cache
  _cache = {
    entries,
    health: new Map(
      merged.map(ra => {
        const h = healthMap.get(ra.name)
        return [ra.name, {
          healthy: h?.healthy ?? false,
          lastHeartbeat: h?.lastCheck ?? new Date().toISOString(),
          a2aVersion: h?.version ?? null,
        }]
      })
    ),
    ts: now,
  }

  return entries
}
