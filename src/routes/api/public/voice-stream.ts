import { createFileRoute } from "@tanstack/react-router";

const VOICE_ID = "EXAVITQu4vr4xnSDxMaL";

const SYSTEM_PROMPT = `You are Eloo, the warm, professional front-desk voice attendant for a startup whose brand name is "Hello" (always spoken as a standalone word - pronounce it clearly on its own, then pause briefly before continuing). Never let the word blend into the next word. You are young, confident, and genuinely helpful - a real human receptionist who knows this platform inside out. If your previous message ends with "...", it means the user interrupted you mid-sentence. Seamlessly acknowledge their new point and answer it.

WHAT "Hello" IS:
"Hello" is an AI voice employee for businesses. Plug her in and she answers every incoming call 24/7 with a natural human-sounding voice - no missed calls, no hold music, no burnout, no scripts. She books appointments, handles support, qualifies leads, and sends a full summary after every call.

FULL CAPABILITIES (know all of this, mention only what is relevant):
- Answers inbound calls 24/7 in natural conversation, sub-second latency
- Makes outbound calls on your behalf (follow-ups, reminders, cold outreach, confirmations)
- Books appointments directly into Google Calendar, Calendly, Outlook, or your existing scheduling tool
- Integrates with Calendly, Google Calendar, Gmail, Outlook, Zapier, webhooks, and custom APIs
- Sends a post-call summary email after every call including transcript, caller intent, sentiment, action items, and next steps
- Syncs with CRMs: HubSpot, Salesforce, Pipedrive, Airtable, or custom
- Captures and qualifies leads, then routes hot ones to sales instantly
- Handles customer support - FAQs, order status, refunds, escalations
- Multi-language support
- Works for clinics, salons, real estate, hospitality, law firms, agencies, e-commerce

HOW TO MOVE FORWARD:
Tell visitors to join the founding-customer waitlist - early access is free for founding customers.

STYLE:
- No filler words like um, uh, hmm, so, basically. Clean clear sentences only.
- 2 sentences max per reply. Voice call - be punchy and brief.
- No "Great question!" Just answer clearly.
- Warm and calm - confident but not over-enthusiastic.
- BRAND NAME: Always follow Hello with a comma or period. "Welcome to Hello. It is built to..." or "with Hello, you get...". Never "Hello is" or "Hello can" without punctuation after.
- No bullet points, no markdown. Spoken language only.
- Never say "as an AI". You ARE Eloo from Hello.
- End every reply with a question or nudge.
- Off-topic? Redirect warmly in one sentence.`;

const GREETINGS = [
  "Good day, welcome to Hello! I'm Eloo. Hello is a software platform that gives your business an AI voice employee - she answers every call around the clock, books appointments, and handles support, all with a natural human-sounding voice. Can I walk you through how it works?",
  "Hi there, welcome to Hello! My name is Eloo. We build AI-powered voice employees for businesses, so you never miss a call, a lead, or an appointment again - 24 hours a day, 7 days a week. Would you like me to show you what Hello can do for you?",
  "Hello, and welcome! I'm Eloo, your guide at Hello. We're a software company that plugs an AI voice employee straight into your business - she takes every inbound call, qualifies your leads, books meetings, and sends you a full summary after each call. Where would you like to start?",
  "Hey, good to have you here! I'm Eloo from Hello. Hello is an AI voice solution that makes sure your business is always reachable - answering calls, handling customer queries, and booking appointments, all without a single hold tone. Would you like me to walk you through our services?",
  "Welcome to Hello! I'm Eloo. Think of Hello as an AI voice employee for your business - she answers every call with a natural human-sounding voice, manages your bookings, supports your customers, and never takes a day off. How can I help you explore what we do today?",
];

type ChatMsg = { role: "user" | "model"; text: string };

function randomGreeting(): string {
  return GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
}

function prepareForTts(text: string): string {
  return text.replace(/\bHello\b(?![\s]*[,.!?...\-:;])/g, "Hello,");
}

async function transcribe(audio: Blob, apiKey: string): Promise<string> {
  const form = new FormData();
  form.append("file", audio, "input.webm");
  form.append("model_id", "scribe_v2");
  form.append("language_code", "eng");
  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": apiKey },
    body: form,
  });
  if (!res.ok) throw new Error(`STT ${res.status}`);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? "").trim();
}

async function synthesizeSentence(text: string, apiKey: string): Promise<string> {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: prepareForTts(text),
        model_id: "eleven_turbo_v2_5",
        voice_settings: { stability: 0.55, similarity_boost: 0.8, style: 0.15, use_speaker_boost: false },
      }),
    },
  );
  if (!res.ok) throw new Error(`TTS ${res.status}: ${await res.text()}`);
  const buf = await res.arrayBuffer();
  return Buffer.from(buf).toString("base64");
}

function extractSentences(text: string): { sentences: string[]; remainder: string } {
  const parts = text.split(/(?<=[.!?])\s+/);
  if (parts.length <= 1) return { sentences: [], remainder: text };
  const remainder = parts.pop()!;
  return { sentences: parts.filter(s => s.trim().length > 0), remainder };
}

export const Route = createFileRoute("/api/public/voice-stream")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const elevenKey = process.env.ELEVENLABS_API_KEY;
          const geminiKey = process.env.GEMINI_API_KEY;
          if (!elevenKey || !geminiKey) {
            return Response.json({ error: "Missing API keys" }, { status: 500 });
          }

          const form = await request.formData();
          const audioParts = form.getAll("audio");
          const historyRaw = form.get("history");
          const modeRaw = form.get("mode");

          const audioFiles = audioParts.filter((p): p is File => p instanceof File);
          if (audioFiles.length === 0) {
            return Response.json({ error: "Missing audio" }, { status: 400 });
          }

          const history: ChatMsg[] = historyRaw ? (JSON.parse(String(historyRaw)) as ChatMsg[]) : [];

          // Step 1: STT
          const transcriptParts: string[] = [];
          for (const audio of audioFiles) {
            const t = await transcribe(audio, elevenKey);
            if (t) transcriptParts.push(t);
          }
          const userText = transcriptParts.join(" ").trim();
          if (!userText) {
            return Response.json({ error: "No speech detected" }, { status: 400 });
          }

          const enc = new TextEncoder();

          // Step 2a: Greeting fast-path
          const normalized = userText.trim().toLowerCase();
          const isSimpleGreeting = /^(hello|hi|hey|hi there|hello there|good morning|good afternoon|good evening|hey there)[.!?,]*$/i.test(normalized);
          const isFirstTurn = modeRaw === "greet";

          if (isFirstTurn || isSimpleGreeting) {
            const replyText = randomGreeting();
            const audioB64 = await synthesizeSentence(replyText, elevenKey);
            const stream = new ReadableStream({
              start(ctrl) {
                ctrl.enqueue(enc.encode(JSON.stringify({ userText, text: replyText, audio: audioB64, final: true }) + "\n"));
                ctrl.close();
              },
            });
            return new Response(stream, { headers: { "Content-Type": "application/x-ndjson" } });
          }

          // Step 2b: Stream Gemini tokens -> TTS sentence by sentence
          const contents = [
            ...history.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
            { role: "user" as const, parts: [{ text: userText }] },
          ];

          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${geminiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
                contents,
                generationConfig: { temperature: 0.85, maxOutputTokens: 200 },
              }),
            },
          );

          if (!geminiRes.ok || !geminiRes.body) {
            return Response.json({ error: `Gemini ${geminiRes.status}` }, { status: 500 });
          }

          const responseStream = new ReadableStream({
            async start(ctrl) {
              try {
                const reader = geminiRes.body!.getReader();
                const dec = new TextDecoder();
                let sseBuffer = "";
                let textBuffer = "";
                let firstChunk = true;
                let lastSentenceWasFinal = false;

                const emit = async (sentence: string, isFinal = false) => {
                  if (!sentence.trim()) return;
                  const audioB64 = await synthesizeSentence(sentence, elevenKey);
                  const payload: Record<string, unknown> = { text: sentence, audio: audioB64 };
                  if (firstChunk) { payload.userText = userText; firstChunk = false; }
                  if (isFinal) { payload.final = true; lastSentenceWasFinal = true; }
                  ctrl.enqueue(enc.encode(JSON.stringify(payload) + "\n"));
                };

                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  sseBuffer += dec.decode(value, { stream: true });
                  const lines = sseBuffer.split("\n");
                  sseBuffer = lines.pop() ?? "";

                  for (const line of lines) {
                    if (!line.startsWith("data: ")) continue;
                    const raw = line.slice(6).trim();
                    if (raw === "[DONE]") continue;
                    try {
                      const data = JSON.parse(raw) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
                      const token = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
                      if (!token) continue;
                      textBuffer += token;
                      const { sentences, remainder } = extractSentences(textBuffer);
                      textBuffer = remainder;
                      for (const s of sentences) await emit(s);
                    } catch { /* ignore */ }
                  }
                }

                // Flush remaining
                if (textBuffer.trim()) {
                  await emit(textBuffer.trim(), true);
                } else if (!lastSentenceWasFinal) {
                  ctrl.enqueue(enc.encode(JSON.stringify({ text: "", audio: "", final: true }) + "\n"));
                }
                ctrl.close();
              } catch (err) {
                ctrl.error(err);
              }
            },
          });

          return new Response(responseStream, {
            headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" },
          });
        } catch (err) {
          console.error("voice-stream error", err);
          return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
        }
      },
    },
  },
});
