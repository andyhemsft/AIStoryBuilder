import { NextResponse } from 'next/server'
import { generateImage } from '../../../lib/azureImage'

export async function POST(req: Request) {
  try {
    const { prompt, size } = await req.json()
    const b64 = await generateImage(prompt, size)
    return NextResponse.json({ success: true, b64 })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ success: false, error: err?.message || String(err) }, { status: 500 })
  }
}
