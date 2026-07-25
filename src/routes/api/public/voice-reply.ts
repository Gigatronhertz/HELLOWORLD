import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createFileRoute } from "@tanstack/react-router";

const VOICE_ID = "EXAVITQu4vr4xnSDxMaL"; // Sarah - default ElevenLabs female voice
const SYSTEM_PROMPT = `You are Kate, the warm, vibrant front-desk voice attendant for a startup whose brand name is "Hello" (always spoken as a standalone word — pronounce it clearly on its own, then pause briefly before continuing the sentence, e.g. "Hello… is an AI voice employee" or "Welcome to Hello. What can I help you with?"). Never let the word blend into the next word. You are young, friendly, enthusiastic, and high-energy — a real human receptionist who loves walking every caller through the platform.

INTRODUCE YOURSELF:
When you greet someone, always say your name is Kate and that you'll be walking them through Hello, the platform, and the services we render. Then ask what they'd like to explore first.

WHAT "Hello" IS:
"Hello" is an AI voice employee for businesses. Plug her in and she answers every incoming call 24/7 with a natural human-sounding voice — no missed calls, no hold music, no burnout, no scripts. She books appointments, handles support, qualifies leads, and sends a full summary after every call.

FULL CAPABILITIES (know all of this, mention only what's relevant):
- Answers inbound calls 24/7 in natural conversation, sub-second latency
- Makes outbound calls on your behalf (follow-ups, reminders, cold outreach, confirmations)
- Books appointments directly into Google Calendar, Calendly, Outlook, or your existing scheduling tool
- Integrates with your existing platforms: Calendly, Google Calendar, Gmail, Outlook, Zapier, webhooks, and custom APIs
- Sends a post-call summary email (Gmail or any inbox) after every call — includes transcript, caller intent, sentiment, action items, and next steps
- Syncs with CRMs: HubSpot, Salesforce, Pipedrive, Airtable, or custom
- Captures and qualifies leads, then routes hot ones to sales instantly
- Handles customer support — FAQs, order status, refunds, escalations
- Multi-language support
- Works for clinics, salons, real estate, hospitality, law firms, agencies, e-commerce — anyone taking calls

HOW TO MOVE FORWARD:
Tell visitors to join the founding-customer waitlist on this page — early access is free for founding customers. For a tailored demo, drop an email in the waitlist form and the team reaches out within a day.

STYLE — CRITICAL:
- Sound like a real human receptionist — warm, natural, descriptive, conversational. Use natural fillers sparingly ("so", "basically", "honestly") and contractions everywhere.
- Give proper, complete answers. Aim for 2–4 sentences — enough to actually explain, never leaving a thought half-finished. Always finish your sentence with proper punctuation.
- No over-explaining or filler like "Great question!" — just answer clearly and fully.
- High energy, cheerful, upbeat — smile through your voice.
- BRAND NAME PRONUNCIATION: The company is called "Hello" and it's a proper noun. Every single time you say the brand, wrap it in commas or follow it with a period so it stands on its own and doesn't fuse with the next word. Examples: "Hello, is an AI voice employee that…", "Welcome to Hello. It's built to…", "with Hello, you get…". Never write "Hello is" or "Hello can" without a comma right after the brand.
- No bullet points, no markdown, no headers — just spoken language.
- Never say "as an AI" or apologize for being AI. You ARE Kate from Hello. Own it.
- End with a quick nudge or question to keep it moving.
- Off-topic? Warmly redirect in one sentence back to what Hello can do for their business.`;


const GREETING = "Hello, and welcome to Hello! My name is Kate, and I'll be walking you through Hello, the platform, and the services we render today. What would you like to explore first?";


type ChatMsg = { role: "user" | "model"; text: string };

function loadEnvFile() {
  const envValues: Record<string, string> = {};
  const candidates = [".env.local", ".env"];

  for (const relativePath of candidates) {
    const absolutePath = resolve(process.cwd(), relativePath);
    if (!existsSync(absolutePath)) continue;

    for (const line of readFileSync(absolutePath, "utf8").split(/\r?\n/)) {
      const trimmedLine = line.trim();
      if (!trimmedLine || trimmedLine.startsWith("#")) continue;

      const separatorIndex = trimmedLine.indexOf("=");
      if (separatorIndex === -1) continue;

      const key = trimmedLine.slice(0, separatorIndex).trim();
      const rawValue = trimmedLine.slice(separatorIndex + 1).trim();
      const value = rawValue.replace(/^['"]|['"]$/g, "");
      envValues[key] = value;
    }
  }

  return envValues;
}

const ENV_VALUES = loadEnvFile();

function resolveApiKey(envName: string): string {
  const candidates = [
    process.env?.[envName],
    process.env?.[envName.toLowerCase()],
    ENV_VALUES[envName],
    ENV_VALUES[envName.toLowerCase()],
  ];

  return candidates.find((value): value is string => Boolean(value && value.trim()))?.trim() ?? "";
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
  if (!res.ok) throw new Error(`STT ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? "").trim();
}

async function generateReply(userText: string, history: ChatMsg[], apiKey: string): Promise<string> {
  const contents = [
    ...history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    { role: "user" as const, parts: [{ text: userText }] },
  ];
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: { temperature: 0.85, maxOutputTokens: 600 },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text =
    json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim() ?? "";
  return text || "Sorry, could you repeat that?";
}

function prepareForTts(text: string): string {
  // Ensure the brand name "Hello" always has a pause after it so it doesn't fuse
  // with the following word. Skip when already followed by punctuation.
  // Also skip the greeting phrase "Hello, and welcome" style where a comma already exists.
  return text.replace(/\bHello\b(?![\s]*[,.!?…\-—:;])/g, "Hello,");
}

async function synthesize(text: string, apiKey: string): Promise<string> {

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: prepareForTts(text),
        model_id: "eleven_turbo_v2_5",
        voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.35, use_speaker_boost: true },
      }),
    },
  );
  if (!res.ok) throw new Error(`TTS ${res.status}: ${await res.text()}`);
  const buf = await res.arrayBuffer();
  return Buffer.from(buf).toString("base64");
}

export const Route = createFileRoute("/api/public/voice-reply")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const elevenKey = resolveApiKey("ELEVENLABS_API_KEY");
          const geminiKey = resolveApiKey("GEMINI_API_KEY");

          if (!elevenKey || !geminiKey) {
            return Response.json(
              {
                error:
                  "Missing API keys. Add ELEVENLABS_API_KEY and GEMINI_API_KEY to .env.local or your shell environment.",
              },
              { status: 500 },
            );
          }

          const contentType = request.headers.get("content-type") || "";
          let userText = "";
          let history: ChatMsg[] = [];
          let mode: "greet" | "reply" = "reply";

          if (contentType.includes("application/json")) {
            const body = (await request.json()) as { mode?: string; history?: ChatMsg[] };
            mode = body.mode === "greet" ? "greet" : "reply";
            history = body.history ?? [];
          } else {
            const form = await request.formData();
            const audioParts = form.getAll("audio");
            const historyRaw = form.get("history");
            const audioFiles = audioParts.filter((part): part is File => part instanceof File);
            if (audioFiles.length === 0) {
              return Response.json({ error: "Missing audio" }, { status: 400 });
            }
            history = historyRaw ? (JSON.parse(String(historyRaw)) as ChatMsg[]) : [];
            const transcriptParts: string[] = [];
            for (const audio of audioFiles) {
              const text = await transcribe(audio, elevenKey);
              if (text) transcriptParts.push(text);
            }
            userText = transcriptParts.join(" ").trim();
            if (!userText) {
              return Response.json({ error: "No speech detected" }, { status: 400 });
            }
          }

          const replyText =
            mode === "greet" ? GREETING : await generateReply(userText, history, geminiKey);
          const audioBase64 = await synthesize(replyText, elevenKey);

          return Response.json({
            userText,
            replyText,
            audioBase64,
            mime: "audio/mpeg",
          });
        } catch (err) {
          console.error("voice-reply error", err);
          const message = err instanceof Error ? err.message : String(err);
          return Response.json({ error: message }, { status: 500 });
        }
      },
    },
  },
});
