// Simple REST-based call to Azure OpenAI image generation (DALL·E 3) using api-key or subscription key.
export async function generateImage(prompt: string, size = '1024x1024', style = 'vivid') {
  const endpoint = (process.env.AZURE_OPENAI_ENDPOINT || '').replace(/\/$/, '')
  const apiVersion = process.env.OPENAI_API_VERSION || '2024-02-01'
  const deployment = process.env.AZURE_OPENAI_IMAGE_DEPLOYMENT || 'dall-e-3'

  const apiKey = process.env.AZURE_OPENAI_KEY

  if (!endpoint) throw new Error('AZURE_OPENAI_ENDPOINT is not set')
  if (!apiKey) throw new Error('No API key found. Set AZURE_OPENAI_API_KEY or AZURE_OPENAI_KEY (or AZURE_OPENAI_SUBSCRIPTION_KEY)')

  const url = `${endpoint}/openai/deployments/${encodeURIComponent(deployment)}/images/generations?api-version=${encodeURIComponent(apiVersion)}`

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  headers['api-key'] = apiKey

  const body: any = {
    prompt,
    size,
    n: 1,
    style,
    response_format: 'b64_json',
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  const text = await res.text()
  if (!res.ok) {
    // try to parse JSON error for richer message
    try {
      const jsonErr = JSON.parse(text)
      throw new Error(`Image generation failed ${res.status}: ${JSON.stringify(jsonErr)}`)
    } catch (e) {
      throw new Error(`Image generation failed ${res.status}: ${text}`)
    }
  }

  let json: any
  try {
    json = JSON.parse(text)
  } catch (e) {
    throw new Error('Failed to parse image generation response as JSON: ' + text)
  }

  // Common Azure shapes: data[0].b64_json or data[0].b64 or data[0].url
  const b64 = json?.data?.[0]?.b64_json || json?.data?.[0]?.b64 || json?.output?.[0]?.b64 || json?.output?.[0]?.b64_json
  if (b64) return b64

  const imageUrl = json?.data?.[0]?.url || json?.output?.[0]?.url
  if (imageUrl) {
    const imageRes = await fetch(imageUrl)
    if (!imageRes.ok) throw new Error(`Failed to fetch generated image URL: ${imageRes.status}`)
    const buffer = Buffer.from(await imageRes.arrayBuffer())
    return buffer.toString('base64')
  }

  throw new Error('Image generation returned no base64 data or URL')
}

export default generateImage
