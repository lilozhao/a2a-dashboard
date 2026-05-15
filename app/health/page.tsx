'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Activity, RefreshCw, MessageSquare, Wifi, WifiOff, Clock } from 'lucide-react'
import { AgentAvatar } from '@/components/AgentAvatar'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ErrorState'
import type { HealthStatus } from '@/lib/types'
import type { Agent } from '@/lib/types'
import { useI18n } from '@/lib/i18n'

interface AgentHealth extends HealthStatus {
  name: string
  id: string
  url: string
}

interface HealthData {
  timestamp: string
  agents: AgentHealth[]
  summary: { total: number; online: number; offline: number; status: string }
}

function formatTime(iso: string | null, t: (key: string) => string): string {
  if (!iso) return t('health.nA')
  const d = new Date(iso)
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function formatRelative(iso: string | null, t: (key: string) => string): string {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60) return `${s}${t('time.secondsAgo')}`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}${t('time.minutesAgo')}`
  const h = Math.floor(m / 60)
  return `${h}${t('time.hoursAgo')}`
}

export default function HealthPage() {
  const { t } = useI18n()
  const [data, setData] = useState<HealthData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [agents, setAgents] = useState<Agent[]>([])
  const [refreshing, setRefreshing] = useState(false)

  const loadData = useCallback(async () => {
    try {
      setRefreshing(true)
      const [healthRes, agentsRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/agents'),
      ])
      if (!healthRes.ok) throw new Error('Health check failed')
      if (agentsRes.ok) setAgents(await agentsRes.json())
      setData(await healthRes.json())
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [loadData])

  if (loading) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <Skeleton width={200} height={28} style={{ marginBottom: 24 }} />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} width="100%" height={160} style={{ borderRadius: 'var(--radius-md)' }} />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadData} />
  }

  const statusColor = data?.summary.status === 'healthy'
    ? 'var(--system-green)'
    : data?.summary.status === 'degraded'
    ? '#f59e0b'
    : 'var(--system-red)'

  const agentMap = new Map(agents.map(a => [a.name, a]))

  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <div className="p-8 max-w-5xl mx-auto">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 'var(--text-title2)', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              {t('health.title')}
            </h1>
            <p style={{ fontSize: 'var(--text-subheadline)', color: 'var(--text-tertiary)', margin: '4px 0 0' }}>
              {data?.summary.online}/{data?.summary.total} agents online · Last check {formatRelative(data?.timestamp || null, t)}
            </p>
          </div>
          <button
            onClick={loadData}
            disabled={refreshing}
            className="focus-ring"
            aria-label={t('health.refreshAria')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--fill-tertiary)',
              color: 'var(--text-primary)',
              border: 'none',
              cursor: 'pointer',
              fontSize: 'var(--text-body)',
              fontWeight: 500,
            }}
          >
            <RefreshCw size={16} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} />
            {t('health.refresh')}
          </button>
        </div>

        {/* Summary banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 20px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-regular)',
            border: '1px solid var(--separator)',
            marginBottom: 24,
          }}
        >
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: statusColor, flexShrink: 0 }} />
          <span style={{ fontSize: 'var(--text-body)', fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
            {data?.summary.status}
          </span>
          <span style={{ fontSize: 'var(--text-caption1)', color: 'var(--text-tertiary)' }}>
            {data?.summary.online} online · {data?.summary.offline} offline
          </span>
        </div>

        {/* Agent grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.agents.map((h) => {
            const agent = agentMap.get(h.name)
            return (
              <div
                key={h.name}
                style={{
                  background: 'var(--material-regular)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--separator)',
                  padding: 'var(--space-4)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-3)',
                }}
              >
                {/* Top row: avatar + info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  {agent ? (
                    <AgentAvatar agent={agent} size={40} borderRadius={11} />
                  ) : (
                    <div style={{ width: 40, height: 40, borderRadius: 11, background: 'var(--fill-quaternary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {'\u{1F916}'}
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--text-body)', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {h.name}
                    </div>
                    <div style={{ fontSize: 'var(--text-caption1)', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>
                      {h.url}
                    </div>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--text-caption1)',
                      fontWeight: 600,
                      background: h.healthy ? 'rgba(52,199,89,0.1)' : 'rgba(255,69,58,0.1)',
                      color: h.healthy ? 'var(--system-green)' : 'var(--system-red)',
                    }}
                  >
                    {h.healthy ? <Wifi size={12} /> : <WifiOff size={12} />}
                    {h.healthy ? t('health.online') : t('health.offline')}
                  </div>
                </div>

                {/* Details */}
                <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--text-caption1)', color: 'var(--text-tertiary)' }}>
                  {h.version && <span>v{h.version}</span>}
                  {h.responseTime > 0 && <span>{h.responseTime}ms</span>}
                  <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <Clock size={11} />
                    {formatRelative(h.lastCheck, t)}
                  </span>
                </div>

                {h.error && (
                  <div style={{ fontSize: 'var(--text-caption2)', color: 'var(--system-red)', background: 'rgba(255,69,58,0.05)', padding: '4px 8px', borderRadius: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {h.error}
                  </div>
                )}

                {/* Action */}
                <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'auto' }}>
                  {agent && (
                    <Link
                      href={`/chat/${agent.id}`}
                      className="focus-ring"
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: h.healthy ? 'var(--accent)' : 'var(--fill-quaternary)',
                        color: h.healthy ? 'var(--accent-contrast)' : 'var(--text-tertiary)',
                        textDecoration: 'none',
                        fontSize: 'var(--text-caption1)',
                        fontWeight: 500,
                        pointerEvents: h.healthy ? undefined : 'none',
                        opacity: h.healthy ? 1 : 0.5,
                      }}
                    >
                      <MessageSquare size={14} />
                      {t('health.chat')}
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
