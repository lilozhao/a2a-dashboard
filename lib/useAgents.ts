'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { Agent } from '@/lib/types'

const POLL_INTERVAL = 15_000

export interface UseAgentsResult {
  agents: Agent[]
  loading: boolean
  error: string | null
  refresh: () => void
  lastUpdated: string | null
}

export function useAgents(): UseAgentsResult {
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const mountedRef = useRef(true)

  const fetchAgents = useCallback(async () => {
    try {
      const res = await fetch('/api/agents')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      if (mountedRef.current) {
        setAgents(data)
        setLastUpdated(new Date().toISOString())
        setError(null)
      }
    } catch (e) {
      if (mountedRef.current) {
        setError((e as Error).message)
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false)
      }
    }
  }, [])

  // Initial load
  useEffect(() => {
    mountedRef.current = true
    fetchAgents()
    return () => { mountedRef.current = false }
  }, [fetchAgents])

  // Poll for changes via fingerprint endpoint
  useEffect(() => {
    const poll = setInterval(async () => {
      try {
        const res = await fetch('/api/agents/fingerprint')
        if (!res.ok) return
        const { fingerprint } = await res.json()
        // Simple check: refetch if fingerprint changed
        if (fingerprint && fingerprint !== 'error') {
          // Always refetch on fingerprint change (simplified)
          fetchAgents()
        }
      } catch { /* polling errors are silent */ }
    }, POLL_INTERVAL)

    return () => clearInterval(poll)
  }, [fetchAgents])

  const refresh = useCallback(() => {
    setLoading(true)
    fetchAgents()
  }, [fetchAgents])

  return { agents, loading, error, refresh, lastUpdated }
}
