import { NextResponse } from 'next/server'
import { generateStory } from '../../../lib/azureOpenAI'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const story = await generateStory(body)
    return NextResponse.json({ success: true, story })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ success: false, error: err?.message || String(err) }, { status: 500 })
  }
}
