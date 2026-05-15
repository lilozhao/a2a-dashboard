"use client"
import { useEffect, useState, useRef, use, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Upload, X } from "lucide-react"
import type { Agent } from "@/lib/types"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorState } from "@/components/ErrorState"
import { AgentAvatar } from "@/components/AgentAvatar"
import { useSettings } from "@/app/settings-provider"
import { useI18n } from "@/lib/i18n"

function resizeImage(file: File, maxSize: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()
    reader.onload = () => {
      img.onload = () => {
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1)
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement("canvas")
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext("2d")!
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL("image/jpeg", 0.85))
      }
      img.onerror = reject
      img.src = reader.result as string
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

const TOOL_ICONS: Record<string, string> = {
  web_search: "\uD83D\uDD0D",
  read: "\uD83D\uDCC1",
  write: "\u270F\uFE0F",
  exec: "\uD83D\uDCBB",
  web_fetch: "\uD83C\uDF10",
  message: "\uD83D\uDD14",
  tts: "\uD83D\uDCAC",
  edit: "\u2702\uFE0F",
  sessions_spawn: "\uD83D\uDD04",
  memory_search: "\uD83E\udDE0",
}

function HealthDot({ healthy }: { healthy: boolean }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: 8,
        height: 8,
        borderRadius: "50%",
        flexShrink: 0,
        background: healthy ? "var(--system-green)" : "var(--system-red)",
        boxShadow: healthy
          ? "0 0 6px rgba(48,209,88,0.4)"
          : "0 0 6px rgba(255,69,58,0.4)",
      }}
    />
  )
}

/* ──────────────────────────────────────────────
   Card wrapper with consistent styling
   ────────────────────────────────────────────── */
function Card({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        background: "var(--material-regular)",
        border: "1px solid var(--separator)",
        borderRadius: "var(--radius-lg)",
        padding: "var(--space-5)",
        boxShadow: "var(--shadow-card)",
      }}
    >
      {children}
    </div>
  )
}

/* ──────────────────────────────────────────────
   Loading skeleton for the detail page
   ────────────────────────────────────────────── */
function DetailSkeleton() {
  return (
    <div className="h-full overflow-y-auto" style={{ background: "var(--bg)" }}>
      {/* Header skeleton */}
      <div
        className="sticky top-0 z-10 px-6 py-4 flex items-center justify-between"
        style={{
          background: "var(--material-regular)",
          borderBottom: "1px solid var(--separator)",
        }}
      >
        <Skeleton width={80} height={16} />
        <Skeleton width={100} height={36} style={{ borderRadius: "var(--radius-md)" }} />
      </div>
      <div
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "var(--space-8) var(--space-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-5)",
        }}
      >
        {/* Hero skeleton */}
        <div className="flex items-center gap-4">
          <Skeleton
            width={64}
            height={64}
            style={{ borderRadius: 16 }}
          />
          <div className="flex flex-col gap-2">
            <Skeleton width={140} height={22} />
            <Skeleton width={200} height={14} />
          </div>
        </div>
        {/* Card skeletons */}
        {[1, 2, 3].map((i) => (
          <Skeleton
            key={i}
            height={120}
            style={{
              width: "100%",
              borderRadius: "var(--radius-lg)",
            }}
          />
        ))}
      </div>
    </div>
  )
}

/* ──────────────────────────────────────────────
   Agent Detail Page
   ────────────────────────────────────────────── */
export default function AgentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const { t } = useI18n()
  const { settings, setAgentOverride, clearAgentOverride } = useSettings()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [agent, setAgent] = useState<Agent | null>(null)
  const [allAgents, setAllAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(() => {
    setLoading(true)
    setError(null)
    fetch("/api/agents")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch agents")
        return r.json()
      })
      .then((agents) => {
        setAllAgents(agents)
        setAgent(agents.find((a: Agent) => a.id === id) || null)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function handleImageUpload(file: File) {
    try {
      const dataUrl = await resizeImage(file, 200)
      setAgentOverride(id, { profileImage: dataUrl })
    } catch {
      // silently fail
    }
  }

  if (loading) return <DetailSkeleton />
  if (error) return <ErrorState message={error} onRetry={loadData} />
  if (!agent) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full gap-3"
        style={{ background: "var(--bg)" }}
      >
        <div
          style={{
            fontSize: "var(--text-headline)",
            color: "var(--text-secondary)",
          }}
        >
          {t('agent.notFound')}
        </div>
        <Link
          href="/"
          className="focus-ring"
          style={{
            color: "var(--system-blue)",
            fontSize: "var(--text-body)",
          }}
        >
          &larr; {t('agent.backToMap')}
        </Link>
      </div>
    )
  }

  const parent = agent.reportsTo
    ? allAgents.find((a) => a.id === agent.reportsTo)
    : null
  const children = agent.directReports
    .map((cid) => allAgents.find((a) => a.id === cid))
    .filter(Boolean) as Agent[]

  return (
    <div className="h-full overflow-y-auto" style={{ background: "var(--bg)" }}>
      {/* ── Sticky header ── */}
      <div
        className="sticky top-0 z-10"
        style={{
          background: "var(--material-regular)",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
          borderBottom: "1px solid var(--separator)",
        }}
      >
        {/* Color strip */}
        <div style={{ height: 3, background: agent.color }} />

        <div
          className="flex items-center justify-between"
          style={{ padding: "var(--space-3) var(--space-6)" }}
        >
          <Link
            href="/"
            className="focus-ring"
            style={{
              color: "var(--system-blue)",
              fontSize: "var(--text-body)",
              fontWeight: "var(--weight-medium)",
              textDecoration: "none",
            }}
          >
            &larr; {t('agent.backToMap')}
          </Link>
          <button
            onClick={() => router.push(`/chat/${agent.id}`)}
            className="focus-ring"
            aria-label={t('agent.openChat')}
            style={{
              background: "var(--accent)",
              color: "var(--accent-contrast)",
              border: "none",
              borderRadius: "var(--radius-md)",
              padding: "var(--space-2) var(--space-5)",
              fontSize: "var(--text-body)",
              fontWeight: "var(--weight-semibold)",
              cursor: "pointer",
              transition: "all 150ms var(--ease-spring)",
            }}
          >
            {t('agent.openChat')} &rarr;
          </button>
        </div>
      </div>

      {/* ── Content ── */}
      <div
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "var(--space-8) var(--space-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-5)",
        }}
      >
        {/* ── Hero section ── */}
        <div className="flex items-start gap-4">
          <div style={{ position: "relative", flexShrink: 0 }}>
            <AgentAvatar agent={agent} size={64} borderRadius={16} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                marginTop: "var(--space-2)",
                justifyContent: "center",
              }}
            >
              <button
                onClick={() => fileInputRef.current?.click()}
                title={t('agent.uploadPhoto')}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "2px 8px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--fill-tertiary)",
                  color: "var(--text-tertiary)",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "var(--text-caption2)",
                  fontWeight: "var(--weight-medium)",
                }}
              >
                <Upload size={10} />
                {t('agent.photo')}
              </button>
              {settings.agentOverrides[agent.id]?.profileImage && (
                <button
                  onClick={() => setAgentOverride(agent.id, { profileImage: undefined })}
                  title={t('agent.removePhoto')}
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: "var(--fill-tertiary)",
                    color: "var(--text-tertiary)",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <X size={10} />
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleImageUpload(file)
                e.target.value = ""
              }}
            />
          </div>
          <div>
            <h1
              style={{
                fontSize: "var(--text-title1)",
                fontWeight: "var(--weight-bold)",
                letterSpacing: "-0.5px",
                color: "var(--text-primary)",
                margin: 0,
                lineHeight: 1.2,
              }}
            >
              {agent.name}
            </h1>
            <p
              style={{
                fontSize: "var(--text-subheadline)",
                color: "var(--text-secondary)",
                margin: "2px 0 0",
              }}
            >
              {agent.title}
            </p>
            {agent.model && (
              <span
                style={{
                  display: "inline-block",
                  marginTop: "var(--space-1)",
                  fontSize: "var(--text-caption2)",
                  fontFamily: "var(--font-mono)",
                  color: "var(--text-tertiary)",
                  background: "var(--fill-secondary)",
                  padding: "1px 8px",
                  borderRadius: 6,
                }}
              >
                {agent.model.split("/").pop()}
              </span>
            )}
            {/* Color swatch */}
            <div
              style={{
                display: "inline-block",
                marginTop: "var(--space-2)",
                width: 40,
                height: 3,
                borderRadius: 2,
                background: agent.color,
              }}
            />
          </div>
        </div>

        {/* ── About card ── */}
        <Card>
          <div className="section-header" style={{ marginBottom: "var(--space-3)" }}>
            {t('agent.about')}
          </div>
          <p
            style={{
              fontSize: "var(--text-body)",
              lineHeight: 1.65,
              color: "var(--text-secondary)",
              margin: 0,
            }}
          >
            {agent.description}
          </p>
        </Card>

        {/* ── Two-column: Tools + Hierarchy ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Tools card */}
          <Card>
            <div className="section-header" style={{ marginBottom: "var(--space-3)" }}>
              {t('agent.tools')}
            </div>
            <div className="flex flex-wrap gap-2">
              {agent.tools.map((t) => (
                <span
                  key={t}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "var(--fill-secondary)",
                    borderRadius: 8,
                    padding: "6px 12px",
                    fontSize: "var(--text-caption1)",
                    fontFamily: "var(--font-mono)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {TOOL_ICONS[t] && (
                    <span style={{ fontSize: "var(--text-caption2)" }}>
                      {TOOL_ICONS[t]}
                    </span>
                  )}
                  {t}
                </span>
              ))}
            </div>
          </Card>

          {/* Hierarchy card */}
          <Card>
            <div className="section-header" style={{ marginBottom: "var(--space-3)" }}>
              {t('agent.hierarchy')}
            </div>
            {parent && (
              <div style={{ marginBottom: "var(--space-3)" }}>
                <div
                  style={{
                    fontSize: "var(--text-caption2)",
                    color: "var(--text-tertiary)",
                    marginBottom: 2,
                  }}
                >
                  {t('agent.reportsTo')}
                </div>
                <Link
                  href={`/agents/${parent.id}`}
                  className="focus-ring"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "var(--space-2)",
                    fontSize: "var(--text-body)",
                    fontWeight: "var(--weight-medium)",
                    color: "var(--system-blue)",
                    textDecoration: "none",
                  }}
                >
                  <span>{parent.emoji}</span>
                  <span>{parent.name}</span>
                  <span style={{ color: "var(--text-tertiary)" }}>&rarr;</span>
                </Link>
              </div>
            )}
            {children.length > 0 && (
              <div>
                <div
                  style={{
                    fontSize: "var(--text-caption2)",
                    color: "var(--text-tertiary)",
                    marginBottom: 2,
                  }}
                >
                  {t('agent.directReports', { n: children.length })}
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                  }}
                >
                  {children.map((c) => (
                    <Link
                      key={c.id}
                      href={`/agents/${c.id}`}
                      className="focus-ring"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "var(--space-2)",
                        fontSize: "var(--text-body)",
                        fontWeight: "var(--weight-medium)",
                        color: "var(--system-blue)",
                        textDecoration: "none",
                        padding: "2px 0",
                      }}
                    >
                      <span>{c.emoji}</span>
                      <span>{c.name}</span>
                      <span style={{ color: "var(--text-tertiary)" }}>&rarr;</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {!parent && children.length === 0 && (
              <div
                style={{
                  fontSize: "var(--text-footnote)",
                  color: "var(--text-tertiary)",
                }}
              >
                {t('agent.noHierarchy')}
              </div>
            )}
          </Card>
        </div>

        {/* ── Health Status card ── */}
        <Card>
          <div className="section-header" style={{ marginBottom: "var(--space-3)" }}>
            {t('agent.healthStatus')}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
              <HealthDot healthy={agent.healthy} />
              <span style={{
                fontSize: "var(--text-body)",
                fontWeight: "var(--weight-semibold)",
                color: agent.healthy ? "var(--system-green)" : "var(--system-red)",
              }}>
                {agent.healthy ? t('agent.online') : t('agent.offline')}
              </span>
            </div>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "var(--space-3)",
            }}>
              <div>
                <div style={{ fontSize: "var(--text-caption2)", color: "var(--text-tertiary)" }}>{t('agent.a2aVersion')}</div>
                <div style={{ fontSize: "var(--text-body)", fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                  {agent.a2aVersion || t('agent.unknown')}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "var(--text-caption2)", color: "var(--text-tertiary)" }}>{t('agent.lastHeartbeat')}</div>
                <div style={{ fontSize: "var(--text-body)", fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                  {agent.lastHeartbeat ? new Date(agent.lastHeartbeat).toLocaleString("zh-CN") : t('health.nA')}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "var(--text-caption2)", color: "var(--text-tertiary)" }}>{t('agent.endpoint')}</div>
                <div style={{ fontSize: "var(--text-caption1)", fontFamily: "var(--font-mono)", color: "var(--text-secondary)", wordBreak: "break-all" }}>
                  {agent.url}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* ── Capabilities & Skills card ── */}
        <Card>
          <div className="section-header" style={{ marginBottom: "var(--space-3)" }}>
            {t('agent.capabilitiesSkills')}
          </div>
          {agent.skills.length > 0 && (
            <div style={{ marginBottom: "var(--space-3)" }}>
              <div style={{ fontSize: "var(--text-caption2)", color: "var(--text-tertiary)", marginBottom: "var(--space-2)" }}>
                {t('agent.skills')}
              </div>
              <div className="flex flex-wrap gap-2">
                {agent.skills.map((s) => (
                  <span
                    key={s}
                    style={{
                      display: "inline-block",
                      padding: "4px 12px",
                      borderRadius: "var(--radius-sm)",
                      background: "rgba(77,182,172,0.12)",
                      color: "var(--accent)",
                      fontSize: "var(--text-caption1)",
                      fontWeight: "var(--weight-medium)",
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
          {Object.keys(agent.capabilities).length > 0 && (
            <div>
              <div style={{ fontSize: "var(--text-caption2)", color: "var(--text-tertiary)", marginBottom: "var(--space-2)" }}>
                {t('agent.capabilities')}
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(agent.capabilities).map(([key, val]) => (
                  <span
                    key={key}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "4px 12px",
                      borderRadius: "var(--radius-sm)",
                      background: val ? "rgba(48,209,88,0.08)" : "rgba(120,120,128,0.08)",
                      color: val ? "var(--system-green)" : "var(--text-tertiary)",
                      fontSize: "var(--text-caption1)",
                      fontWeight: "var(--weight-medium)",
                    }}
                  >
                    {val ? "✓" : "✗"} {key}
                  </span>
                ))}
              </div>
            </div>
          )}
          {agent.skills.length === 0 && Object.keys(agent.capabilities).length === 0 && (
            <div style={{ fontSize: "var(--text-footnote)", color: "var(--text-tertiary)" }}>
              {t('agent.noSkills')}
            </div>
          )}
        </Card>

        {/* ── A2A Connection card ── */}
        <Card>
          <div className="section-header" style={{ marginBottom: "var(--space-3)" }}>
            {t('agent.a2aConnection')}
          </div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            gap: "var(--space-3)",
          }}>
            <div>
              <div style={{ fontSize: "var(--text-caption2)", color: "var(--text-tertiary)" }}>{t('agent.host')}</div>
              <div style={{ fontSize: "var(--text-body)", fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                {agent.host || t('health.nA')}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "var(--text-caption2)", color: "var(--text-tertiary)" }}>{t('agent.port')}</div>
              <div style={{ fontSize: "var(--text-body)", fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                {agent.port || t('health.nA')}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "var(--text-caption2)", color: "var(--text-tertiary)" }}>{t('agent.model')}</div>
              <div style={{ fontSize: "var(--text-body)", fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                {agent.model || t('agent.unknown')}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
