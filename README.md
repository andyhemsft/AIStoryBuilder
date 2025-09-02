Story Builder — Next.js + Azure OpenAI + Azure TTS

This repository contains a minimal scaffold for a children story builder using Next.js (App Router, TypeScript, Tailwind). It targets Azure OpenAI for LLM and (optionally) image generation, and Azure Cognitive Services TTS for audio narration.

What I created
- `app/` — Next.js app with a `StoryBuilder` form.
- `app/api/generate-story/route.ts` — server route that calls Azure OpenAI to generate a JSON story.
- `app/api/generate-image/route.ts` — server route to generate a base64 image (using Azure OpenAI image endpoint).
- `app/api/generate-tts/route.ts` — server route to generate TTS audio (base64 MP3) via Azure Cognitive Services.
- `lib/azureOpenAI.ts`, `lib/azureImage.ts`, `lib/azureTTS.ts` — small helpers for calling Azure services.
- Tailwind and other config files.

Setup
1. Copy `.env.local.example` to `.env.local` and set your Azure keys and endpoints.
2. Install dependencies and run the dev server.

Notes
- This is an MVP scaffold. Replace or tune the Azure endpoints, model/deployment names and API-version strings according to your Azure subscription.
- For image generation, Azure OpenAI image path/parameters might differ by account. The wrapper attempts a common endpoint; if your Azure image deployment uses a different path, update `lib/azureImage.ts`.
- This code expects you to install dependencies locally (Next.js, React, Tailwind). Run `npm install` then `npm run dev`.

Security
- Keep keys in server-side environment variables. Do not expose them to the browser.
- Consider adding moderation and content filtering before presenting content to children.
