import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json(
    { error: 'TTS service not configured. Set TTS_API_URL to enable text-to-speech.' },
    { status: 501 }
  )
}
