import type { VercelRequest, VercelResponse } from '@vercel/node';

// Simple Vercel serverless endpoint to proxy voice-reply requests server-side.
// Usage: POST JSON { userText?: string, audioBase64?: string, mode?: "greet" | "reply", history?: Array<{role:string,text:string}> }

const VOICE_ID = process.env.VOICE_ID ?? 'EXAVITQu4vr4xnSDxMaL';
const ELEVEN_KEY = process.env.ELEVENLABS_API_KEY ?? '';
const GEMINI_KEY = process.env.GEMINI_API_KEY ?? '';

type ChatMsg = { role: 'user' | 'model'; text: string };

function prepareForTts(text: string): string {
  return text.replace(/\bHello\b(?![\s]*[,.!?…\-—:;])/g, 'Hello,');
}

function base64ToBuffer(base64: string): Buffer {
  // Accept data URL or raw base64
  const match = base64.match(/^data:([\w/+.-]+);base64,(.*)$/);
  const raw = match ? match[2] : base64;
  return Buffer.from(raw, 'base64');
}

async function transcribeFromBase64(audioBase64: string, apiKey: string): Promise<string> {
  if (!apiKey) throw new Error('Missing ElevenLabs API key');
  const buf = base64ToBuffer(audioBase64);
  const boundary = '----helloBoundary' + Date.now();
  const crlf = '\r\n';
  const parts: Buffer[] = [];

  function pushString(s: string) {
    parts.push(Buffer.from(s, 'utf8'));
  }

  // file part
  pushString(`--${boundary}${crlf}`);
  pushString(`Content-Disposition: form-data; name="file"; filename="input.webm"${crlf}`);
  pushString(`Content-Type: audio/webm${crlf}${crlf}`);
  parts.push(buf);
  pushString(crlf);

  // model_id field
  pushString(`--${boundary}${crlf}`);
  pushString(`Content-Disposition: form-data; name="model_id"${crlf}${crlf}`);
  pushString(`scribe_v2${crlf}`);

  // language_code field
  pushString(`--${boundary}${crlf}`);
  pushString(`Content-Disposition: form-data; name="language_code"${crlf}${crlf}`);
  pushString(`eng${crlf}`);

  // end
  pushString(`--${boundary}--${crlf}`);

  const body = Buffer.concat(parts);

  const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`STT ${res.status}: ${t}`);
  }
  const json = await res.json();
  return (json.text ?? '').trim();
}

async function generateReply(userText: string, history: ChatMsg[], apiKey: string): Promise<string> {
  if (!apiKey) throw new Error('Missing Gemini API key');
  const contents = [
    ...history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    { role: 'user', parts: [{ text: userText }] },
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: process.env.SYSTEM_PROMPT ?? '' }] },
        contents,
        generationConfig: { temperature: 0.85, maxOutputTokens: 600 },
      }),
    },
  );

  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const json = await res.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim() ?? '';
  return text || 'Sorry, could you repeat that?';
}

async function synthesize(text: string, apiKey: string): Promise<string> {
  if (!apiKey) throw new Error('Missing ElevenLabs API key');
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: prepareForTts(text),
      model_id: 'eleven_turbo_v2_5',
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.35, use_speaker_boost: true },
    }),
  });
  if (!res.ok) throw new Error(`TTS ${res.status}: ${await res.text()}`);
  const buf = await res.arrayBuffer();
  return Buffer.from(buf).toString('base64');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = req.body ?? {};
    const mode = body.mode === 'greet' ? 'greet' : 'reply';
    const history: ChatMsg[] = Array.isArray(body.history) ? body.history : [];

    let userText = '';

    if (typeof body.userText === 'string' && body.userText.trim()) {
      userText = body.userText.trim();
    } else if (typeof body.audioBase64 === 'string' && body.audioBase64.trim()) {
      userText = await transcribeFromBase64(body.audioBase64, ELEVEN_KEY);
    }

    if (!userText && mode !== 'greet') {
      return res.status(400).json({ error: 'No userText or audioBase64 provided' });
    }

    const replyText = mode === 'greet' ? (process.env.GREETING ?? '') : await generateReply(userText, history, GEMINI_KEY);
    const audioBase64 = await synthesize(replyText, ELEVEN_KEY);

    return res.json({ userText, replyText, audioBase64, mime: 'audio/mpeg' });
  } catch (err: any) {
    console.error('api/voice-reply error', err);
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: message });
  }
}
