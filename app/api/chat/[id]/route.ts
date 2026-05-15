export const runtime = 'nodejs'

import { getAgent } from '@/lib/agents'
import { validateChatMessages, type ApiMessage, type MessageContent } from '@/lib/validation'

function extractText(content: MessageContent): string {
  if (typeof content === 'string') return content
  return content.filter((p): p is { type: 'text'; text: string } => p.type === 'text').map(p => p.text).join('\n')
}

function sseWrap(content: string): Response {
  const encoder = new TextEncoder()
  const streamBody = new ReadableStream({
    start(controller) {
      const chunkSize = 20
      for (let i = 0; i < content.length; i += chunkSize) {
        const chunk = content.slice(i, i + chunkSize)
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`))
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      controller.close()
    },
  })
  return new Response(streamBody, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}

// ── OpenAI 协议 ──────────────────────────────────────

async function tryOpenAI(agentUrl: string, systemPrompt: string, messages: ApiMessage[], model: string | null): Promise<string | null> {
  const res = await fetch(`${agentUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: model || 'default',
      stream: false,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({ role: m.role, content: extractText(m.content) })),
      ],
    }),
    signal: AbortSignal.timeout(60000),
  })

  if (!res.ok) return null // 404 / 501 / etc → fall through to A2A

  const data = await res.json()
  return data?.choices?.[0]?.message?.content || ''
}

// ── A2A JSON-RPC 协议 ───────────────────────────────

async function tryA2A(agentUrl: string, userText: string): Promise<string | null> {
  const payload = {
    jsonrpc: '2.0',
    method: 'SendMessage',
    params: {
      message: {
        role: 'user',
        parts: [{ text: userText }],
        messageId: `msg_${Date.now()}`,
      },
      configuration: { returnImmediately: false },
    },
    id: '1',
  }

  const res = await fetch(`${agentUrl}/a2a/json-rpc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(60000),
  })

  if (!res.ok) return null

  const data = await res.json()

  // JSON-RPC 错误
  if (data.error) return null

  // 从 task.history 中提取 Agent 回复
  const history = data?.result?.task?.history
  if (!history || !Array.isArray(history)) return null

  const agentMsgs = history.filter((h: { role: string }) =>
    h.role === 'ROLE_AGENT' || h.role === 'agent' || h.role === 'assistant'
  )
  if (agentMsgs.length === 0) return null

  const last = agentMsgs[agentMsgs.length - 1]
  const text = last.parts?.filter((p: { text?: string }) => p.text).map((p: { text: string }) => p.text).join('\n') || ''
  return text
}

// ── 路由入口 ────────────────────────────────────────

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agent = await getAgent(id)

  if (!agent) {
    return new Response(JSON.stringify({ error: 'Agent not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return new Response(
      JSON.stringify({ error: 'Invalid JSON in request body.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const result = validateChatMessages(body)
  if (!result.ok) {
    return new Response(
      JSON.stringify({ error: result.error }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const { messages } = result
  const rawBody = body as Record<string, unknown>
  const operatorName = typeof rawBody.operatorName === 'string' ? rawBody.operatorName : 'Operator'

  const systemPrompt = agent.description
    ? `${agent.description}\n\nYou are speaking directly with ${operatorName}. Stay fully in character. Be concise — this is a live chat. 2-4 sentences unless detail is asked for. No em dashes.`
    : `You are ${agent.name}, ${agent.title}. Respond in character. Be concise. No em dashes.`

  const userText = messages.map((m) => extractText(m.content)).join('\n')

  try {
    // 1️⃣ 先尝试 OpenAI 兼容端点
    let content = await tryOpenAI(agent.url, systemPrompt, messages, agent.model)

    // 2️⃣ 失败则回退到 A2A JSON-RPC
    if (!content) {
      console.log(`[Chat] OpenAI failed for ${agent.name}, trying A2A JSON-RPC...`)
      content = await tryA2A(agent.url, userText)
    }

    // 3️⃣ 两种协议都失败
    if (!content) {
      throw new Error(`Agent ${agent.name} does not support OpenAI or A2A protocol`)
    }

    return sseWrap(content)
  } catch (err: unknown) {
    console.error('Chat API error:', err)
    const errMsg = err instanceof Error ? err.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: `Chat request failed: ${errMsg}` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
