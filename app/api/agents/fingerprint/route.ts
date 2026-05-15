import { NextResponse } from 'next/server'
import { getRegistryTimestamp } from '@/lib/a2a-client'

/**
 * Lightweight fingerprint endpoint for A2A agent change detection.
 *
 * Uses the A2A Registry's updatedAt timestamp instead of filesystem mtimes.
 * The frontend polls this every 15 seconds to know when to refresh agent data.
 */
export async function GET() {
  try {
    const ts = await getRegistryTimestamp()
    if (ts) {
      return NextResponse.json({ fingerprint: ts })
    }
    return NextResponse.json({ fingerprint: 'registry-unreachable' })
  } catch {
    return NextResponse.json({ fingerprint: 'error' })
  }
}
