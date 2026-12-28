"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Turn } from "@/lib/types";

const SILENCE_MS = 7000; // wait this long after you stop talking before the answer is sent
const MAX_RESTARTS = 12; // auto-resume if the browser stops listening early
//ai status:
type Phase = "ready" | "speaking" | "listening" | "thinking" | "saving" | "error";

function errText(e: any): string {
  const c = e?.message ?? e;
  return typeof c === "string" ? c : JSON.stringify(c);
}

// Always returns parsed JSON, or throws a readable error (never "unexpected token <")
async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      res.status === 404
        ? `${url} was not found (404). Make sure the file app${url}/route.ts exists, then restart npm run dev.`
        : `Server error ${res.status} from ${url}. Look at the terminal running npm run dev for the real error.`
    );
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export default function InterviewRoom() {
  const router = useRouter();
  const transcriptRef = useRef<Turn[]>([]);
  const metaRef = useRef({ name: "", role: "", type: "" });
  const recRef = useRef<any>(null);
  const activeRef = useRef(false);
  const submittedRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const committedRef = useRef("");
  const restartsRef = useRef(0);
  const stoppingRef = useRef(false);
  const silenceRef = useRef<any>(null);

  const [phase, setPhase] = useState<Phase>("ready");
  const [lines, setLines] = useState<Turn[]>([]);
  const [heard, setHeard] = useState("");
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [micOk, setMicOk] = useState(true);

  useEffect(() => {
    const profile = JSON.parse(sessionStorage.getItem("userProfile") || "{}");
    const type = sessionStorage.getItem("interviewType") || "Technical";
    if (!profile.name || !profile.role) {
      router.replace("/interview/setup");
      return;
    }
    metaRef.current = { name: profile.name, role: profile.role, type };
    const w = window as any;
    setMicOk(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => stopAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [lines, heard]);

  function stopAll() {
    activeRef.current = false;
    clearTimeout(silenceRef.current);
    try { recRef.current?.abort(); } catch {}
    recRef.current = null;
    window.speechSynthesis?.cancel();
  }

  function addTurn(role: Turn["role"], text: string) {
    const t = { role, text };
    transcriptRef.current.push(t);
    setLines((l) => [...l, t]);
  }

  function speak(text: string, onDone: () => void) {
    const synth = window.speechSynthesis;
    if (!synth) return onDone();
    let finished = false;
    const finish = () => { if (!finished) { finished = true; onDone(); } };
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
    // Chrome sometimes never fires onend, so use a time-based fallback
    setTimeout(finish, Math.max(4000, text.split(" ").length * 600));
  }

  function aiSays(text: string, done = false) {
    addTurn("assistant", text);
    setPhase("speaking");
    speak(text, () => {
      if (!activeRef.current) return;
      if (done) submit();
      else listen();
    });
  }

  function stopListening() {
    stoppingRef.current = true;
    clearTimeout(silenceRef.current);
    try { recRef.current?.stop(); } catch {}
  }

  function stopInterview() {
    activeRef.current = false;
    stopListening();
    router.push("/dashboard");
  }

  function listen(fresh = true) {
    if (!activeRef.current) return;
    setPhase("listening");
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) { setNote("Voice input isn't supported in this browser. Type your answer below (Chrome or Edge supports voice)."); return; }

    if (fresh) {
      committedRef.current = "";
      restartsRef.current = 0;
      setHeard("");
      setNote("");
    }
    stoppingRef.current = false;
    try { recRef.current?.abort(); } catch {}

    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = true; // keep listening through pauses
    let current = "";
    const full = () => `${committedRef.current} ${current}`.trim();

    rec.onresult = (e: any) => {
      current = Array.from(e.results).map((r: any) => r[0].transcript).join(" ").trim();
      setHeard(full());
      // finish the answer only after a long silence
      clearTimeout(silenceRef.current);
      silenceRef.current = setTimeout(stopListening, SILENCE_MS);
    };
    rec.onerror = (e: any) => {
      if (e.error === "not-allowed") { stoppingRef.current = true; setNote("Microphone is blocked. Allow it in the address bar, or type your answer below."); }
      else if (e.error === "network") { stoppingRef.current = true; setNote("Speech recognition needs an internet connection to Google's service. Type your answer below instead."); }
      else if (e.error !== "aborted" && e.error !== "no-speech") setNote(`Voice input problem (${e.error}). You can type instead.`);
    };
    rec.onend = () => {
      clearTimeout(silenceRef.current);
      recRef.current = null;
      const text = full();
      if (!activeRef.current) return;
      if (stoppingRef.current) {
        // user pressed Done, silence timeout, or a hard error
        if (text) answer(text);
        else setNote((n) => n || "I didn't hear anything. Click Mic and try again, or type.");
        return;
      }
      // the browser ended the session on its own: keep what was said and resume
      committedRef.current = text;
      if (restartsRef.current < MAX_RESTARTS) {
        restartsRef.current++;
        listen(false);
      } else if (text) answer(text);
      else setNote("I didn't hear anything. Click Mic and try again, or type.");
    };
    recRef.current = rec;
    try { rec.start(); } catch { /* already started */ }
  }

  async function answer(text: string) {
    if (!activeRef.current || !text.trim()) return;
    clearTimeout(silenceRef.current);
    try { recRef.current?.abort(); } catch {}
    setTyped("");
    setHeard("");
    addTurn("user", text.trim());
    setPhase("thinking");
    try {
      const data = await postJson("/api/interview", {
        messages: transcriptRef.current,
        role: metaRef.current.role,
        interviewType: metaRef.current.type,
        name: metaRef.current.name,
      });
      aiSays(data.reply, data.done);
    } catch (e: any) {
      setError(errText(e));
      setPhase("error");
    }
  }

  async function submit() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    stopAll();
    setPhase("saving");
    try {
      const data = await postJson("/api/feedback", {
        transcript: transcriptRef.current,
        interviewType: metaRef.current.type,
        role: metaRef.current.role,
      });
      router.push(`/feedback/${data.id}`);
    } catch (e: any) {
      submittedRef.current = false;
      setError(errText(e));
      setPhase("error");
    }
  }

  function start() {
    activeRef.current = true;
    const { name, role } = metaRef.current;
    aiSays(`Hi ${name}, thanks for joining. I'll be interviewing you for the ${role} role today. To start, please briefly introduce yourself.`);
  }

  const status: Record<Phase, string> = {
    ready: "Ready",
    speaking: "Interviewer is speaking…",
    listening: "Your turn: speak, then press Done",
    thinking: "Thinking…",
    saving: "Generating your feedback…",
    error: "Problem",
  };

  return (
    <div className="max-w-2xl mx-auto p-6 md:p-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <button type="button" onClick={() => router.push("/interview/setup")} className="text-sm text-slate-400 hover:text-slate-200">← Back</button>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400">{status[phase]}</span>
          <button type="button" onClick={stopInterview} className="rounded-lg border border-red-800 px-3 py-2 text-sm font-medium text-red-300 hover:bg-red-950">Stop interview</button>
        </div>
      </div>
      <h1 className="mb-6 text-2xl font-semibold">Interview in progress</h1>

      <div className="h-96 overflow-y-auto space-y-3 p-4 bg-slate-900 rounded-xl border border-slate-800">
        {lines.length === 0 && <p className="text-slate-500 text-sm">The conversation will appear here.</p>}
        {lines.map((l, i) => (
          <div key={i} className={l.role === "user" ? "text-right" : ""}>
            <span className={`inline-block px-3 py-2 rounded-lg text-sm max-w-[85%] text-left ${l.role === "user" ? "bg-blue-600" : "bg-slate-800"}`}>{l.text}</span>
          </div>
        ))}
        {heard && <div className="text-right"><span className="inline-block px-3 py-2 rounded-lg text-sm bg-blue-900/50 text-blue-200 italic">{heard}</span></div>}
        <div ref={bottomRef} />
      </div>

      {note && <p className="mt-3 text-sm text-amber-400">{note}</p>}
      {!micOk && phase === "ready" && <p className="mt-3 text-sm text-amber-400">Voice input needs Chrome or Edge. You can still type your answers.</p>}

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-950 border border-red-800 text-sm text-red-300">
          {error}
          <div className="mt-2 flex gap-4">
            {transcriptRef.current.some((t) => t.role === "user") && (
              <button onClick={submit} className="underline">Retry feedback</button>
            )}
            {phase === "error" && !submittedRef.current && transcriptRef.current.at(-1)?.role === "user" && (
              <button onClick={() => { setError(""); const last = transcriptRef.current.pop()!; setLines((l) => l.slice(0, -1)); answer(last.text); }} className="underline">Retry answer</button>
            )}
          </div>
        </div>
      )}

      {phase === "ready" ? (
        <button onClick={start} className="mt-6 px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium">Start interview</button>
      ) : (
        <div className="mt-4 space-y-3">
          <form onSubmit={(e) => { e.preventDefault(); answer(typed); }} className="flex gap-2">
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Or type your answer…" disabled={phase !== "listening"} />
            <button disabled={phase !== "listening" || !typed.trim()} className="px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded-lg">Send</button>
            {micOk && (
              <button type="button" disabled={phase !== "listening"} onClick={() => listen()} className="px-4 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg" title="Start speaking">Mic</button>
            )}
          </form>
          {micOk && phase === "listening" && (
            <button onClick={stopListening} className="block px-6 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium">
              Done answering
            </button>
          )}
          <button onClick={submit} disabled={phase === "saving"} className="px-6 py-3 bg-red-600 hover:bg-red-500 disabled:opacity-40 rounded-lg font-medium">
            End interview and get feedback
          </button>
        </div>
      )}
    </div>
  );
}