import { Agent } from '@/lib/types'
import { loadRegistry } from '@/lib/agents-registry'

export async function getAgents(): Promise<Agent[]> {
  const registry = await loadRegistry()

  return registry.map((entry) => {
    const agent: Agent = {
      ...entry,
      soul: entry.description || null,
      crons: [],
      healthy: (entry as Agent).healthy ?? false,
      lastHeartbeat: (entry as Agent).lastHeartbeat ?? null,
      a2aVersion: (entry as Agent).a2aVersion ?? null,
    }
    return agent
  })
}

export async function getAgent(id: string): Promise<Agent | null> {
  const agents = await getAgents()
  return agents.find((a) => a.id === id) ?? null
}
