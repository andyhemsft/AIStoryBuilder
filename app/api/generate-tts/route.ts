import { NextResponse } from 'next/server'
import { synthesizeSpeech } from '../../../lib/azureTTS'

export async function POST(req: Request) {
  try {
    const { text, language } = await req.json()
    const audioB64 = await synthesizeSpeech(text, language)
    return NextResponse.json({ success: true, audio: audioB64 })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ success: false, error: err?.message || String(err) }, { status: 500 })
  }
}
