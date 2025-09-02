/**
 * Minimal Azure OpenAI helper for chat completions.
 * Exports a generateStory function which calls the Azure OpenAI chat completions
 * deployment and attempts to parse a JSON object from the model's output.
 */

export type GenerateStoryOptions = {
  characters: string
  setting: string
  theme: string
  language: 'en' | 'zh'
  length: 'short' | 'medium' | 'long'
  style: string
  age: number
  includeIllustrations?: boolean
  includeTTS?: boolean
}

export async function generateStory(opts: GenerateStoryOptions) {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT
  const key = process.env.AZURE_OPENAI_KEY
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT

  if (!endpoint || !key || !deployment) {
    throw new Error('Please set AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_KEY and AZURE_OPENAI_DEPLOYMENT in environment')
  }

  const system =
    opts.language === 'zh'
      ? "你是一位儿童故事作家。请仅以 JSON 格式输出，包含字段：title, ageRange, paragraphs (数组), moral, illustrations (数组的图片提示语)。不要添加多余的文本。"
      : 'You are a friendly children\'s story writer. Only output JSON with the fields: title, ageRange, paragraphs (array), moral, illustrations (array of image prompts). Do not add extra explanation.'

  const user =
    opts.language === 'zh'
      ? `用中文写一篇适合${opts.age}岁孩子的${opts.length}（${opts.style}）故事。人物：${opts.characters}；场景：${opts.setting}；主题：${opts.theme}。输出 JSON：{ "title": "...", "ageRange": "...", "paragraphs": ["..."], "moral": "...", "illustrations": ["prompt1", "prompt2"] }`
      : `Write a ${opts.length} ${opts.style} story for a child aged ${opts.age}. Characters: ${opts.characters}. Setting: ${opts.setting}. Theme: ${opts.theme}. Output only JSON with the fields: title, ageRange, paragraphs (array), moral, illustrations (array of image prompts).`

  const payload = {
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    max_tokens: 900,
    temperature: 0.8,
  }

  const url = `${endpoint}/openai/deployments/${deployment}/chat/completions?api-version=2023-05-15`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': key,
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const t = await res.text()
    throw new Error(`Azure OpenAI returned ${res.status}: ${t}`)
  }

  const json = await res.json()
  const content = json?.choices?.[0]?.message?.content ?? json?.choices?.[0]?.text

  if (!content) {
    throw new Error('No content returned from Azure OpenAI')
  }

  // Try parse JSON from content, even if wrapped in markdown or code fences
  const parsed = tryParseJSON(content)
  if (!parsed) {
    throw new Error('Unable to parse JSON from model output')
  }

  return parsed
}

function tryParseJSON(text: string): any | null {
  // First try direct parse
  try {
    return JSON.parse(text)
  } catch (e) {
    // attempt to extract first JSON object/array found
    const firstBrace = text.indexOf('{')
    const lastBrace = text.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const substr = text.substring(firstBrace, lastBrace + 1)
      try {
        return JSON.parse(substr)
      } catch (e) {
        // continue
      }
    }

    const firstBracket = text.indexOf('[')
    const lastBracket = text.lastIndexOf(']')
    if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
      const substr = text.substring(firstBracket, lastBracket + 1)
      try {
        return JSON.parse(substr)
      } catch (e) {
        // continue
      }
    }

    // remove common fencing
    const fenced = text.replace(/```json|```/g, '').trim()
    try {
      return JSON.parse(fenced)
    } catch (e) {
      return null
    }
  }
}
