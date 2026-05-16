/**
 * A2A HTTP Client — Registry discovery + Agent health checks.
 * Runs server-side (Node.js http module).
 */
import type { A2ARegistryAgent, HealthStatus } from './types'
import { getRegistryUrl } from './env'
import fs from 'fs'
import path from 'path'

const TIMEOUT_MS = 5000

function httpGetJson<T>(url: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url)
    const isHttps = parsed.protocol === 'https:'
    const http = isHttps ? require('https') : require('http')

    const req = http.get(
      url,
      { timeout: TIMEOUT_MS },
      (res: { statusCode: number; on: (e: string, cb: (d: Buffer) => void) => void }) => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}`))
          return
        }
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')))
          } catch (e) {
            reject(new Error(`Invalid JSON: ${(e as Error).message}`))
          }
        })
      }
    )

    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('Request timeout'))
    })
  })
}

/** Fetch all registered agents from the A2A Registry. */
export async function fetchRegistryAgents(): Promise<A2ARegistryAgent[]> {
  const registryUrl = getRegistryUrl()
  const data = await httpGetJson<{ agents: A2ARegistryAgent[]; updatedAt: string }>(
    `${registryUrl}/agents`
  )
  return data.agents || []
}

/** Check a single agent's health via its /health endpoint. */
export async function checkAgentHealth(url: string): Promise<{
  healthy: boolean
  status: 'online' | 'degraded' | 'offline'
  responseTime: number
  version: string | null
  error: string | null
}> {
  const start = Date.now()
  try {
    const data = await httpGetJson<{ status: string; name: string; version?: string; a2a?: boolean }>(
      `${url}/health`
    )
    const responseTime = Date.now() - start
    const healthy = data.status === 'ok'
    return {
      healthy,
      status: healthy ? 'online' : 'degraded',
      responseTime,
      version: data.version || null,
      error: healthy ? null : `Unexpected status: ${data.status}`,
    }
  } catch (e) {
    const responseTime = Date.now() - start
    return {
      healthy: false,
      status: 'offline',
      responseTime,
      version: null,
      error: (e as Error).message,
    }
  }
}

/** Concurrent health check for all agents. Returns Map keyed by agent name. */
export async function checkAllAgentsHealth(
  agents: A2ARegistryAgent[]
): Promise<Map<string, HealthStatus>> {
  const results = await Promise.all(
    agents.map(async (a) => {
      const h = await checkAgentHealth(a.url)
      const status: HealthStatus = {
        agentId: a.name,
        healthy: h.healthy,
        status: h.status,
        responseTime: h.responseTime,
        version: h.version,
        error: h.error,
        lastCheck: new Date().toISOString(),
      }
      return [a.name, status] as const
    })
  )
  return new Map(results)
}

/** Get message queue stats from the Registry. */
export async function getMessageQueueStats(): Promise<{
  pending: number
  delivered: number
  acked: number
  deadLetter: number
  total: number
} | null> {
  try {
    const registryUrl = getRegistryUrl()
    const data = await httpGetJson<{
      success: boolean
      stats: { pending: number; delivered: number; acked: number; deadLetter: number; total: number }
    }>(`${registryUrl}/messages/status`)
    return data.stats || null
  } catch {
    return null
  }
}

/** Get the Registry's last-updated timestamp (for fingerprint polling). */
export async function getRegistryTimestamp(): Promise<string | null> {
  try {
    const registryUrl = getRegistryUrl()
    const data = await httpGetJson<{ updatedAt: string }>(
      `${registryUrl}/agents`
    )
    return data.updatedAt || null
  } catch {
    return null
  }
}

const LOCAL_AGENTS_PATH = path.join(process.cwd(), 'data', 'agents.json')

/** Load locally-defined agents from data/agents.json (no registry needed). */
export async function loadLocalAgents(): Promise<A2ARegistryAgent[]> {
  try {
    if (!fs.existsSync(LOCAL_AGENTS_PATH)) return []
    const raw = fs.readFileSync(LOCAL_AGENTS_PATH, 'utf-8')
    const agents: A2ARegistryAgent[] = JSON.parse(raw)
    // Ensure each agent has the required shape
    return agents.map((a) => ({
      name: a.name,
      host: a.host || a.name,
      port: a.port || 3100,
      url: a.url || `http://${a.host || a.name}:${a.port || 3100}`,
      description: a.description || '',
      emoji: a.emoji || undefined,
      skills: a.skills || [],
      capabilities: a.capabilities || {},
      agentCard: a.agentCard || '',
      lastHeartbeat: a.lastHeartbeat || new Date().toISOString(),
      registeredAt: a.registeredAt || new Date().toISOString(),
    }))
  } catch {
    return []
  }
}
