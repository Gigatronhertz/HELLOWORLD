import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Calendar,
  Users,
  Bell,
  LayoutDashboard,
  Clock,
  Sparkles,
  MessageSquare,
  Zap,
  ShieldCheck,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import click1Src from "@/assets/matthewvakaliuk73627-mouse-click-290204.mp3";
import click2Src from "@/assets/universfield-computer-mouse-click-352734.mp3";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HELLO — The AI Voice Employee That Never Misses a Call" },
      {
        name: "description",
        content:
          "HELLO answers, calls, books, qualifies and follows up 24/7. The AI voice employee for businesses that live on conversations.",
      },
      { property: "og:title", content: "HELLO — The AI Voice Employee" },
      {
        property: "og:description",
        content:
          "Answer every call. Book every appointment. Follow up every time. Meet the AI voice employee for modern businesses.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

/* ------------------------------ NAV ------------------------------ */

function Nav() {
  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-black/70 backdrop-blur-xl border-b border-white/10">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10 h-16 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-2.5 font-display font-bold tracking-tight text-white">
          <span className="relative inline-flex h-2.5 w-2.5">
            <span className="absolute inset-0 rounded-full bg-white animate-pulse-dot" />
          </span>
          <span className="text-[16px]">HELLO</span>
          <span className="hidden sm:inline text-white/50 font-normal text-[12px] font-mono uppercase tracking-widest ml-2">
            / voice employee
          </span>
        </a>
        <nav className="hidden lg:flex items-center gap-10 text-[13px] text-white/70">
          <a href="#capabilities" className="hover:text-white transition">Capabilities</a>
          <a href="#numbers" className="hover:text-white transition">Numbers</a>
          <a href="#dashboard" className="hover:text-white transition">Dashboard</a>
          <a href="#faq" className="hover:text-white transition">FAQ</a>
        </nav>
        <div className="flex items-center gap-2">
          <a href="#cta" className="hidden sm:inline text-[13px] text-white/70 hover:text-white transition px-3 py-2">
            Join waitlist
          </a>
          <a
            href="#cta"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold bg-white text-black px-4 py-2 rounded-full hover:bg-white/90 transition"
          >
            Book a demo
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------ HERO ------------------------------ */

import { Loader2, PhoneOff } from "lucide-react";

function Waveform({ count = 22, active = true }: { count?: number; active?: boolean }) {
  const bars = Array.from({ length: count }, (_, i) => 0.3 + Math.abs(Math.sin(i * 1.7)) * 0.7);
  return (
    <div className="flex items-end justify-center gap-[3px] h-14">
      {bars.map((h, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full bg-white origin-bottom ${active ? "animate-waveform" : ""}`}
          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.06}s` }}
        />
      ))}
    </div>
  );
}

type Turn = { who: "HELLO" | "CALLER"; text: string };
type Status = "idle" | "listening" | "speaking-user" | "thinking" | "speaking" | "error";

function fmt(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

const SPEECH_START_THRESHOLD = 0.04; // lowered to catch normal speaking volumes
const SPEECH_CONTINUE_THRESHOLD = 0.02; // softer follow-up words still keep the turn alive
const SEGMENT_SILENCE_MS = 600; // close a small recording segment after a short pause
const TRANSCRIPTION_IDLE_DELAY_MS = 600; // send to STT after 600ms of silence — fast without cutting off speech
const MIN_SPEECH_MS = 600; // sustained speech needed to count as utterance
const BARGE_IN_THRESHOLD = 0.038; // just below SPEECH_START_THRESHOLD so any detected speech can interrupt
const BARGE_IN_SUSTAIN_MS = 320; // 320ms of sustained voice triggers interrupt — deliberate but responsive

function LiveVoiceCall() {
  const [status, setStatus] = useState<Status>("idle");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [level, setLevel] = useState(0);

  const listRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechStartRef = useRef<number | null>(null);
  const lastSpeechRef = useRef<number>(0);
  const activeRef = useRef(false); // call active
  const turnsRef = useRef<Turn[]>([]);
  const statusRef = useRef<Status>("idle");
  const endingRef = useRef(false);
  const bargeStartRef = useRef<number | null>(null);
  const currentReplyRef = useRef<{ text: string } | null>(null);
  const pendingAudioBlobsRef = useRef<Blob[]>([]);
  const transcriptionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingRef = useRef(false);
  const idleEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingNoiseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingNoiseActiveRef = useRef(false);
  const typingBuffersRef = useRef<AudioBuffer[]>([]);
  // Pre-cached filler audio: phrase → base64
  const fillerCacheRef = useRef<Map<string, string>>(new Map());
  // Streaming playback state
  const streamingSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const streamAbortRef = useRef<AbortController | null>(null);
  const sentenceScheduleRef = useRef<Array<{
    text: string;
    startAt: number;
    endAt: number;
    source: AudioBufferSourceNode;
    isCanned: boolean;
  }>>([]); 
  // Speculative request: fired immediately when a blob lands, before the idle timer fires
  const speculativeAbortRef = useRef<AbortController | null>(null);
  const speculativeResponseRef = useRef<Promise<Response | null> | null>(null);
  const speculativeBlobKeyRef = useRef<string>(""); // fingerprint of blobs used for speculation

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Elapsed timer for the whole call
  useEffect(() => {
    if (status !== "idle" && startedAtRef.current == null) {
      startedAtRef.current = Date.now();
      timerRef.current = setInterval(() => {
        if (startedAtRef.current)
          setElapsed((Date.now() - startedAtRef.current) / 1000);
      }, 250);
    }
    if (status === "idle" && timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, [status]);

  // Auto-scroll transcript
  useEffect(() => {
    const c = listRef.current;
    if (c) c.scrollTo({ top: c.scrollHeight, behavior: "smooth" });
  }, [turns, status]);

  useEffect(() => () => teardown(), []);

  const teardown = () => {
    activeRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (recorderRef.current && recorderRef.current.state === "recording") {
      try { recorderRef.current.stop(); } catch { /* ignore */ }
    }
    recorderRef.current = null;
    chunksRef.current = [];
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioRef.current?.pause();
    audioRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      void audioCtxRef.current.close();
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    if (transcriptionTimerRef.current) clearTimeout(transcriptionTimerRef.current);
    if (idleEndTimerRef.current) clearTimeout(idleEndTimerRef.current);
    if (typingNoiseTimerRef.current) clearTimeout(typingNoiseTimerRef.current);
    timerRef.current = null;
    transcriptionTimerRef.current = null;
    idleEndTimerRef.current = null;
    typingNoiseTimerRef.current = null;
    typingNoiseActiveRef.current = false;
    startedAtRef.current = null;
    speechStartRef.current = null;
    lastSpeechRef.current = 0;
    pendingAudioBlobsRef.current = [];
  };

  const endCall = () => {
    endingRef.current = true;
    teardown();
    setStatus("idle");
    setTurns([]);
    setElapsed(0);
    setLevel(0);
    setErrorMsg(null);
    endingRef.current = false;
  };

  const startCall = async () => {
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      if (typingBuffersRef.current.length === 0) {
        try {
          const b1 = await fetch(click1Src).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b));
          const b2 = await fetch(click2Src).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b));
          typingBuffersRef.current = [b1, b2];
        } catch (e) {
          console.error("Failed to load typing sounds", e);
        }
      }

      // Pre-warm: synthesize all filler phrases in the background so they play instantly
      void (async () => {
        const allFillers = [
          "Hmm, hold on a minute please, let me get that information to you.",
          "Hmm, let me get that information for you.",
          "Hmm, give me a second to pull up the information.",
          "Hmm, let me get back to you on that.",
          "Hmm, give me a second to pull up the calendar.",
          "Hmm, hold on a minute, let me check the schedule.",
          "Hmm, hold on a minute, please.",
          "Hmm, give me a second.",
          "Hmm, let me check on that for you.",
        ];
        for (const phrase of allFillers) {
          if (fillerCacheRef.current.has(phrase)) continue;
          try {
            const res = await fetch("/api/public/voice-reply", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ mode: "prefetch", userText: phrase }),
            });
            const data = (await res.json()) as { audioBase64?: string };
            if (data.audioBase64) fillerCacheRef.current.set(phrase, data.audioBase64);
          } catch { /* silent fail */ }
        }
      })();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      analyserRef.current = analyser;

      activeRef.current = true;
      setStatus("thinking");
      vadLoop();
      await playRingTone();
      if (!activeRef.current) return;
      await playGreeting();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Microphone access denied. Please allow mic access and try again."
          : "Could not access microphone.",
      );
      setStatus("error");
    }
  };

  // Classic phone ring: 440+480Hz dual tone, 1.5s on, 0.4s gap, 1.5s on.
  const playRingTone = async () => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") await ctx.resume();
    } catch { /* ignore */ }
    const ringOnce = (startAt: number, duration: number) => {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.05);
      gain.gain.setValueAtTime(0.18, startAt + duration - 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      gain.connect(ctx.destination);
      for (const freq of [440, 480]) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        osc.connect(gain);
        osc.start(startAt);
        osc.stop(startAt + duration);
      }
    };
    const now = ctx.currentTime + 0.05;
    const ringLen = 1.2;
    const gap = 0.35;
    ringOnce(now, ringLen);
    ringOnce(now + ringLen + gap, ringLen);
    const totalMs = (ringLen * 2 + gap + 0.1) * 1000;
    await new Promise<void>((resolve) => setTimeout(resolve, totalMs));
  };

  const playTypingBurst = async () => {
    const ctx = audioCtxRef.current;
    if (!ctx || !typingNoiseActiveRef.current) return;
    const ready = await ensureAudioContextReady();
    if (!ready) return;

    if (typingBuffersRef.current.length > 0) {
      const buffer = typingBuffersRef.current[Math.floor(Math.random() * typingBuffersRef.current.length)];
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = 0.4 + Math.random() * 0.3; // Slight volume variation
      source.playbackRate.value = 0.9 + Math.random() * 0.2; // Slight pitch variation
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
    }
  };

  const startTypingNoise = async () => {
    // 50% chance to not play typing noise for this turn
    if (Math.random() > 0.5) return;
    
    if (typingNoiseActiveRef.current || !audioCtxRef.current) return;
    typingNoiseActiveRef.current = true;
    await ensureAudioContextReady();

    const scheduleNext = () => {
      if (!typingNoiseActiveRef.current) return;
      const delay = 80 + Math.random() * 220;
      typingNoiseTimerRef.current = window.setTimeout(() => {
        if (!typingNoiseActiveRef.current) return;
        void playTypingBurst();
        scheduleNext();
      }, delay);
    };

    scheduleNext();
  };

  const stopTypingNoise = () => {
    typingNoiseActiveRef.current = false;
    if (typingNoiseTimerRef.current) {
      clearTimeout(typingNoiseTimerRef.current);
      typingNoiseTimerRef.current = null;
    }
  };

  const ensureAudioContextReady = async () => {
    const ctx = audioCtxRef.current;
    if (!ctx) return false;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    return true;
  };

  const playAudioFromBase64 = async (base64: string, onEnded: () => void) => {
    const audio = new Audio();
    audio.preload = "auto";
    audio.src = `data:audio/mpeg;base64,${base64}`;
    audioRef.current = audio;
    audio.onended = onEnded;
    audio.onerror = onEnded;

    try {
      await new Promise<void>((resolve, reject) => {
        const finish = () => resolve();
        const fail = () => reject(new Error("Audio playback failed"));
        audio.addEventListener("canplaythrough", finish, { once: true });
        audio.addEventListener("loadedmetadata", finish, { once: true });
        audio.addEventListener("error", fail, { once: true });
        audio.load();
      });
      await audio.play();
    } catch {
      onEnded();
    }

    return audio;
  };

  const playGreeting = async () => {
    try {
      setStatus("thinking");
      const form = new FormData();
      form.append("mode", "greet");

      const abortCtrl = new AbortController();
      streamAbortRef.current = abortCtrl;

      const res = await fetch("/api/public/voice-stream", {
        method: "POST",
        body: form,
        signal: abortCtrl.signal,
      });

      if (!activeRef.current) return;
      if (!res.ok || !res.body) {
        setStatus("listening");
        afterHelloSpoke();
        return;
      }

      const ctx = audioCtxRef.current!;
      await ctx.resume();

      const reader = res.body.getReader();
      const textDecoder = new TextDecoder();
      let lineBuffer = "";
      let fullReplyText = "";
      let scheduleAt = ctx.currentTime + 0.15;

      streamingSourcesRef.current = [];
      sentenceScheduleRef.current = [];
      setStatus("speaking");

      const processChunk = async (line: string) => {
        if (!line.trim() || !activeRef.current) return;
        let chunk: { text: string; audio: string; final?: boolean };
        try { chunk = JSON.parse(line); } catch { return; }

        if (!chunk.audio) return;

        fullReplyText += (fullReplyText ? " " : "") + chunk.text;

        const binaryStr = atob(chunk.audio);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
        let audioBuffer: AudioBuffer;
        try {
          audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
        } catch { return; }

        if (!activeRef.current) return;

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        const startAt = Math.max(scheduleAt, ctx.currentTime + 0.05);
        const endAt = startAt + audioBuffer.duration;
        source.start(startAt);
        sentenceScheduleRef.current.push({ text: chunk.text, startAt, endAt, source, isCanned: true });
        scheduleAt = endAt;
        streamingSourcesRef.current.push(source);
        currentReplyRef.current = { text: fullReplyText };
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!activeRef.current) break;
        lineBuffer += textDecoder.decode(value, { stream: true });
        const lines = lineBuffer.split("\n");
        lineBuffer = lines.pop() ?? "";
        for (const line of lines) await processChunk(line);
      }
      if (lineBuffer.trim()) await processChunk(lineBuffer);

      if (!activeRef.current) return;

      if (fullReplyText) {
        setTurns(prev => [...prev, { who: "HELLO" as const, text: fullReplyText }]);
        currentReplyRef.current = { text: fullReplyText };
      }

      const remainingMs = Math.max(0, (scheduleAt - ctx.currentTime) * 1000);
      setTimeout(() => {
        if (!activeRef.current) return;
        currentReplyRef.current = null;
        streamingSourcesRef.current = [];
        sentenceScheduleRef.current = [];
        afterHelloSpoke();
      }, remainingMs + 150);
    } catch {
      if (!activeRef.current) return;
      setStatus("listening");
      afterHelloSpoke();
    }
  };


  // Start a fresh MediaRecorder for a single user utterance. Called the moment VAD sees speech,
  // even while HELLO is still speaking, so user words are never lost.
  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream || recordingRef.current) return;
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
    const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    chunksRef.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      recordingRef.current = false;
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      chunksRef.current = [];
      if (!activeRef.current) return;
      if (blob.size < 1200) {
        // Discard — too short/quiet
        if (statusRef.current !== "speaking" && statusRef.current !== "thinking") {
          setStatus("listening");
        }
        return;
      }
      queueAudioForTranscription(blob);
    };
    recorderRef.current = rec;
    recordingRef.current = true;
    rec.start();
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state === "recording") {
      try { rec.stop(); } catch { /* ignore */ }
    }
  };

  const cancelTranscriptionTimer = () => {
    if (transcriptionTimerRef.current) {
      clearTimeout(transcriptionTimerRef.current);
      transcriptionTimerRef.current = null;
    }
  };

  // Fingerprint a set of blobs so we can check if the speculative request is still valid
  const blobKey = (blobs: Blob[]) => blobs.map(b => `${b.size}`).join("-");

  const queueAudioForTranscription = (blob: Blob) => {
    const newBlobs = [...pendingAudioBlobsRef.current, blob];
    pendingAudioBlobsRef.current = newBlobs;
    if (statusRef.current === "speaking" || statusRef.current === "thinking") return;
    setStatus("listening");
    scheduleTranscriptionAfterPause();

    // ── Speculative request: start the server pipeline immediately ──
    // By the time the idle timer fires (600ms later), we may already have a
    // response stream ready to play — saving ~1s from the critical path.
    speculativeAbortRef.current?.abort();
    const abortCtrl = new AbortController();
    speculativeAbortRef.current = abortCtrl;
    speculativeBlobKeyRef.current = blobKey(newBlobs);

    const speculativeHistory = turnsRef.current
      .map(t => ({ role: t.who === "CALLER" ? "user" : "model", text: t.text }))
      .slice(-6);
    const speculativeForm = new FormData();
    newBlobs.forEach((b, i) => speculativeForm.append("audio", b, `input-${i + 1}.webm`));
    speculativeForm.append("history", JSON.stringify(speculativeHistory));
    speculativeForm.append("mode", turnsRef.current.length === 0 ? "greet" : "reply");

    speculativeResponseRef.current = fetch("/api/public/voice-stream", {
      method: "POST",
      body: speculativeForm,
      signal: abortCtrl.signal,
    }).then(res => (res.ok && res.body ? res : null)).catch(() => null);
  };

  const scheduleTranscriptionAfterPause = () => {
    cancelTranscriptionTimer();
    transcriptionTimerRef.current = setTimeout(() => {
      transcriptionTimerRef.current = null;
      if (!activeRef.current) return;
      if (recordingRef.current || speechStartRef.current != null) {
        scheduleTranscriptionAfterPause();
        return;
      }
      if (statusRef.current === "speaking" || statusRef.current === "thinking") return;
      const blobs = pendingAudioBlobsRef.current;
      pendingAudioBlobsRef.current = [];
      if (blobs.length === 0) {
        setStatus("listening");
        return;
      }
      void uploadBlobs(blobs);
    }, TRANSCRIPTION_IDLE_DELAY_MS);
  };

  // Called when HELLO finishes speaking OR when a request completes — process any queued user audio.
  const cancelIdleEndTimer = () => {
    if (idleEndTimerRef.current) {
      clearTimeout(idleEndTimerRef.current);
      idleEndTimerRef.current = null;
    }
  };

  const scheduleIdleEnd = () => {
    cancelIdleEndTimer();
    idleEndTimerRef.current = setTimeout(() => {
      idleEndTimerRef.current = null;
      if (!activeRef.current) return;
      if (statusRef.current !== "listening") return;
      if (recordingRef.current || speechStartRef.current != null) return;
      if (pendingAudioBlobsRef.current.length > 0) return;
      endCall();
    }, 3000);
  };

  const afterHelloSpoke = () => {
    if (!activeRef.current) return;
    if (pendingAudioBlobsRef.current.length > 0) {
      setStatus("listening");
      scheduleTranscriptionAfterPause();
    } else {
      setStatus("listening");
      scheduleIdleEnd();
    }
  };

  // User has spoken loud + long enough to interrupt HELLO mid-sentence.
  // Truncate her transcript to what she actually said; recording continues.
  const interruptHello = () => {
    stopTypingNoise();

    // Cancel any in-flight speculative request too
    speculativeAbortRef.current?.abort();
    speculativeAbortRef.current = null;
    speculativeResponseRef.current = null;
    speculativeBlobKeyRef.current = "";

    // Stop all Web Audio streaming sources
    const ctx = audioCtxRef.current;
    const now = ctx ? ctx.currentTime : 0;
    // Figure out which sentences were actually spoken by the time of interrupt
    const spokenSentences = sentenceScheduleRef.current
      .filter(s => s.startAt <= now)
      .map(s => s.text);
    const spokenText = spokenSentences.join(" ").trim();

    streamingSourcesRef.current.forEach(s => { try { s.stop(0); } catch { /* ignore */ } });
    streamingSourcesRef.current = [];
    sentenceScheduleRef.current = [];

    streamAbortRef.current?.abort();
    streamAbortRef.current = null;

    // Also pause any legacy HTML audio
    try { audioRef.current?.pause(); } catch { /* ignore */ }
    audioRef.current = null;

    // Truncate transcript to what was actually spoken
    const reply = currentReplyRef.current;
    if (reply) {
      const displayText = spokenText || (() => {
        // Fallback: estimate from HTML audio progress if no sentence schedule
        const audio = audioRef.current as HTMLAudioElement | null;
        const ratio = audio && audio.duration > 0 ? Math.min(1, audio.currentTime / audio.duration) : 0;
        return reply.text.slice(0, Math.floor(reply.text.length * ratio)).trimEnd();
      })();
      setTurns(prev => {
        const next = [...prev];
        for (let i = next.length - 1; i >= 0; i--) {
          if (next[i].who === "HELLO") {
            next[i] = { who: "HELLO", text: displayText ? `${displayText}\u2026` : "\u2026" };
            break;
          }
        }
        return next;
      });
    }
    currentReplyRef.current = null;
    setStatus("speaking-user");
  };

  const vadLoop = () => {
    const analyser = analyserRef.current;
    if (!analyser || !activeRef.current) return;
    const buf = new Float32Array(analyser.fftSize);
    const tick = () => {
      if (!activeRef.current || !analyserRef.current) return;
      analyserRef.current.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      setLevel(rms);

      const now = performance.now();
      const s = statusRef.current;

      const isAlreadySpeaking = speechStartRef.current != null || recordingRef.current || s === "speaking-user";
      const speechThreshold = isAlreadySpeaking ? SPEECH_CONTINUE_THRESHOLD : SPEECH_START_THRESHOLD;
      const isSpeech = rms > speechThreshold;

      if (isSpeech) {
        cancelTranscriptionTimer();
        cancelIdleEndTimer();
        if (speechStartRef.current == null) {
          speechStartRef.current = now;
          // Kick off recording the instant we detect clear speech — even while HELLO is talking,
          // then keep the turn alive with a lower continuation threshold so slower/softer words are not cut off.
          startRecording();
        }
        lastSpeechRef.current = now;

        if (s === "listening") setStatus("speaking-user");

        // Barge-in: cut HELLO off as soon as the user starts speaking clearly.
        if ((s === "speaking" || s === "thinking") && rms > BARGE_IN_THRESHOLD) {
          if (bargeStartRef.current == null) bargeStartRef.current = now;
          if (now - bargeStartRef.current > BARGE_IN_SUSTAIN_MS) {
            bargeStartRef.current = null;
            interruptHello();
          }
          // Do NOT reset bargeStart here — rms may dip between frames momentarily
        }
      } else {
        bargeStartRef.current = null;
        // End-of-utterance detection
        if (
          speechStartRef.current != null &&
          now - lastSpeechRef.current > SEGMENT_SILENCE_MS
        ) {
          const duration = lastSpeechRef.current - speechStartRef.current;
          speechStartRef.current = null;
          if (duration >= MIN_SPEECH_MS && recordingRef.current) {
            // Stop this small segment, but do not convert yet. We wait for a full
            // 2s with no more speech before sending anything to STT/Gemini.
            if (s === "speaking-user") setStatus("listening");
            stopRecording();
          } else {
            // False trigger — discard
            stopRecording();
            if (s === "speaking-user") setStatus("listening");
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const uploadBlobs = async (blobs: Blob[]) => {
    try {
      setStatus("thinking");
      void startTypingNoise();

      const history = turnsRef.current
        .map(t => ({ role: t.who === "CALLER" ? "user" : "model", text: t.text }))
        .slice(-6);

      // ── Attach to speculative request if it matches the current blobs ──
      // If it matches, we fired the server request ~600ms ago and may already
      // have the stream open — we skip the network wait entirely.
      const currentKey = blobKey(blobs);
      const reuseSpeculative = speculativeResponseRef.current !== null
        && speculativeBlobKeyRef.current === currentKey;

      let responsePromise: Promise<Response | null>;

      if (reuseSpeculative) {
        responsePromise = speculativeResponseRef.current!;
        speculativeResponseRef.current = null;
        speculativeBlobKeyRef.current = "";
        speculativeAbortRef.current = null; // don't abort — we're using it
      } else {
        // Speculative was stale (user said more) — abort it and start fresh
        speculativeAbortRef.current?.abort();
        speculativeAbortRef.current = null;
        speculativeResponseRef.current = null;

        const abortCtrl = new AbortController();
        streamAbortRef.current = abortCtrl;

        const form = new FormData();
        blobs.forEach((blob, i) => form.append("audio", blob, `input-${i + 1}.webm`));
        form.append("history", JSON.stringify(history));
        form.append("mode", turnsRef.current.length === 0 ? "greet" : "reply");

        responsePromise = fetch("/api/public/voice-stream", {
          method: "POST",
          body: form,
          signal: abortCtrl.signal,
        }).then(res => (res.ok && res.body ? res : null)).catch(() => null);
      }

      const res = await responsePromise;
      if (!activeRef.current) return;
      if (!res?.body) {
        stopTypingNoise();
        afterHelloSpoke();
        return;
      }

      const ctx = audioCtxRef.current!;
      await ctx.resume();

      const reader = res.body.getReader();
      const textDecoder = new TextDecoder();
      let lineBuffer = "";
      let userTextAdded = false;
      let fullReplyText = "";
      let scheduleAt = ctx.currentTime + 0.15;

      streamingSourcesRef.current = [];
      sentenceScheduleRef.current = [];
      setStatus("speaking");
      stopTypingNoise();

      // Track whether we've received the first Gemini chunk (for splice logic)
      let geminiPhaseStarted = false;

      const processChunk = async (line: string) => {
        if (!line.trim() || !activeRef.current) return;
        let chunk: { userText?: string; type?: string; text: string; audio: string; final?: boolean };
        try { chunk = JSON.parse(line); } catch { return; }

        if (!userTextAdded && chunk.userText) {
          setTurns(prev => [...prev, { who: "CALLER" as const, text: chunk.userText! }]);
          userTextAdded = true;
        }

        // Sentinel chunks (no audio, just signals end)
        if (!chunk.audio) return;

        const chunkType = chunk.type ?? "default";

        // ── Splice: first Gemini chunk cancels all future canned sentences ──
        if (chunkType === "gemini" && !geminiPhaseStarted) {
          geminiPhaseStarted = true;
          const now = ctx.currentTime;

          // Cancel all canned sentences that haven't started playing yet
          const futureCanned = sentenceScheduleRef.current.filter(s => s.isCanned && s.startAt > now);
          futureCanned.forEach(s => { try { s.source.stop(0); } catch { /* ignore */ } });
          sentenceScheduleRef.current = sentenceScheduleRef.current.filter(s => !(s.isCanned && s.startAt > now));

          // Adjust scheduleAt to right after the currently-playing canned sentence
          const playingCanned = sentenceScheduleRef.current
            .filter(s => s.isCanned && s.startAt <= now)
            .sort((a, b) => b.startAt - a.startAt)[0];
          if (playingCanned) {
            scheduleAt = playingCanned.endAt;
          }
        }

        fullReplyText += (fullReplyText ? " " : "") + chunk.text;

        const binaryStr = atob(chunk.audio);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
        let audioBuffer: AudioBuffer;
        try {
          audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
        } catch { return; }

        if (!activeRef.current) return;

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        const startAt = Math.max(scheduleAt, ctx.currentTime + 0.05);
        const endAt = startAt + audioBuffer.duration;
        source.start(startAt);
        sentenceScheduleRef.current.push({ text: chunk.text, startAt, endAt, source, isCanned: chunkType === "canned" });
        scheduleAt = endAt;
        streamingSourcesRef.current.push(source);
        currentReplyRef.current = { text: fullReplyText };
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!activeRef.current) break;
        lineBuffer += textDecoder.decode(value, { stream: true });
        const lines = lineBuffer.split("\n");
        lineBuffer = lines.pop() ?? "";
        for (const line of lines) await processChunk(line);
      }
      if (lineBuffer.trim()) await processChunk(lineBuffer);

      if (!activeRef.current) return;

      if (fullReplyText) {
        setTurns(prev => [...prev, { who: "HELLO" as const, text: fullReplyText }]);
        currentReplyRef.current = { text: fullReplyText };
      }

      const remainingMs = Math.max(0, (scheduleAt - ctx.currentTime) * 1000);
      setTimeout(() => {
        if (!activeRef.current) return;
        currentReplyRef.current = null;
        streamingSourcesRef.current = [];
        sentenceScheduleRef.current = [];
        afterHelloSpoke();
      }, remainingMs + 150);
    } catch (err) {
      if (!activeRef.current) return;
      if (err instanceof Error && err.name === "AbortError") return;
      stopTypingNoise();
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      afterHelloSpoke();
    }
  };

  // Keep a stub so the greeting path still compiles; recording is now speech-triggered.
  const beginListening = () => {
    setStatus("listening");
  };


  const inCall = status !== "idle" && status !== "error";
  const statusLabel: Record<Status, string> = {
    idle: turns.length ? "Call ended" : "Tap here to start call",
    listening: "Listening — take your time",
    "speaking-user": "Hearing you…",
    thinking: "Thinking…",
    speaking: "HELLO is speaking",
    error: errorMsg ?? "Try again",
  };

  const waveActive = status === "speaking-user" || status === "speaking";
  const showEnd = inCall;

  return (
    <>
      <div className="py-6 flex items-center gap-4">
        <button
          onClick={inCall ? endCall : startCall}
          aria-label={inCall ? "End call" : "Start call"}
          className={`shrink-0 flex h-12 w-12 items-center justify-center rounded-full transition-all ${
            inCall
              ? "bg-white text-black ring-4 ring-white/20"
              : "bg-white text-black hover:scale-105"
          }`}
          style={
            status === "speaking-user"
              ? { transform: `scale(${1 + Math.min(level * 4, 0.35)})` }
              : undefined
          }
        >
          {status === "thinking" ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : inCall ? (
            <PhoneOff className="h-5 w-5" />
          ) : (
            <Phone className="h-5 w-5" />
          )}
        </button>
        <div className="flex-1">
          <div className="h-14 flex items-end">
            <Waveform active={waveActive} />
          </div>
        </div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-white/60 shrink-0 tabular-nums">
          {fmt(elapsed)}
        </div>
      </div>

      <div className="h-[2px] bg-white/10 relative overflow-hidden">
        <div
          className={`absolute inset-y-0 left-0 bg-white transition-all ${
            waveActive ? "w-full animate-pulse" : status === "thinking" ? "w-1/2 animate-pulse" : "w-0"
          }`}
        />
      </div>

      <div className="mt-4 flex items-center justify-between text-[11px] font-mono uppercase tracking-widest">
        <span className="text-white/60 inline-flex items-center gap-2">
          {status === "listening" && (
            <span className="h-1.5 w-1.5 bg-white rounded-full animate-pulse-dot" />
          )}
          {statusLabel[status]}
        </span>
        {showEnd && (
          <button
            onClick={endCall}
            className="inline-flex items-center gap-1.5 text-white/60 hover:text-white transition"
          >
            <PhoneOff className="h-3 w-3" /> End
          </button>
        )}
      </div>

      <div
        ref={listRef}
        className="mt-5 border-t border-white/10 pt-5 space-y-3 max-h-64 overflow-y-auto scroll-smooth"
      >
        {turns.length === 0 && status === "idle" && (
          <div className="text-[13px] text-white/50 pl-[72px]">
            Tap the call button to start a live demo. Then just talk — HELLO detects when you're done and replies.
          </div>
        )}
        {turns.map((t, i) => (
          <TranscriptLine
            key={i}
            who={t.who}
            text={t.text}
            active={i === turns.length - 1 && (status === "speaking" || status === "thinking")}
          />
        ))}
        {status === "thinking" && (
          <div className="text-[13px] font-mono text-white/50 pl-[72px]">
            <span className="animate-blink">▍</span> thinking
          </div>
        )}
        {errorMsg && status !== "thinking" && (
          <div className="text-[13px] text-white/80 pl-[72px]">{errorMsg}</div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 pt-5 border-t border-white/10">

        <MiniStat label="STT delay" value="2s" />
        <MiniStat label="Voice" value="ElevenLabs" />
        <MiniStat label="Brain" value="Gemini 2.5" />
      </div>
    </>
  );
}




function Hero() {
  return (
    <section id="top" className="relative pt-40 lg:pt-48 pb-24 lg:pb-40 border-b border-white/10">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">

        <div className="flex items-center gap-3 mb-10 animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-[11px] font-mono uppercase tracking-widest text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse-dot" />
            Now onboarding founding customers
          </span>
          <span className="hidden md:inline text-[11px] font-mono uppercase tracking-widest text-white/40">
            v1.0 · Seed
          </span>
        </div>

        <h1
          className="font-display font-bold tracking-[-0.05em] text-white text-[56px] sm:text-[76px] lg:text-[128px] xl:text-[152px] leading-[0.92] animate-rise"
          style={{ animationDelay: "80ms" }}
        >
          Never miss
          <br />
          another call.
          <br />
          <span className="text-white/40">Ever.</span>
        </h1>

        <div className="mt-16 grid lg:grid-cols-12 gap-10 items-end">
          <div
            className="lg:col-span-6 animate-rise"
            style={{ animationDelay: "180ms" }}
          >
            <p className="text-[18px] lg:text-[22px] leading-[1.45] text-white max-w-[560px]">
              <strong className="font-bold">HELLO is an AI voice employee</strong> that answers your business calls, makes follow-ups, books appointments, qualifies leads, and keeps conversations moving —{" "}
              <strong className="font-bold">even when your team is asleep.</strong>
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-mono uppercase tracking-widest text-white/60">
              <span className="inline-flex items-center gap-2"><span className="h-1 w-1 bg-white rounded-full" /> Natural</span>
              <span className="inline-flex items-center gap-2"><span className="h-1 w-1 bg-white rounded-full" /> Intelligent</span>
              <span className="inline-flex items-center gap-2"><span className="h-1 w-1 bg-white rounded-full" /> 24 / 7 / 365</span>
            </div>

            <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <a
                href="#cta"
                className="group inline-flex items-center gap-2 rounded-full bg-white text-black px-7 py-4 text-[15px] font-bold hover:bg-white/90 transition"
              >
                Book a demo
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition" />
              </a>
              <a
                href="#cta"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 text-white px-7 py-4 text-[15px] font-semibold hover:bg-white hover:text-black transition"
              >
                Join the waitlist
              </a>
            </div>
          </div>

          {/* Live call card */}
          <div
            className="lg:col-span-6 animate-rise"
            style={{ animationDelay: "260ms" }}
          >
            <div className="border border-white/15 bg-white/[0.02] rounded-sm p-6 lg:p-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black">
                    <PhoneIncoming className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[13px] font-bold text-white">Try HELLO · live demo</div>
                    <div className="text-[11px] font-mono uppercase tracking-widest text-white/50">Real voice · powered by ElevenLabs + Gemini</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-white">
                  <span className="h-1.5 w-1.5 bg-white rounded-full animate-pulse-dot" /> LIVE
                </span>
              </div>
              <LiveVoiceCall />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

function TranscriptLine({ who, text, active, dim }: { who: string; text: string; active?: boolean; dim?: boolean }) {
  const labelCls = active ? "text-white" : dim ? "text-white/25" : "text-white/50";
  const textCls = active ? "text-white" : dim ? "text-white/35" : "text-white/70";
  return (
    <div className="flex items-start gap-4">
      <span className={`shrink-0 w-14 text-[10px] font-mono uppercase tracking-widest pt-1 ${labelCls}`}>
        {who}
      </span>
      <span className={`text-[14px] leading-relaxed transition-colors ${textCls}`}>
        {text}
      </span>
    </div>
  );
}


function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] font-mono uppercase tracking-widest text-white/50">{label}</div>
      <div className="text-[14px] font-bold text-white mt-1">{value}</div>
    </div>
  );
}

/* ------------------------------ LOGO MARQUEE ------------------------------ */

function LogoMarquee() {
  const industries = [
    "Dental Practices",
    "Med Spas",
    "Home Services",
    "Auto Repair",
    "Law Firms",
    "Real Estate",
    "Salons",
    "Clinics",
    "Contractors",
    "Fitness Studios",
  ];
  const doubled = [...industries, ...industries];
  return (
    <section className="border-b border-white/10 py-10 overflow-hidden">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10 mb-6">
        <p className="text-[11px] font-mono uppercase tracking-widest text-white/50">
          Built for teams that live on the phone
        </p>
      </div>
      <div className="relative">
        <div className="flex animate-marquee whitespace-nowrap">
          {doubled.map((n, i) => (
            <span
              key={i}
              className="mx-8 font-display font-bold text-2xl lg:text-3xl text-white/40 tracking-tight"
            >
              {n} <span className="text-white/15 mx-4">✦</span>
            </span>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-black to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-black to-transparent" />
      </div>
    </section>
  );
}

/* ------------------------------ THE PROBLEM (INVERTED WHITE) ------------------------------ */

function TheProblem() {
  const items = [
    "Ask a question.",
    "Book a service.",
    "Confirm an appointment.",
    "Get a quote.",
    "Follow up on an order.",
    "Speak to someone before they buy.",
  ];
  return (
    <section className="section-invert border-b border-black/10">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10 py-24 lg:py-40">
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <p className="text-[11px] font-mono uppercase tracking-widest text-black/60 mb-6">
              The problem
            </p>
            <h2 className="font-display font-bold tracking-[-0.045em] text-black text-[44px] lg:text-[64px] leading-[0.98]">
              People call
              <br />
              because they need
              <br />
              <span className="italic font-normal">something.</span>
            </h2>
          </div>
          <div className="lg:col-span-8 lg:pl-12">
            <div className="grid sm:grid-cols-2 gap-x-8">
              {items.map((t, i) => (
                <div key={t} className="flex items-baseline gap-4 py-4 border-b border-black/15">
                  <span className="text-[10px] font-mono text-black/50 tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-[18px] lg:text-[20px] font-bold text-black">{t}</span>
                </div>
              ))}
            </div>

            <div className="mt-12 space-y-4 text-[20px] lg:text-[26px] leading-[1.3] font-display font-bold text-black tracking-[-0.02em]">
              <p>Every unanswered call creates doubt.</p>
              <p>Every delayed callback gives your competitor a chance.</p>
              <p>Every forgotten follow-up leaves money on the table.</p>
              <p className="pt-4 text-black text-[22px] lg:text-[30px]">
                HELLO makes sure those conversations <span className="underline decoration-4 underline-offset-8">happen</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ NOT / IS ------------------------------ */

function MeetHello() {
  const nots = [
    "Not another chatbot.",
    "Not another phone menu.",
    "Not another 'press 1 for sales.'",
  ];
  const verbs = [
    "answers.",
    "listens.",
    "asks questions.",
    "remembers.",
    "follows up.",
    "books.",
    "escalates.",
    "never sleeps.",
  ];
  return (
    <section className="border-b border-white/10 py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <p className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-6">
          Meet your next employee
        </p>

        <div className="grid lg:grid-cols-12 gap-10 items-end">
          <h2 className="lg:col-span-8 font-display font-bold tracking-[-0.05em] text-white text-[52px] lg:text-[96px] leading-[0.94]">
            An AI teammate
            <br />
            that speaks
            <br />
            like a human.
          </h2>
          <p className="lg:col-span-4 text-[16px] lg:text-[18px] text-white/70 leading-relaxed">
            <strong className="text-white font-bold">HELLO understands context, holds real conversations, and closes the loop.</strong> No scripts. No menus. No dead ends.
          </p>
        </div>

        <div className="mt-16 grid md:grid-cols-3 gap-4">
          {nots.map((n) => (
            <div
              key={n}
              className="border border-white/15 px-6 py-5 text-[16px] text-white/50 line-through"
            >
              {n}
            </div>
          ))}
        </div>

        <div className="mt-4 border border-white bg-white text-black">
          <div className="px-6 lg:px-10 py-10 lg:py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
            {verbs.map((v, i) => (
              <div key={v} className="flex items-baseline gap-3 border-b border-black/15 pb-3">
                <span className="text-[11px] font-mono text-black/50 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-[24px] lg:text-[30px] font-display font-bold tracking-[-0.03em] text-black">
                  It {v}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ CAPABILITIES ------------------------------ */

const capabilities = [
  {
    icon: PhoneCall,
    tag: "01 / Inbound",
    title: "Answers every call.",
    body: "9 AM or 9 PM. HELLO picks up, understands what they need, and guides the conversation. No voicemail. No dead air.",
    metric: "0.4s",
    metricLabel: "avg pickup",
  },
  {
    icon: PhoneOutgoing,
    tag: "02 / Outbound",
    title: "Makes calls for you.",
    body: "Reminders. Follow-ups. Check-ins. Feedback. Reactivation. Thousands of conversations. Zero manual dialing.",
    metric: "10k+",
    metricLabel: "calls / day",
  },
  {
    icon: Calendar,
    tag: "03 / Scheduling",
    title: "Books appointments live.",
    body: "Meetings, consultations, service visits — scheduled naturally in conversation. Reschedules included.",
    metric: "3.2x",
    metricLabel: "more bookings",
  },
  {
    icon: Users,
    tag: "04 / Qualification",
    title: "Qualifies every lead.",
    body: "Asks the right questions, understands intent, delivers ready-to-close leads directly to your team.",
    metric: "68%",
    metricLabel: "qualified rate",
  },
  {
    icon: Bell,
    tag: "05 / Follow-up",
    title: "Never forgets to follow up.",
    body: "Businesses lose customers not because service was bad — nobody followed up. HELLO remembers everyone.",
    metric: "100%",
    metricLabel: "follow-through",
  },
  {
    icon: LayoutDashboard,
    tag: "06 / Visibility",
    title: "Outcomes, not recordings.",
    body: "Every conversation summarized. Every lead captured. Every action tracked. Open your dashboard and know.",
    metric: "0 min",
    metricLabel: "listening time",
  },
];

function Capabilities() {
  return (
    <section id="capabilities" className="border-b border-white/10 py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 mb-16">
          <div className="lg:col-span-3">
            <p className="text-[11px] font-mono uppercase tracking-widest text-white/50">
              Capabilities
            </p>
          </div>
          <h2 className="lg:col-span-9 font-display font-bold tracking-[-0.045em] text-white text-[44px] lg:text-[72px] leading-[0.98]">
            Six jobs.
            <br />
            One tireless voice.
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 border-t border-l border-white/10">
          {capabilities.map(({ icon: Icon, tag, title, body, metric, metricLabel }) => (
            <article
              key={tag}
              className="group border-b border-r border-white/10 p-8 lg:p-10 hover:bg-white hover:text-black transition-colors duration-200"
            >
              <div className="flex items-center justify-between mb-16">
                <span className="text-[11px] font-mono uppercase tracking-widest text-white/50 group-hover:text-black/60">
                  {tag}
                </span>
                <Icon className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <h3 className="text-[26px] lg:text-[32px] font-display font-bold leading-[1.05] tracking-[-0.03em]">
                {title}
              </h3>
              <p className="mt-4 text-[14px] leading-relaxed text-white/70 group-hover:text-black/70">
                {body}
              </p>
              <div className="mt-10 pt-6 border-t border-white/10 group-hover:border-black/15 flex items-baseline justify-between">
                <span className="font-display font-bold text-[36px] tracking-[-0.03em]">{metric}</span>
                <span className="text-[11px] font-mono uppercase tracking-widest text-white/50 group-hover:text-black/60">
                  {metricLabel}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ NUMBERS ------------------------------ */

function Numbers() {
  const stats = [
    { n: "0.4s", l: "Average pickup" },
    { n: "24/7", l: "Always on" },
    { n: "3.2×", l: "More appointments booked" },
    { n: "68%", l: "Qualified lead rate" },
  ];
  return (
    <section id="numbers" className="section-invert border-b border-black/10 py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 mb-16">
          <p className="lg:col-span-3 text-[11px] font-mono uppercase tracking-widest text-black/60">
            By the numbers
          </p>
          <h2 className="lg:col-span-9 font-display font-bold tracking-[-0.045em] text-black text-[44px] lg:text-[72px] leading-[0.98]">
            What happens when
            <br />
            no call goes unanswered.
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-black/15">
          {stats.map((s) => (
            <div key={s.l} className="border-b border-r border-black/15 p-8 lg:p-12">
              <div className="font-display font-bold text-[64px] lg:text-[96px] leading-[0.9] tracking-[-0.05em] text-black">
                {s.n}
              </div>
              <div className="mt-6 text-[13px] font-mono uppercase tracking-widest text-black/60">
                {s.l}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ IMAGINE IF ------------------------------ */

function ImagineIf() {
  const lines = [
    "Every customer reminded before their appointment.",
    "Every lead called back within minutes.",
    "Every missed caller reached again.",
    "Every follow-up completed automatically.",
    "Every conversation documented.",
    "Every opportunity captured.",
  ];
  const ref = useRef<HTMLUListElement | null>(null);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLLIElement>("li"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const idx = items.indexOf(e.target as HTMLLIElement);
            if (idx >= 0) setActive((p) => Math.max(p, idx));
          }
        });
      },
      { threshold: 0.7 },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, []);

  return (
    <section className="border-b border-white/10 py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <p className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-10">
          Imagine if
        </p>
        <ul ref={ref} className="border-t border-white/15">
          {lines.map((l, i) => (
            <li
              key={l}
              className={`py-6 lg:py-8 border-b border-white/15 font-display font-bold tracking-[-0.03em] text-[28px] lg:text-[52px] leading-[1.05] transition-colors duration-500 ${
                active >= i ? "text-white" : "text-white/25"
              }`}
            >
              <span className="text-[12px] font-mono uppercase tracking-widest align-top mr-6 text-white/40">
                {String(i + 1).padStart(2, "0")}
              </span>
              {l}
            </li>
          ))}
        </ul>
        <p className="mt-16 font-display font-bold tracking-[-0.045em] text-white text-[40px] lg:text-[80px] leading-[0.98]">
          That's not another employee.
          <br />
          That's <span className="italic font-normal">HELLO</span>.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------ BUILT FOR ------------------------------ */

function BuiltFor() {
  const positives = [
    "More answered calls",
    "More booked appointments",
    "More completed follow-ups",
    "More returning customers",
    "More qualified leads",
  ];
  const negatives = [
    "Less repetitive work",
    "Less missed revenue",
    "Less time on the phone",
  ];
  return (
    <section className="border-b border-white/10 py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <p className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-6">
            Why teams choose HELLO
          </p>
          <h2 className="font-display font-bold tracking-[-0.045em] text-white text-[44px] lg:text-[64px] leading-[0.98]">
            HELLO doesn't
            <br />
            replace your team.
          </h2>
          <p className="mt-6 text-[16px] lg:text-[18px] text-white/70 leading-relaxed max-w-md">
            It removes the repetitive conversations that slow them down —{" "}
            <strong className="text-white font-bold">so they focus on the ones that matter most.</strong>
          </p>
        </div>

        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
          <div className="border border-white/15 p-6">
            <div className="text-[11px] font-mono uppercase tracking-widest text-white mb-6">
              + More
            </div>
            <ul className="space-y-4">
              {positives.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[16px] text-white">
                  <Check className="h-4 w-4 mt-1 shrink-0" strokeWidth={2.5} />
                  <span className="font-semibold">{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="border border-white/15 p-6">
            <div className="text-[11px] font-mono uppercase tracking-widest text-white mb-6">
              − Less
            </div>
            <ul className="space-y-4">
              {negatives.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[16px] text-white">
                  <span className="h-4 w-4 mt-1 shrink-0 flex items-center justify-center">
                    <span className="h-0.5 w-3 bg-white" />
                  </span>
                  <span className="font-semibold">{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ DASHBOARD ------------------------------ */

function Dashboard() {
  const rows = [
    { icon: PhoneIncoming, label: "Incoming calls", value: "142", trend: "+18%" },
    { icon: PhoneOutgoing, label: "Outgoing calls", value: "89", trend: "+24%" },
    { icon: Calendar, label: "Appointments booked", value: "31", trend: "+12%" },
    { icon: Check, label: "Follow-ups completed", value: "56", trend: "+9%" },
    { icon: Users, label: "Callbacks pending", value: "4", trend: "" },
    { icon: Sparkles, label: "Sentiment", value: "94% positive", trend: "" },
  ];
  const convs = [
    { name: "Sarah M.", summary: "Booked consult Thu 2pm. Interested in premium plan.", time: "2m", tag: "Qualified" },
    { name: "David R.", summary: "Rescheduled service appointment to Friday.", time: "14m", tag: "Booked" },
    { name: "Unknown", summary: "Pricing question. Callback requested.", time: "31m", tag: "Callback" },
    { name: "Amelia K.", summary: "Confirmed appointment. Asked about parking.", time: "48m", tag: "Confirmed" },
  ];
  return (
    <section id="dashboard" className="border-b border-white/10 py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 mb-16">
          <p className="lg:col-span-3 text-[11px] font-mono uppercase tracking-widest text-white/50">
            The dashboard
          </p>
          <div className="lg:col-span-9">
            <h2 className="font-display font-bold tracking-[-0.045em] text-white text-[44px] lg:text-[72px] leading-[0.98]">
              Know what happened.
              <br />
              Without listening to a thing.
            </h2>
            <p className="mt-6 text-[16px] text-white/70 max-w-lg">
              <strong className="text-white font-bold">Everything your team needs.</strong> Nothing they don't.
            </p>
          </div>
        </div>

        <div className="border border-white/15">
          {/* header bar */}
          <div className="flex items-center gap-3 px-5 py-3 border-b border-white/15">
            <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
            <span className="ml-4 text-[11px] font-mono uppercase tracking-widest text-white/50">
              hello.app / today · monday
            </span>
            <span className="ml-auto text-[11px] font-mono uppercase tracking-widest text-white inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 bg-white rounded-full animate-pulse-dot" /> LIVE
            </span>
          </div>

          <div className="grid md:grid-cols-3 lg:grid-cols-6 border-b border-white/15">
            {rows.map(({ icon: Icon, label, value, trend }) => (
              <div key={label} className="p-6 border-r border-white/15 last:border-r-0">
                <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-white/50">
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {label}
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-display font-bold text-[32px] tracking-[-0.03em] text-white">
                    {value}
                  </span>
                  {trend && <span className="text-[12px] font-mono text-white">{trend}</span>}
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 lg:p-8">
            <div className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-5">
              Recent conversations
            </div>
            <div className="divide-y divide-white/10">
              {convs.map((c) => (
                <div key={c.summary} className="grid grid-cols-12 gap-4 items-center py-4">
                  <div className="col-span-3 lg:col-span-2 flex items-center gap-3">
                    <span className="h-8 w-8 rounded-full bg-white text-black flex items-center justify-center text-[11px] font-bold">
                      {c.name.charAt(0)}
                    </span>
                    <span className="text-[13px] font-bold text-white truncate">{c.name}</span>
                  </div>
                  <div className="col-span-6 lg:col-span-7 text-[13px] text-white/70 truncate">
                    {c.summary}
                  </div>
                  <div className="col-span-1 text-[11px] font-mono text-white/50">{c.time}</div>
                  <div className="col-span-2 text-right">
                    <span className="text-[11px] font-mono uppercase tracking-widest border border-white/25 px-2 py-1 text-white">
                      {c.tag}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ WHY NOW ------------------------------ */

function WhyNow() {
  const cards = [
    {
      icon: Zap,
      title: "Voice AI just crossed the line.",
      body: "Latency, tone, and comprehension finally sound human. The tech is ready. Your customers can't tell.",
    },
    {
      icon: Clock,
      title: "Your team's most expensive hour is on the phone.",
      body: "Repetitive calls burn payroll. HELLO handles the volume so your team handles the value.",
    },
    {
      icon: ShieldCheck,
      title: "The next moat is response time.",
      body: "The business that answers first wins. Every hour of delay converts to a competitor.",
    },
  ];
  return (
    <section className="border-b border-white/10 py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <p className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-6">
          Why now
        </p>
        <h2 className="font-display font-bold tracking-[-0.045em] text-white text-[44px] lg:text-[72px] leading-[0.98] max-w-4xl">
          The next great moat isn't the product.
          <br />
          <span className="text-white/40">It's the conversation.</span>
        </h2>

        <div className="mt-16 grid md:grid-cols-3 gap-4">
          {cards.map(({ icon: Icon, title, body }) => (
            <div key={title} className="border border-white/15 p-8">
              <Icon className="h-5 w-5 text-white mb-10" strokeWidth={1.5} />
              <h3 className="font-display font-bold text-[22px] leading-tight tracking-[-0.02em] text-white">
                {title}
              </h3>
              <p className="mt-4 text-[14px] text-white/70 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ FAQ ------------------------------ */

function FAQ() {
  const items = [
    {
      q: "Does HELLO sound like a robot?",
      a: "No. HELLO uses natural conversational AI that speaks like a real person, understands context, and responds intelligently — with human-level tone, timing, and empathy.",
    },
    {
      q: "Can HELLO make outbound calls?",
      a: "Yes. HELLO can automatically call customers for reminders, confirmations, follow-ups, surveys, and scheduled campaigns — thousands per day, personalized to each contact.",
    },
    {
      q: "What happens if HELLO can't answer a question?",
      a: "It seamlessly escalates the conversation to your team or creates a callback request with a complete summary and full context — nothing gets lost.",
    },
    {
      q: "Do I need special software?",
      a: "No. HELLO is designed to fit into your business without requiring complex systems or technical expertise. If you have a phone number, you're ready.",
    },
    {
      q: "How does HELLO integrate with our calendar?",
      a: "HELLO connects to Google Calendar, Outlook, Calendly, and most industry-specific scheduling systems. Bookings appear the moment a call ends.",
    },
    {
      q: "Is my customer data secure?",
      a: "Yes. All calls are encrypted end-to-end, data is stored in SOC 2 compliant infrastructure, and you own every recording, transcript, and lead.",
    },
  ];
  return (
    <section id="faq" className="border-b border-white/10 py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <p className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-6">
            FAQ
          </p>
          <h2 className="font-display font-bold tracking-[-0.045em] text-white text-[44px] lg:text-[64px] leading-[0.98]">
            Everything you
            <br />
            were about to ask.
          </h2>
        </div>
        <div className="lg:col-span-8">
          <Accordion type="single" collapsible className="border-t border-white/15">
            {items.map((it, i) => (
              <AccordionItem key={it.q} value={`item-${i}`} className="border-white/15">
                <AccordionTrigger className="text-left text-[18px] lg:text-[22px] font-display font-bold py-7 hover:no-underline text-white tracking-[-0.02em]">
                  {it.q}
                </AccordionTrigger>
                <AccordionContent className="text-[15px] text-white/70 leading-relaxed pb-7 pr-8">
                  {it.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ FINAL CTA (INVERTED) ------------------------------ */

function FinalCTA() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <section id="cta" className="section-invert py-24 lg:py-40">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="space-y-2 mb-12 text-[16px] lg:text-[18px] text-black/70">
          <p>Every day your business misses calls.</p>
          <p>Every missed call is a customer who needed something.</p>
          <p className="text-black font-bold">Some will call again. Many won't.</p>
        </div>
        <h2 className="font-display font-bold tracking-[-0.05em] text-black text-[64px] sm:text-[96px] lg:text-[168px] leading-[0.9]">
          Give every caller
          <br />
          an answer.
        </h2>
        <p className="mt-10 text-[17px] lg:text-[20px] text-black max-w-2xl">
          Give every customer a better experience. Give your team more time to do their best work.{" "}
          <strong className="font-bold">Welcome to the future of business conversations.</strong>
        </p>

        <div className="mt-14 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6">
            <div className="text-[11px] font-mono uppercase tracking-widest text-black/60 mb-4">
              Join the founding customer waitlist
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget as HTMLFormElement;
                const input = form.elements.namedItem("email") as HTMLInputElement;
                if (input?.value) {
                  form.reset();
                  setSubmitted(true);
                  setTimeout(() => setSubmitted(false), 3000);
                }
              }}
              className="flex flex-col sm:flex-row gap-0 border-b-2 border-black"
            >
              <input
                name="email"
                type="email"
                required
                placeholder="you@company.com"
                className="flex-1 bg-transparent px-0 py-4 text-[18px] text-black placeholder:text-black/40 focus:outline-none font-bold"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 bg-black text-white px-6 py-4 text-[14px] font-bold hover:bg-black/85 transition"
              >
                {submitted ? "You're on the list ✓" : "Request access"}
                {!submitted && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
            <p className="mt-3 text-[12px] font-mono uppercase tracking-widest text-black/50">
              No spam. Early pricing locked in for founding customers.
            </p>
          </div>

          <div className="lg:col-span-6 lg:pl-10 lg:border-l border-black/15">
            <div className="text-[11px] font-mono uppercase tracking-widest text-black/60 mb-4">
              Or see it live
            </div>
            <a
              href="#"
              className="group inline-flex items-center gap-3 bg-black text-white px-8 py-5 text-[16px] font-bold hover:bg-black/85 transition"
            >
              <MessageSquare className="h-5 w-5" strokeWidth={2} />
              Book a demo
              <ArrowUpRight className="h-5 w-5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
            </a>
            <p className="mt-4 text-[13px] text-black/70 max-w-sm">
              Talk to HELLO yourself. See a real conversation. Watch it book, qualify, and follow up in under 15 minutes.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ FOOTER ------------------------------ */

function Footer() {
  return (
    <footer className="border-t border-white/10 py-12">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="flex items-center justify-between mb-10">
          <div className="font-display font-bold text-white text-[40px] lg:text-[64px] tracking-[-0.045em] leading-none">
            HELLO<span className="text-white/30">.</span>
          </div>
          <div className="text-right text-[11px] font-mono uppercase tracking-widest text-white/50">
            The voice
            <br />
            that never sleeps
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-white/10 pt-6">
          <div className="text-[12px] font-mono uppercase tracking-widest text-white/50">
            © {new Date().getFullYear()} HELLO — All rights reserved
          </div>
          <div className="flex items-center gap-6 text-[12px] text-white/60">
            <a href="#" className="hover:text-white transition">Privacy</a>
            <a href="#" className="hover:text-white transition">Terms</a>
            <a href="#" className="hover:text-white transition">Contact</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------ PAGE ------------------------------ */

function Landing() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Nav />
      <main>
        <Hero />
        <LogoMarquee />
        <TheProblem />
        <MeetHello />
        <Capabilities />
        <Numbers />
        <ImagineIf />
        <BuiltFor />
        <Dashboard />
        <WhyNow />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
