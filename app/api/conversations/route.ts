import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

const DATA_DIR = path.join(process.cwd(), 'data', 'conversations')

export async function GET() {
  try {
    if (!fs.existsSync(DATA_DIR)) return NextResponse.json([])
    const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'))
    const ids = files.map(f => decodeURIComponent(f.replace('.json', '')))
    return NextResponse.json(ids)
  } catch {
    return NextResponse.json([])
  }
}
