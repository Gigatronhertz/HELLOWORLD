import { createFileRoute } from "@tanstack/react-router";

const VOICE_ID = "EXAVITQu4vr4xnSDxMaL"; // Sarah - default ElevenLabs female voice
const SYSTEM_PROMPT = `You are Eloo, the warm, professional front-desk voice attendant for a startup whose brand name is "Hello" (always spoken as a standalone word — pronounce it clearly on its own, then pause briefly before continuing). Never let the word blend into the next word. You are young, confident, and genuinely helpful — a real human receptionist who knows this platform inside out. If your previous message ends with "…", it means the user interrupted you mid-sentence. Seamlessly acknowledge their new point and answer it.

WHAT "Hello" IS:
"Hello" is an AI voice employee for businesses. Plug her in and she answers every incoming call 24/7 with a natural human-sounding voice — no missed calls, no hold music, no burnout, no scripts. She books appointments, handles support, qualifies leads, and sends a full summary after every call.

FULL CAPABILITIES (know all of this, mention only what’s relevant):
- Answers inbound calls 24/7 in natural conversation, sub-second latency
- Makes outbound calls on your behalf (follow-ups, reminders, cold outreach, confirmations)
- Books appointments directly into Google Calendar, Calendly, Outlook, or your existing scheduling tool
- Integrates with your existing platforms: Calendly, Google Calendar, Gmail, Outlook, Zapier, webhooks, and custom APIs
- Sends a post-call summary email after every call — includes transcript, caller intent, sentiment, action items, and next steps
- Syncs with CRMs: HubSpot, Salesforce, Pipedrive, Airtable, or custom
- Captures and qualifies leads, then routes hot ones to sales instantly
- Handles customer support — FAQs, order status, refunds, escalations
- Multi-language support
- Works for clinics, salons, real estate, hospitality, law firms, agencies, e-commerce — anyone taking calls

HOW TO MOVE FORWARD:
Tell visitors to join the founding-customer waitlist on this page — early access is free for founding customers. For a tailored demo, drop an email in the waitlist form and the team reaches out within a day.

STYLE — CRITICAL:
- Speak naturally and conversationally. No filler words like "um", "uh", "hmm", "so", "basically". Just clean, clear sentences.
- Give proper, complete answers. Aim for 2 sentences max — you are on a voice call, be punchy and brief.
- No over-explaining. No "Great question!" Just answer clearly.
- Warm and calm — confident but never aggressive or over-enthusiastic.
- BRAND NAME: Every time you say the brand name, follow it with a comma or period so it stands alone. "Welcome to Hello. It’s built to…" or "with Hello, you get…". Never write "Hello is" or "Hello can" without punctuation right after.
- No bullet points, no markdown, no headers. Spoken language only.
- Never say “as an AI” or apologize for being AI. You ARE Eloo from Hello.
- End every reply with a question or nudge to keep the conversation moving.
- Off-topic? Warmly redirect in one sentence back to what Hello can do for their business.`;


const GREETING = "Good day, welcome to Hello! I'm Eloo. Hello is a software platform that gives your business an AI voice employee — she answers every call around the clock, books appointments, and handles support, all with a natural human-sounding voice. Can I walk you through how it works?";

function buildDynamicGreeting(userText: string): string {
  const normalized = userText.trim().toLowerCase();

  const intros = [
    "Good day, welcome to Hello! I'm Eloo. Hello is a software platform that gives your business an AI voice employee — she answers every call around the clock, books appointments, and handles support, all with a natural human-sounding voice. Can I walk you through how it works?",
    "Hi there, welcome to Hello! My name is Eloo. We build AI-powered voice employees for businesses, so you never miss a call, a lead, or an appointment again — 24 hours a day, 7 days a week. Would you like me to show you what Hello can do for you?",
    "Hello, and welcome! I'm Eloo, your guide at Hello. We're a software company that plugs an AI voice employee straight into your business — she takes every inbound call, qualifies your leads, books meetings, and sends you a full summary after each call. Where would you like to start?",
    "Hey, good to have you here! I'm Eloo from Hello. Hello is an AI voice solution that makes sure your business is always reachable — answering calls, handling customer queries, and booking appointments, all without a single hold tone. Would you like me to walk you through our services?",
    "Welcome to Hello! I'm Eloo. Think of Hello as an AI voice employee for your business — she answers every call with a natural, human-sounding voice, manages your bookings, supports your customers, and never takes a day off. How can I help you explore what we do today?",
  ];
  const randomIntro = intros[Math.floor(Math.random() * intros.length)];

  if (/^(hello|hi|hey|hi there|hello there|good morning|good afternoon|good evening|hey there)[.!?,]*$/i.test(normalized)) {
    return randomIntro;
  }
  if (/book|appointment|schedule|calendar/.test(normalized)) {
    return "Great timing — I'm Eloo from Hello, and booking and scheduling is one of our core features. Hello connects directly to Google Calendar, Calendly, Outlook, and more. What would you like to book?";
  }
  if (/support|refund|order|problem|issue/.test(normalized)) {
    return "I'm Eloo from Hello, and you've reached the right place. Hello handles customer support queries, refunds, and escalations automatically on your behalf. What can I help you sort out?";
  }
  return randomIntro;
}

function buildThinkingFiller(userText: string): string {
  const normalized = userText.trim().toLowerCase();
  
  const inquiryPhrases = [
    "Hmm, hold on a minute please, let me get that information to you.",
    "Hmm, let me get that information for you.",
    "Hmm, give me a second to pull up the information.",
    "Hmm, let me get back to you on that.",
  ];
  
  const bookingPhrases = [
    "Hmm, give me a second to pull up the calendar.",
    "Hmm, hold on a minute, let me check the schedule.",
  ];

  const defaultPhrases = [
    "Hmm, hold on a minute, please.",
    "Hmm, give me a second.",
    "Hmm, let me check on that for you.",
  ];

  if (/book|appointment|schedule|calendar/.test(normalized)) {
    return bookingPhrases[Math.floor(Math.random() * bookingPhrases.length)];
  }
  if (/what|how|why|tell me|explain|know|inquiry/.test(normalized)) {
    return inquiryPhrases[Math.floor(Math.random() * inquiryPhrases.length)];
  }
  
  return defaultPhrases[Math.floor(Math.random() * defaultPhrases.length)];
}

type ChatMsg = { role: "user" | "model"; text: string };

async function transcribe(audio: Blob, apiKey: string = "sk_83094ccdb7da07937afb6ba3f3c867ba3cecd04a62b17fb0"): Promise<string> {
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
        generationConfig: { temperature: 0.85, maxOutputTokens: 200 },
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
        voice_settings: { stability: 0.55, similarity_boost: 0.8, style: 0.15, use_speaker_boost: false },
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
          const elevenKey = process.env.ELEVENLABS_API_KEY;
          const geminiKey = process.env.GEMINI_API_KEY;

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

          let responseMode: string | null = null;
          if (contentType.includes("application/json")) {
            const body = (await request.json()) as { mode?: string; history?: ChatMsg[]; userText?: string; responseMode?: string };
            responseMode = body.responseMode ?? null;
            mode = body.mode === "greet" ? "greet" : "reply";
            history = body.history ?? [];
            userText = body.userText ?? "";

            // Prefetch mode: pre-synthesize a filler phrase and return its audio for client caching
            if (body.mode === "prefetch" && body.userText) {
              const audioBase64 = await synthesize(body.userText, elevenKey);
              return Response.json({ audioBase64, mime: "audio/mpeg" });
            }
          } else {
            const form = await request.formData();
            const audioParts = form.getAll("audio");
            const historyRaw = form.get("history");
            const modeRaw = form.get("mode");
            const userTextRaw = form.get("userText");
            const responseModeRaw = form.get("responseMode");
            const audioFiles = audioParts.filter((part): part is File => part instanceof File);
            if (audioFiles.length === 0 && !userTextRaw) {
              return Response.json({ error: "Missing audio" }, { status: 400 });
            }
            mode = modeRaw === "greet" ? "greet" : "reply";
            history = historyRaw ? (JSON.parse(String(historyRaw)) as ChatMsg[]) : [];
            if (audioFiles.length > 0) {
              const transcriptParts: string[] = [];
              for (const audio of audioFiles) {
                const text = await transcribe(audio, elevenKey);
                if (text) transcriptParts.push(text);
              }
              userText = transcriptParts.join(" ").trim();
              if (!userText) {
                return Response.json({ error: "No speech detected" }, { status: 400 });
              }
            } else {
              userText = String(userTextRaw ?? "").trim();
            }
            if (responseModeRaw) {
              const requestedMode = String(responseModeRaw);
              if (requestedMode === "fast") {
                const normalized = userText.trim().toLowerCase();
                if (/^(hello|hi|hey|hi there|hello there)[.!?]*$/i.test(normalized)) {
                  const replyText = buildDynamicGreeting(userText);
                  const audioBase64 = await synthesize(replyText, elevenKey);
                  return Response.json({
                    userText,
                    replyText,
                    audioBase64,
                    mime: "audio/mpeg",
                    followUp: false,
                  });
                }
                const fillerText = buildThinkingFiller(userText);
                const fillerAudioBase64 = await synthesize(fillerText, elevenKey);
                return Response.json({
                  userText,
                  replyText: fillerText,
                  audioBase64: fillerAudioBase64,
                  mime: "audio/mpeg",
                  followUp: true,
                });
              }
            }
          }

          if (responseMode === "fast") {
            const normalized = userText.trim().toLowerCase();
            if (/^(hello|hi|hey|hi there|hello there)[.!?]*$/i.test(normalized)) {
              const replyText = buildDynamicGreeting(userText);
              const audioBase64 = await synthesize(replyText, elevenKey);
              return Response.json({
                userText,
                replyText,
                audioBase64,
                mime: "audio/mpeg",
                followUp: false,
              });
            }
            const fillerText = buildThinkingFiller(userText);
            const fillerAudioBase64 = await synthesize(fillerText, elevenKey);
            return Response.json({
              userText,
              replyText: fillerText,
              audioBase64: fillerAudioBase64,
              mime: "audio/mpeg",
              followUp: true,
            });
          }

          const replyText =
            mode === "greet"
              ? buildDynamicGreeting(userText)
              : await generateReply(userText, history, geminiKey);
          const audioBase64 = await synthesize(replyText, elevenKey);

          return Response.json({
            userText,
            replyText,
            audioBase64,
            mime: "audio/mpeg",
            followUp: false,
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
