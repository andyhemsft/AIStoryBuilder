'use client'

import React, { useEffect, useState } from 'react'

type Story = {
  title: string
  ageRange?: string
  paragraphs: string[]
  moral?: string
  illustrations?: string[]
}

export default function StoryBuilder() {
  // Palettes (predefined tokens for kids to drag)
  const defaultCharacters = ['Luna the Cat', 'Brave Robin', 'Momo the Panda', 'Robo-Zhi', 'Sam the Squirrel']
  const defaultSettings = ['Magical Forest', 'Space Station', 'Underwater Kingdom', 'Sunny Village']
  const defaultThemes = ['Friendship', 'Courage', 'Kindness', 'Perseverance']

  const [availableCharacters, setAvailableCharacters] = useState<string[]>(defaultCharacters)
  const [availableSettings, setAvailableSettings] = useState<string[]>(defaultSettings)
  const [availableThemes, setAvailableThemes] = useState<string[]>(defaultThemes)

  // local input states for adding custom items
  const [newCharacter, setNewCharacter] = useState('')
  const [newSetting, setNewSetting] = useState('')
  const [newTheme, setNewTheme] = useState('')

  // Selected by dragging/dropping (kid-friendly story composer)
  const [selectedCharacters, setSelectedCharacters] = useState<string[]>([])
  const [selectedSetting, setSelectedSetting] = useState<string | null>(null)
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null)

  // Other options
  const [language, setLanguage] = useState<'en' | 'zh'>('en')
  const [age, setAge] = useState<number>(5)
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('short')
  const [style, setStyle] = useState('bedtime')
  const [includeIllustrations, setIncludeIllustrations] = useState(true)
  const [includeTTS, setIncludeTTS] = useState(true)

  // results and status
  const [loading, setLoading] = useState(false)
  const [story, setStory] = useState<Story | null>(null)
  const [imagesB64, setImagesB64] = useState<string[]>([])
  const [audioB64, setAudioB64] = useState<string | null>(null)

  // Load custom palettes from localStorage on mount
  useEffect(() => {
    try {
      const storedChars = localStorage.getItem('sb:characters')
      const storedSettings = localStorage.getItem('sb:settings')
      const storedThemes = localStorage.getItem('sb:themes')
      if (storedChars) setAvailableCharacters(JSON.parse(storedChars))
      if (storedSettings) setAvailableSettings(JSON.parse(storedSettings))
      if (storedThemes) setAvailableThemes(JSON.parse(storedThemes))
    } catch (e) {
      // ignore parse errors
    }
  }, [])

  // Persist palettes when they change
  useEffect(() => {
    try {
      localStorage.setItem('sb:characters', JSON.stringify(availableCharacters))
    } catch (e) {}
  }, [availableCharacters])
  useEffect(() => {
    try {
      localStorage.setItem('sb:settings', JSON.stringify(availableSettings))
    } catch (e) {}
  }, [availableSettings])
  useEffect(() => {
    try {
      localStorage.setItem('sb:themes', JSON.stringify(availableThemes))
    } catch (e) {}
  }, [availableThemes])

  // Drag helpers
  function onDragStart(e: React.DragEvent, type: string, value: string) {
    try {
      e.dataTransfer.setData('application/json', JSON.stringify({ type, value }))
    } catch (err) {
      e.dataTransfer.setData('text/plain', value)
    }
  }
  function onDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  function handleDrop(e: React.DragEvent, target: 'character' | 'setting' | 'theme') {
    e.preventDefault()
    const payload = e.dataTransfer.getData('application/json') || e.dataTransfer.getData('text/plain')
    let obj: any = null
    try {
      obj = JSON.parse(payload)
    } catch {
      obj = { type: target, value: payload }
    }

    const { type, value } = obj
    if (target === 'character') {
      if (type === 'character' || typeof value === 'string') {
        setSelectedCharacters((prev) => {
          if (prev.includes(value)) return prev
          return [...prev, value]
        })
      }
    } else if (target === 'setting') {
      setSelectedSetting(value)
    } else if (target === 'theme') {
      setSelectedTheme(value)
    }
  }

  // Add/remove helpers
  function addCharacterToSelected(value: string) {
    setSelectedCharacters((prev) => (prev.includes(value) ? prev : [...prev, value]))
  }
  function removeCharacterFromSelected(value: string) {
    setSelectedCharacters((prev) => prev.filter((p) => p !== value))
  }

  function addAvailableCharacter() {
    const v = newCharacter.trim()
    if (!v) return
    setAvailableCharacters((prev) => (prev.includes(v) ? prev : [...prev, v]))
    setNewCharacter('')
  }
  function removeAvailableCharacter(value: string) {
    setAvailableCharacters((prev) => prev.filter((p) => p !== value))
    // also remove from selected if present
    setSelectedCharacters((prev) => prev.filter((p) => p !== value))
  }

  function addAvailableSetting() {
    const v = newSetting.trim()
    if (!v) return
    setAvailableSettings((prev) => (prev.includes(v) ? prev : [...prev, v]))
    setNewSetting('')
  }
  function removeAvailableSetting(value: string) {
    setAvailableSettings((prev) => prev.filter((p) => p !== value))
    if (selectedSetting === value) setSelectedSetting(null)
  }

  function addAvailableTheme() {
    const v = newTheme.trim()
    if (!v) return
    setAvailableThemes((prev) => (prev.includes(v) ? prev : [...prev, v]))
    setNewTheme('')
  }
  function removeAvailableTheme(value: string) {
    setAvailableThemes((prev) => prev.filter((p) => p !== value))
    if (selectedTheme === value) setSelectedTheme(null)
  }

  async function handleGenerate(e?: React.FormEvent) {
    e?.preventDefault()
    setLoading(true)
    setStory(null)
    setImagesB64([])
    setAudioB64(null)

    try {
      const characters = selectedCharacters.length ? selectedCharacters.join(', ') : availableCharacters[0]
      const setting = selectedSetting || availableSettings[0]
      const theme = selectedTheme || availableThemes[0]

      const res = await fetch('/api/generate-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characters,
          setting,
          theme,
          language,
          length,
          style,
          age,
          includeIllustrations,
          includeTTS,
        }),
      })

      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || 'Failed to generate story')
      if (!json?.story) throw new Error('No story returned')

      setStory(json.story)

      if (includeIllustrations) {
        // prepare prompts: prefer model-supplied illustration prompts, otherwise derive from first 4 paragraphs
        const prompts: string[] = []
        if (json.story.illustrations && json.story.illustrations.length >= 4) {
          prompts.push(...json.story.illustrations.slice(0, 4))
        } else {
          const paras = json.story.paragraphs || []
          const baseCharacters = characters
          const baseSetting = setting
          for (let i = 0; i < 4; i++) {
            const para = paras[i] || paras[paras.length - 1] || ''
            prompts.push(
              `Watercolor children's book illustration of ${baseCharacters} in ${baseSetting}. Scene ${i + 1}: ${para}. Soft pastel colors, friendly expression, high detail, children's book style, 3:4 aspect ratio.`
            )
          }
        }

        // Generate images concurrently
        setImagesB64([])
        const imgPromises = prompts.map((p) =>
          fetch('/api/generate-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: p, size: '1024x1024' }),
          }).then((r) => r.json().catch(() => null))
        )

        const imgResults = await Promise.all(imgPromises)
        const b64s: string[] = []
        for (const r of imgResults) {
          if (r && r.success && r.b64) b64s.push(r.b64)
        }
        setImagesB64(b64s)
      }

      if (includeTTS) {
        const ttsRes = await fetch('/api/generate-tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: json.story.paragraphs.join('\n\n'), language }),
        })
        const ttsJson = await ttsRes.json()
        if (ttsJson.success && ttsJson.audio) setAudioB64(ttsJson.audio)
      }
    } catch (err: any) {
      alert(err?.message || String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* Row 1: Palettes (characters, settings, themes) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Characters palette */}
        <section className="p-3 rounded border bg-gradient-to-r from-pink-50 to-orange-50">
          <h3 className="text-lg font-bold">Characters</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {availableCharacters.map((c) => {
              const isCustom = !defaultCharacters.includes(c)
              return (
                <div key={c} className="inline-flex items-center gap-1">
                  <button
                    draggable
                    onDragStart={(e) => onDragStart(e, 'character', c)}
                    onClick={() => addCharacterToSelected(c)}
                    className="px-3 py-2 bg-white rounded shadow text-sm hover:scale-105 transition transform"
                  >
                    🐾 {c}
                  </button>
                  {isCustom && (
                    <button onClick={() => removeAvailableCharacter(c)} title="Remove" className="text-red-500 text-xs px-1">✕</button>
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-3 flex gap-2">
            <input value={newCharacter} onChange={(e) => setNewCharacter(e.target.value)} placeholder="Add a character" className="border rounded px-2 py-1 flex-1" />
            <button onClick={addAvailableCharacter} className="bg-blue-600 text-white px-3 py-1 rounded">Add</button>
          </div>
        </section>

        {/* Settings palette */}
        <section className="p-3 rounded border bg-gradient-to-r from-sky-50 to-cyan-50">
          <h3 className="text-lg font-bold">Settings</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {availableSettings.map((s) => {
              const isCustom = !defaultSettings.includes(s)
              return (
                <div key={s} className="inline-flex items-center gap-1">
                  <button draggable onDragStart={(e) => onDragStart(e, 'setting', s)} onClick={() => setSelectedSetting(s)} className="px-3 py-2 bg-white rounded shadow text-sm">
                    🗺️ {s}
                  </button>
                  {isCustom && (
                    <button onClick={() => removeAvailableSetting(s)} title="Remove" className="text-red-500 text-xs px-1">✕</button>
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-3 flex gap-2">
            <input value={newSetting} onChange={(e) => setNewSetting(e.target.value)} placeholder="Add a setting" className="border rounded px-2 py-1 flex-1" />
            <button onClick={addAvailableSetting} className="bg-blue-600 text-white px-3 py-1 rounded">Add</button>
          </div>
        </section>

        {/* Themes palette */}
        <section className="p-3 rounded border bg-gradient-to-r from-emerald-50 to-lime-50">
          <h3 className="text-lg font-bold">Themes</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {availableThemes.map((t) => {
              const isCustom = !defaultThemes.includes(t)
              return (
                <div key={t} className="inline-flex items-center gap-1">
                  <button draggable onDragStart={(e) => onDragStart(e, 'theme', t)} onClick={() => setSelectedTheme(t)} className="px-3 py-2 bg-white rounded shadow text-sm">
                    ✨ {t}
                  </button>
                  {isCustom && (
                    <button onClick={() => removeAvailableTheme(t)} title="Remove" className="text-red-500 text-xs px-1">✕</button>
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-3 flex gap-2">
            <input value={newTheme} onChange={(e) => setNewTheme(e.target.value)} placeholder="Add a theme" className="border rounded px-2 py-1 flex-1" />
            <button onClick={addAvailableTheme} className="bg-blue-600 text-white px-3 py-1 rounded">Add</button>
          </div>
        </section>
      </div>

      {/* Row 2: Build area (drop zones) */}
      <div className="p-4 rounded border bg-gray-50 mb-6">
        <h2 className="text-xl font-bold">Build your story</h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          <div className="p-3 rounded border bg-white min-h-[84px] flex flex-col" onDragOver={onDragOver} onDrop={(e) => handleDrop(e, 'character')}>
            <h4 className="font-semibold">Characters</h4>
            <div className="mt-2 flex flex-wrap gap-2">
              {selectedCharacters.length === 0 && <div className="text-sm text-gray-400">Drop characters here</div>}
              {selectedCharacters.map((c) => (
                <div key={c} className="flex items-center gap-2 bg-indigo-100 px-3 py-1 rounded">
                  <span className="text-sm">{c}</span>
                  <button onClick={() => removeCharacterFromSelected(c)} className="text-xs text-red-600">✕</button>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded border bg-white min-h-[84px] flex flex-col" onDragOver={onDragOver} onDrop={(e) => handleDrop(e, 'setting')}>
            <h4 className="font-semibold">Setting</h4>
            <div className="mt-2 text-sm">
              {selectedSetting ? (
                <div className="flex items-center gap-2 bg-green-100 px-3 py-1 rounded">
                  {selectedSetting}
                  <button onClick={() => setSelectedSetting(null)} className="text-xs text-red-600">✕</button>
                </div>
              ) : (
                <div className="text-gray-400">Drop a setting here</div>
              )}
            </div>
          </div>

          <div className="p-3 rounded border bg-white min-h-[84px] flex flex-col" onDragOver={onDragOver} onDrop={(e) => handleDrop(e, 'theme')}>
            <h4 className="font-semibold">Theme</h4>
            <div className="mt-2 text-sm">
              {selectedTheme ? (
                <div className="flex items-center gap-2 bg-amber-100 px-3 py-1 rounded">
                  {selectedTheme}
                  <button onClick={() => setSelectedTheme(null)} className="text-xs text-red-600">✕</button>
                </div>
              ) : (
                <div className="text-gray-400">Drop a theme here</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Controls */}
      <div className="p-4 rounded border bg-gray-50 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
          <div className="col-span-1">
            <label className="block text-sm font-medium">Age</label>
            <input className="w-full" type="range" min={3} max={12} value={age} onChange={(e) => setAge(Number(e.target.value))} />
            <div className="text-sm mt-1">{age} years</div>
          </div>

          <div>
            <label className="block text-sm font-medium">Language</label>
            <div className="mt-2 flex gap-2 items-center">
              <button className={`px-3 py-1 rounded ${language === 'en' ? 'bg-blue-600 text-white' : 'bg-white'}`} onClick={() => setLanguage('en')}>English</button>
              <button className={`px-3 py-1 rounded ${language === 'zh' ? 'bg-blue-600 text-white' : 'bg-white'}`} onClick={() => setLanguage('zh')}>中文</button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium">Options</label>
            <div className="mt-2 flex flex-col gap-2 whitespace-nowrap">
              <label className="flex items-center gap-2"><input type="checkbox" checked={includeIllustrations} onChange={(e) => setIncludeIllustrations(e.target.checked)} /> Illustrations</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={includeTTS} onChange={(e) => setIncludeTTS(e.target.checked)} /> Audio (TTS)</label>
            </div>
          </div>

          <div className="flex items-center justify-center md:justify-end">
            <button onClick={(e) => handleGenerate(e as any)} disabled={loading} className="w-full sm:w-auto bg-blue-600 text-white px-6 py-3 rounded text-lg font-semibold">
              {loading ? 'Generating...' : 'Generate Story'}
            </button>
          </div>
        </div>
      </div>

      {/* Row 4: Preview only (full width) */}
      <div className="p-4 rounded border bg-white">
        {story ? (
          <div>
            <h2 className="text-2xl font-semibold mb-2">{story.title}</h2>
            <div className="space-y-3">
              {story.paragraphs.map((p, idx) => (
                <p key={idx} className="text-gray-800">{p}</p>
              ))}
            </div>

            {story.moral && <p className="mt-4 italic">Moral: {story.moral}</p>}

            {imagesB64.length > 0 && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {imagesB64.map((b64, idx) => (
                  <div key={idx}>
                    <h3 className="font-medium">Illustration {idx + 1}</h3>
                    <img src={`data:image/png;base64,${b64}`} alt={`illustration ${idx + 1}`} className="rounded shadow mt-2" />
                  </div>
                ))}
              </div>
            )}

            {audioB64 && (
              <div className="mt-4">
                <h3 className="font-medium">Audio narration</h3>
                <audio controls src={`data:audio/mpeg;base64,${audioB64}`} />
              </div>
            )}
          </div>
        ) : (
          <div className="text-gray-600">No preview yet. Generate a story to see the result.</div>
        )}
      </div>
    </div>
  )
}
