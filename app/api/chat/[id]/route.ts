export const runtime = 'nodejs'

import { getAgent } from '@/lib/agents'
import { validateChatMessages } from '@/lib/validation'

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

  try {
    // Call agent's own /v1/chat/completions endpoint directly
    const agentResponse = await fetch(`${agent.url}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: agent.model || 'default',
        stream: false,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map(m => ({ role: m.role, content: m.content })),
        ],
      }),
      signal: AbortSignal.timeout(60000),
    })

    if (!agentResponse.ok) {
      throw new Error(`Agent returned HTTP ${agentResponse.status}`)
    }

    const data = await agentResponse.json()
    const content = data?.choices?.[0]?.message?.content || ''

    // Wrap non-streaming response as SSE for UI compatibility
    const encoder = new TextEncoder()
    const streamBody = new ReadableStream({
      start(controller) {
        // Simulate streaming by sending content in chunks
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
  } catch (err: unknown) {
    console.error('Chat API error:', err)

    const errMsg = err instanceof Error ? err.message : 'Unknown error'
    let userMessage = `Chat request failed: ${errMsg}`

    return new Response(
      JSON.stringify({ error: userMessage }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
