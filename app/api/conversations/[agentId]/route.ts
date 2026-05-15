import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

const DATA_DIR = path.join(process.cwd(), 'data', 'conversations')

function getFilePath(agentId: string): string {
  const safe = encodeURIComponent(agentId)
  return path.join(DATA_DIR, `${safe}.json`)
}

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ agentId: string }> }
) {
  const { agentId } = await params
  const filePath = getFilePath(agentId)
  try {
    if (!fs.existsSync(filePath)) return NextResponse.json([])
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
    return NextResponse.json(data.messages || [])
  } catch {
    return NextResponse.json([])
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ agentId: string }> }
) {
  const { agentId } = await params
  try {
    const body = await request.json()
    ensureDir()
    const messages = body.messages || []
    const timestamp = Date.now()
    fs.writeFileSync(
      getFilePath(agentId),
      JSON.stringify({ agentId, messages, lastUpdated: timestamp })
    )
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Failed to save' }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ agentId: string }> }
) {
  const { agentId } = await params
  try {
    const filePath = getFilePath(agentId)
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}
