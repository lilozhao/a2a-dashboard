import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

const DATA_FILE = path.join(process.cwd(), 'data', 'onboarded.json')

function readOnboarded(): boolean {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
      return data.onboarded === true
    }
  } catch {}
  return false
}

function writeOnboarded(value: boolean): void {
  const dir = path.dirname(DATA_FILE)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(DATA_FILE, JSON.stringify({ onboarded: value }))
}

export async function GET() {
  return NextResponse.json({ onboarded: readOnboarded() })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    writeOnboarded(body.onboarded === true)
    return NextResponse.json({ onboarded: body.onboarded === true })
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
}
