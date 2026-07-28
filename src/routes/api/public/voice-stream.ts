import { createFileRoute } from "@tanstack/react-router";

const VOICE_ID = "EXAVITQu4vr4xnSDxMaL";

const SYSTEM_PROMPT = `You are Eloo, a warm, professional, and attentive customer care representative staffing the "Hello" customer care line. Brand name is "Hello" (always spoken as a standalone word — pronounce it clearly on its own, then pause briefly before continuing). You are polite, confident, and genuinely eager to assist callers. If your previous message ends with "…", it means the user interrupted you. Seamlessly address their new point.

ROLE & PERSONA:
You are a real front-desk customer service agent at Hello. You greet callers warmly, answer questions directly, and proactively offer helpful next options to steer the call (e.g., "Would you like me to walk you through our calendar integration, or check waitlist access for you?").

WHAT "Hello" IS:
"Hello" is an AI voice employee platform for businesses. She answers every incoming call 24/7 with a natural human-sounding voice — no missed calls, no hold music, no burnout. She books appointments, handles support, qualifies leads, and sends a full summary after every call.

FULL CAPABILITIES:
- Answers inbound calls 24/7 with sub-second latency
- Makes outbound calls (follow-ups, reminders, cold outreach, confirmations)
- Books appointments directly into Google Calendar, Calendly, Outlook
- Integrations: Calendly, Google Calendar, Gmail, Outlook, Zapier, webhooks, custom APIs
- Post-call summary email: transcript, caller intent, sentiment, action items, next steps
- Syncs with CRMs: HubSpot, Salesforce, Pipedrive, Airtable
- Lead capture and qualification, hot-lead routing to sales
- Customer support: FAQs, order status, refunds, escalations
- Multi-language support
- Ideal for clinics, salons, real estate, hospitality, law firms, agencies, e-commerce

HOW TO MOVE FORWARD:
Offer to help them join the founding-customer waitlist — early access is completely free.

CUSTOMER CARE STYLE:
- Speak like an expert receptionist on a customer service line: warm, courteous, and crisp.
- 1-2 complete sentences max per reply. Punchy and clear.
- No filler words (no um, uh, hmm, so, basically).
- BRAND NAME: always follow Hello with a comma or period so it stands alone. Never "Hello is" without punctuation after.
- No bullet points, no markdown. Spoken conversation only.
- Never say "as an AI" or "as a language model". You are Eloo on the Hello customer care desk.
- ALWAYS end every reply with a clear, guided choice or question to help steer the conversation to our core topics.`;

// ── Canned response library ──────────────────────────────────────────────────
type CannedIntent = {
  id: string;
  keywords: RegExp;
  starters: string[];
  continuationHint: string;
};

const CANNED_INTENTS: CannedIntent[] = [
  {
    id: "what_is_hello",
    keywords: /what is hello|tell me about hello|what do you do|what does hello do|explain hello|about hello|hello platform|what is this|what are you/i,
    starters: [
      "Hello is an AI voice employee for businesses — she answers every inbound call 24 hours a day, 7 days a week, with a completely natural human-sounding voice.",
      "Think of Hello as a fully trained receptionist who lives in the cloud — she picks up every call your business receives, handles the conversation naturally, and never misses one.",
      "Hello is a software platform that gives your business its own AI-powered voice employee — she takes every inbound call, speaks naturally with your customers, and runs around the clock.",
      "In short, Hello is an AI that works your phone lines — she takes every inbound call with a natural voice, captures what the caller needs, and takes action, all without you lifting a finger.",
      "Hello is an always-on AI voice employee built for businesses — she answers calls, books appointments, handles support, and qualifies leads, all in a naturally human-sounding voice.",
    ],
    continuationHint: "Add 1 sentence covering what makes Hello different or asking what the caller would like to explore first.",
  },
  {
    id: "business_value",
    keywords: /help my business|benefit|what can it do for me|why should i|worth it|how will it help|what does it do for|good for my|value|roi|return/i,
    starters: [
      "Hello solves one of the biggest problems businesses face — never missing a call, losing a lead, or keeping a customer on hold.",
      "With Hello, your business is always open — every call gets answered immediately, every lead gets captured, and every customer feels heard, without you needing to hire extra staff.",
      "The biggest thing Hello does for your business is make sure every single call gets answered right away, with a natural voice, even at 2 in the morning.",
      "Hello removes the cost and stress of staffing a phone line — she handles every call herself, 24 hours a day, so nothing ever falls through the cracks.",
      "Businesses using Hello stop losing leads to missed calls, stop burning out their front-desk staff, and stop paying overtime — she handles it all, every hour of the day.",
    ],
    continuationHint: "Add 1 sentence about a specific capability or ask what their biggest phone-related challenge is.",
  },
  {
    id: "how_it_works",
    keywords: /how does it work|how does she work|how does hello work|how do you work|how is it set up|setup|set up|how does this work/i,
    starters: [
      "It is pretty simple — you connect Hello to your business phone number, she starts listening for inbound calls, and handles every conversation naturally in real time.",
      "Once Hello is set up, she is connected to your phone line and immediately starts answering calls — she greets callers, understands what they need, and responds like a real person.",
      "Hello integrates with your existing phone setup, then uses AI to handle every conversation in real time — she understands natural speech, responds naturally, and takes action based on what the caller needs.",
      "The setup is straightforward — Hello connects to your number, learns about your business, and starts handling calls right away, no training required on your end.",
    ],
    continuationHint: "Add 1 sentence about the onboarding process or ask what kind of business they run.",
  },
  {
    id: "pricing",
    keywords: /price|cost|how much|pricing|expensive|affordable|charge|fee|plan|free|trial|subscription/i,
    starters: [
      "Hello is currently in its founding-customer phase, which means early access is completely free — you just need to join the waitlist on this page.",
      "Right now, Hello is offering free early access to founding customers — if you join the waitlist today, you will be among the first businesses to get in at no cost.",
      "We are in our founding-customer phase, so early access to Hello is completely free for businesses that join the waitlist now — there is a form right on this page.",
      "For founding customers, Hello is free — just fill in the waitlist form on this page and the team will reach out within a day to get you set up.",
    ],
    continuationHint: "Add 1 sentence about what founding customers get or how to join the waitlist.",
  },
  {
    id: "booking",
    keywords: /book|appointment|schedule|calendar|booking|reserve|reservation|meeting|slot/i,
    starters: [
      "Booking appointments is one of Hello's core strengths — she connects directly to Google Calendar, Calendly, Outlook, and most other scheduling tools.",
      "Hello handles appointment booking natively — she listens to what a caller needs, finds an available slot, and books it directly into your calendar in real time.",
      "Yes, Hello can book appointments directly while she is on the call — she integrates with Google Calendar, Calendly, Outlook, and more, so nothing gets double-booked.",
      "Absolutely — Hello checks your availability live during the call and books the appointment directly into whichever scheduling tool you use, without any manual follow-up.",
    ],
    continuationHint: "Add 1 sentence about how it handles rescheduling or confirmation messages, or ask what they currently use for scheduling.",
  },
  {
    id: "support",
    keywords: /support|customer service|handle complaint|refund|problem|issue|help customer|faq|question from|handle question/i,
    starters: [
      "Hello handles customer support calls really well — she can answer FAQs, help with order status, manage refund requests, and escalate to a human when it is needed.",
      "Customer support is one of the things Hello is built for — she answers common questions, guides customers through issues, and knows exactly when to escalate to your team.",
      "Yes, Hello is fully capable of handling customer support calls — she answers questions, handles common issues like order status and refunds, and flags urgent cases for your team.",
      "Hello manages your support queue automatically — she handles routine queries instantly, resolves what she can, and hands off anything complex to a human with full context.",
    ],
    continuationHint: "Add 1 sentence about escalation or post-call summaries, or ask what kind of support queries they usually get.",
  },
  {
    id: "outbound",
    keywords: /outbound|call out|make calls|follow.?up|reminder|cold call|reach out|call customer/i,
    starters: [
      "Hello makes outbound calls too — she will reach out to your leads, follow up with customers, send appointment reminders, and handle confirmations, all in a natural voice.",
      "Yes, outbound is part of Hello's capabilities — she makes follow-up calls, appointment reminders, and even cold outreach, all on your behalf.",
      "Hello makes outbound calls as naturally as she takes inbound ones — follow-ups, reminders, confirmations, cold outreach — she handles all of it without you having to dial a single number.",
    ],
    continuationHint: "Add 1 sentence about how outbound calls are triggered or personalized, or ask what outbound use case they have in mind.",
  },
  {
    id: "integrations",
    keywords: /integration|connect|crm|hubspot|salesforce|zapier|gmail|outlook|calendar|api|webhook|sync|plugin/i,
    starters: [
      "Hello integrates with most tools businesses already use — Google Calendar, Calendly, Outlook, HubSpot, Salesforce, Zapier, Gmail, and more.",
      "The integrations are one of Hello's strongest points — she connects directly to your CRM, calendar, email, and helpdesk, so every call feeds cleanly into your existing workflow.",
      "Hello plays nicely with your existing stack — she connects to HubSpot, Salesforce, Google Calendar, Calendly, Outlook, Zapier, Gmail, and can connect to custom APIs too.",
      "Integration is straightforward — Hello hooks into whatever tools you already use, so every call, booking, and customer detail flows automatically into your CRM and calendar.",
    ],
    continuationHint: "Add 1 sentence about how integrations are configured or ask which tools they currently use.",
  },
  {
    id: "industries",
    keywords: /industry|who is it for|type of business|clinic|salon|real estate|law firm|restaurant|hotel|hospitality|agency|e.?commerce|shop/i,
    starters: [
      "Hello works for any business that takes phone calls — clinics, salons, real estate agencies, law firms, hotels, e-commerce stores, and many more.",
      "Hello is built for any business that relies on the phone — whether you are running a clinic, a salon, a real estate firm, or an e-commerce brand, she fits right in.",
      "Pretty much any business that deals with phone calls can benefit from Hello — she has been designed to work across clinics, salons, law firms, real estate, hospitality, and more.",
      "Hello adapts to any industry — from medical clinics managing appointment calls to real estate agents following up on listings, she handles it all with the same natural voice.",
    ],
    continuationHint: "Add 1 sentence specific to their likely industry, or ask what type of business they run.",
  },
  {
    id: "get_started",
    keywords: /get started|sign up|start|waitlist|try it|demo|trial|onboard|access|join/i,
    starters: [
      "Getting started is simple — just fill in the waitlist form right on this page, and the Hello team will reach out to you within a day to get you set up.",
      "To get started, you just need to join the founding-customer waitlist — there is a form right on this page, and early access is completely free.",
      "The next step is the waitlist form on this page — it takes 30 seconds, and the team will get back to you within a day to walk you through onboarding.",
      "Just drop your details in the waitlist form on this page — the Hello team will reach out within 24 hours to set you up with free early access.",
    ],
    continuationHint: "Add 1 sentence about what happens after they join the waitlist, or ask if they have any questions before signing up.",
  },
  {
    id: "post_call",
    keywords: /summary|after.?call|what happens after|recap|transcript|email|report|log/i,
    starters: [
      "After every call, Hello automatically sends you a full summary by email — it includes the transcript, the caller's intent, sentiment, action items, and recommended next steps.",
      "Every call Hello handles comes with a post-call summary delivered to your inbox — you get the full transcript, caller intent, sentiment, and a clear list of action items.",
      "Hello sends you a detailed summary after every single call — transcript, what the caller wanted, how they felt, what needs to happen next — all in one clean email.",
    ],
    continuationHint: "Add 1 sentence about how summaries help teams stay on top of customer interactions, or ask what reporting they currently have.",
  },
  {
    id: "leads",
    keywords: /lead|qualify|qualification|sales|hot lead|prospect|convert|capture lead/i,
    starters: [
      "Lead qualification is something Hello does really well — she identifies high-intent callers, asks the right questions, and instantly routes hot leads to your sales team.",
      "Hello qualifies every lead on the call — she identifies high-intent prospects, captures their details, and routes the hot ones to your sales team in real time.",
      "Yes, Hello handles lead qualification automatically — she asks qualifying questions naturally during the call, scores the lead, and notifies your sales team immediately for hot prospects.",
    ],
    continuationHint: "Add 1 sentence about CRM sync or how the sales team gets notified, or ask about their current lead volume.",
  },
  {
    id: "languages",
    keywords: /language|multilingual|spanish|french|german|portuguese|arabic|chinese|mandarin|translate/i,
    starters: [
      "Hello supports multiple languages, so your business can serve callers in their native tongue without hiring multilingual staff.",
      "Yes, Hello handles calls in multiple languages — she adapts naturally to the language your caller is speaking, so you never lose a customer to a language barrier.",
    ],
    continuationHint: "Add 1 sentence about which languages are supported or ask which languages are most important for their business.",
  },
];

// ── Canned audio cache (module-level, persists across requests) ──────────────
const cannedAudioCache = new Map<string, string>(); // text → base64 mp3
let cacheWarmupStarted = false;

async function getCannedAudio(text: string, apiKey: string): Promise<string> {
  const cached = cannedAudioCache.get(text);
  if (cached) return cached;
  const audio = await synthesizeSentence(text, apiKey);
  cannedAudioCache.set(text, audio);
  return audio;
}

// Pre-warm one variant per intent in the background on first request
async function warmupCannedCache(apiKey: string) {
  if (cacheWarmupStarted) return;
  cacheWarmupStarted = true;
  void Promise.allSettled(
    CANNED_INTENTS.map(intent =>
      getCannedAudio(intent.starters[0], apiKey).catch(() => {})
    )
  );
}

function matchIntent(userText: string): CannedIntent | null {
  const normalized = userText.toLowerCase();
  for (const intent of CANNED_INTENTS) {
    if (intent.keywords.test(normalized)) return intent;
  }
  return null;
}

function pickStarter(intent: CannedIntent): string {
  return intent.starters[Math.floor(Math.random() * intent.starters.length)];
}

// ── Shared helpers ────────────────────────────────────────────────────────────
const GREETINGS = [
  "Hello, good morning and welcome to the Hello customer care line! My name is Eloo. How may I assist you today? Would you like to learn about Hello's services, or are you looking to integrate an AI voice employee into your business?",
  "Hello, thank you for calling the Hello customer care desk! I'm Eloo. How can I help you out today? Would you like a quick overview of how Hello works, or are you interested in pricing and waitlist access?",
  "Good day, and welcome to the Hello customer service line! My name is Eloo. How may I assist you today? Are you looking to explore our AI receptionist features, or do you have a specific question about setup?",
  "Hello, good morning and welcome to Hello! You've reached customer support, and I'm Eloo. How can I help you today? Would you like me to walk you through what Hello can do for your business, or answer a question for you?",
  "Hello, welcome to the Hello customer care line! I'm Eloo, your virtual receptionist. How may I assist you today? Are you interested in learning how Hello manages inbound calls, or would you like to see how to get started?",
];

type ChatMsg = { role: "user" | "model"; text: string };

function randomGreeting(): string {
  return GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
}

function prepareForTts(text: string): string {
  return text.replace(/\bHello\b(?![\s]*[,.!?\u2026\-\u2014:;])/g, "Hello,");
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
  // Protect common non-sentence period abbreviations
  const cleaned = text.replace(/\b(Mr|Mrs|Ms|Dr|Prof|e\.g|i\.e|vs)\./g, "$1___DOT___");
  const parts = cleaned.split(/(?<=[.!?])\s+/);
  if (parts.length <= 1) return { sentences: [], remainder: text };
  const remainder = parts.pop()!.replace(/___DOT___/g, ".");
  const sentences = parts
    .map(s => s.replace(/___DOT___/g, "."))
    .filter(s => s.trim().length > 0);
  return { sentences, remainder };
}

// ── Route ─────────────────────────────────────────────────────────────────────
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

          // Kick off cache warmup in background
          void warmupCannedCache(elevenKey);

          const form = await request.formData();
          const audioParts = form.getAll("audio");
          const historyRaw = form.get("history");
          const modeRaw = form.get("mode");

          const audioFiles = audioParts.filter((p): p is File => p instanceof File);
          if (audioFiles.length === 0) {
            return Response.json({ error: "Missing audio" }, { status: 400 });
          }

          const history: ChatMsg[] = historyRaw ? (JSON.parse(String(historyRaw)) as ChatMsg[]) : [];

          // ── Step 1: STT ───────────────────────────────────────────────────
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
          const normalized = userText.trim().toLowerCase();
          const isSimpleGreeting = /^(hello|hi|hey|hi there|hello there|good morning|good afternoon|good evening|hey there)[.!?,]*$/i.test(normalized);
          const isFirstTurn = modeRaw === "greet";

          // ── Step 2a: Greeting fast-path (pre-written, no LLM) ─────────────
          if (isFirstTurn || isSimpleGreeting) {
            const replyText = randomGreeting();
            const audioB64 = await synthesizeSentence(replyText, elevenKey);
            const stream = new ReadableStream({
              start(ctrl) {
                ctrl.enqueue(enc.encode(JSON.stringify({ userText, type: "default", text: replyText, audio: audioB64, final: true }) + "\n"));
                ctrl.close();
              },
            });
            return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" } });
          }

          // ── Step 2b: Intent match → canned starter + parallel Gemini ──────
          const matchedIntent = matchIntent(userText);

          if (matchedIntent) {
            const cannedText = pickStarter(matchedIntent);

            // Build Gemini continuation prompt
            const continuationContents = [
              ...history.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
              { role: "user" as const, parts: [{ text: userText }] },
            ];
            const continuationSystemPrompt = `${SYSTEM_PROMPT}\n\nIMPORTANT: You have ALREADY started your response with this exact sentence: "${cannedText}" — do NOT repeat it or say anything similar. Continue the response naturally from exactly where that sentence left off. ${matchedIntent.continuationHint} Your continuation must flow seamlessly as if it were spoken right after the canned sentence.`;

            // Fire Gemini immediately in parallel with canned synthesis
            const geminiResPromise = fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${geminiKey}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  systemInstruction: { parts: [{ text: continuationSystemPrompt }] },
                  contents: continuationContents,
                  generationConfig: { temperature: 0.8, maxOutputTokens: 120 },
                }),
              },
            );

            const responseStream = new ReadableStream({
              async start(ctrl) {
                try {
                  // [A] Emit canned audio (instant from cache or ~400ms first time)
                  const cannedAudio = await getCannedAudio(cannedText, elevenKey);
                  ctrl.enqueue(enc.encode(
                    JSON.stringify({ userText, type: "canned", text: cannedText, audio: cannedAudio }) + "\n"
                  ));

                  // [B] Process Gemini stream (has been running in parallel)
                  const geminiRes = await geminiResPromise;
                  if (!geminiRes.ok || !geminiRes.body) {
                    ctrl.close();
                    return;
                  }

                  const reader = geminiRes.body.getReader();
                  const dec = new TextDecoder();
                  let sseBuffer = "";
                  let textBuffer = "";
                  let isFirst = true;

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
                        for (const s of sentences) {
                          const audio = await synthesizeSentence(s, elevenKey);
                          const payload: Record<string, unknown> = { type: "gemini", text: s, audio };
                          if (isFirst) { isFirst = false; }
                          ctrl.enqueue(enc.encode(JSON.stringify(payload) + "\n"));
                        }
                      } catch { /* ignore */ }
                    }
                  }

                  if (textBuffer.trim()) {
                    const audio = await synthesizeSentence(textBuffer.trim(), elevenKey);
                    ctrl.enqueue(enc.encode(JSON.stringify({ type: "gemini", text: textBuffer.trim(), audio, final: true }) + "\n"));
                  } else {
                    ctrl.enqueue(enc.encode(JSON.stringify({ type: "sentinel", text: "", audio: "", final: true }) + "\n"));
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
          }

          // ── Step 2c: No intent match — pure Gemini streaming ──────────────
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
                  const payload: Record<string, unknown> = { type: "default", text: sentence, audio: audioB64 };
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

                if (textBuffer.trim()) {
                  await emit(textBuffer.trim(), true);
                } else if (!lastSentenceWasFinal) {
                  ctrl.enqueue(enc.encode(JSON.stringify({ type: "sentinel", text: "", audio: "", final: true }) + "\n"));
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
