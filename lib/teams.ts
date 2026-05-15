import type { Agent } from './types'

export interface Team {
  manager: Agent  // aka lead — OrgMap and GridView use .manager
  members: Agent[]
}

export interface TeamLayout {
  root: Agent | null
  teams: Team[]
  soloOps: Agent[]
}

/** Build team layout from flat agent list. A2A agents are all solo ops by default. */
export function buildTeams(agents: Agent[]): TeamLayout {
  const root = agents.find(a => !a.reportsTo) || null
  const teams: Team[] = []
  const soloOps: Agent[] = []

  for (const agent of agents) {
    if (agent.directReports.length > 0) {
      teams.push({
        manager: agent,
        members: agent.directReports
          .map(id => agents.find(a => a.id === id))
          .filter(Boolean) as Agent[],
      })
    } else if (!agent.reportsTo) {
      soloOps.push(agent)
    }
  }

  return { root, teams, soloOps }
}
