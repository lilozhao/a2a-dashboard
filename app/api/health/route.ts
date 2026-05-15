import { NextResponse } from 'next/server'
import { getAgents } from '@/lib/agents'
import { checkAgentHealth } from '@/lib/a2a-client'

export async function GET() {
  try {
    const agents = await getAgents()
    const healthResults = await Promise.allSettled(
      agents.map(a => checkAgentHealth(a.url))
    )

    const results = healthResults.map((r, i) => {
      const agent = agents[i]
      if (r.status === 'fulfilled') {
        return { ...r.value, name: agent.name, id: agent.id, url: agent.url }
      }
      return {
        healthy: false, status: 'offline' as const, responseTime: 0,
        version: null, error: 'Health check failed',
        name: agent.name, id: agent.id, url: agent.url,
      }
    })

    const onlineCount = results.filter(r => r.healthy).length

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      agents: results,
      summary: {
        total: agents.length,
        online: onlineCount,
        offline: agents.length - onlineCount,
        status: onlineCount === agents.length ? 'healthy'
          : onlineCount === 0 ? 'critical'
          : 'degraded',
      },
    })
  } catch (err) {
    return NextResponse.json({ error: 'Health check failed' }, { status: 500 })
  }
}
