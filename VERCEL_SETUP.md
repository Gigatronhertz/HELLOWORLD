# Vercel setup — Environment variables & deployment

This project uses a serverless endpoint at `/api/voice-reply` so your third-party API keys never run in the browser. Add the secrets to Vercel and deploy:

## Add environment variables (recommended: via Vercel web UI)

1. Go to your Vercel dashboard → your project → Settings → Environment Variables.
2. Add the following variables:
   - `ELEVENLABS_API_KEY` — value: (your ElevenLabs API key)
   - `GEMINI_API_KEY` — value: (your Google Gemini API key)
   - Optional: `VOICE_ID`, `SYSTEM_PROMPT`, `GREETING` if you want custom values
3. Add them to both Preview and Production (and Development if you use Vercel for local dev).

## Add environment variables via Vercel CLI

If you prefer CLI, install Vercel and run:

```bash
npm i -g vercel
vercel login
# add to preview
vercel env add ELEVENLABS_API_KEY preview
vercel env add GEMINI_API_KEY preview
# add to production
vercel env add ELEVENLABS_API_KEY production
vercel env add GEMINI_API_KEY production
```

You will be prompted to paste the value.

## Local testing with `.env.local`

For local development (not committed to git):

1. Copy `.env.example` → `.env.local`.
2. Fill in the keys.
3. Start dev server:

```bash
npm install
npm run dev
# or, with Vercel CLI to emulate serverless functions:
vercel dev
```

When running `vercel dev`, the `api/` functions are served locally and will use `process.env` values from your shell or `.env.local`.

## Deploying

1. Commit your changes (do not commit `.env.local`).
2. Push to your git remote that Vercel is connected to — Vercel will build and deploy automatically.
3. Test the live endpoint and the frontend. The frontend is already wired to call `/api/voice-reply`.

## Notes

- `.env.local` is ignored by `.gitignore`.
- Do not paste secrets into public channels or commit them.
- If you want me to add GitHub Actions or automatic secrets syncing, I can help with that.
