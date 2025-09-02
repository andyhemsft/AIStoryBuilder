/**
 * Azure TTS helper. Uses the Cognitive Services token endpoint to request a short-lived token
 * and then POSTs SSML to the TTS endpoint to get back audio bytes (MP3). Returns base64 string.
 */

function escapeXml(unsafe: string) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function synthesizeSpeech(text: string, language: 'en' | 'zh' = 'en') {
  const region = process.env.AZURE_TTS_REGION
  const key = process.env.AZURE_TTS_KEY
  if (!region || !key) {
    throw new Error('Please set AZURE_TTS_REGION and AZURE_TTS_KEY in environment')
  }

  // obtain token
  const tokenRes = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': key,
    },
  })
  if (!tokenRes.ok) {
    const t = await tokenRes.text()
    throw new Error('Failed to obtain TTS token: ' + t)
  }
  const token = await tokenRes.text()

  const voice = language === 'zh' ? 'zh-CN-XiaoxiaoNeural' : 'en-US-JennyNeural'
  const ssml = `<?xml version="1.0" encoding="utf-8"?>\n<speak version='1.0' xml:lang='${language === 'zh' ? 'zh-CN' : 'en-US'}'>\n  <voice name='${voice}'>${escapeXml(text)}</voice>\n</speak>`

  const ttsRes = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
      'User-Agent': 'story-builder',
    },
    body: ssml,
  })

  if (!ttsRes.ok) {
    const t = await ttsRes.text()
    throw new Error('TTS failed: ' + t)
  }

  const arrayBuffer = await ttsRes.arrayBuffer()
  const b64 = Buffer.from(arrayBuffer).toString('base64')
  return b64
}
