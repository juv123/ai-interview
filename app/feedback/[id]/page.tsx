import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import type { Feedback, Turn } from "@/lib/types";

export const dynamic = "force-dynamic";

const LABELS: Record<string, string> = {
  communication: "Communication",
  technical_depth: "Technical depth",
  structure: "Answer structure",
  confidence: "Confidence",
};

function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1"><span>{label}</span><span>{value}</span></div>
      <div className="h-2 bg-slate-800 rounded-full"><div className="h-2 bg-blue-500 rounded-full" style={{ width: `${value}%` }} /></div>
    </div>
  );
}

export default async function FeedbackPage({ params }: { params: { id: string } }) {
  const supabase = createServerSupabase();
  const { data: s } = await supabase.from("sessions").select("*").eq("id", params.id).single();
  if (!s || !s.feedback) notFound();

  const f = s.feedback as Feedback;
  const transcript = (s.transcript ?? []) as Turn[];

  return (
    <div className="max-w-3xl mx-auto p-6 md:p-10 space-y-8">
      <Link href="/dashboard" className="text-sm text-slate-400 hover:text-slate-200">Back to dashboard</Link>

      <div>
        <h1 className="text-2xl font-bold">{s.title}</h1>
        <p className="text-slate-400 text-sm mt-1">{new Date(s.created_at).toLocaleString()}</p>
        <p className="text-6xl font-bold mt-6">{f.overall_score}<span className="text-2xl text-slate-500">/100</span></p>
        <p className="mt-4 text-slate-300 max-w-prose">{f.summary}</p>
      </div>

      <section className="grid sm:grid-cols-2 gap-4 p-5 bg-slate-900 rounded-xl border border-slate-800">
        {Object.entries(f.category_scores).map(([k, v]) => <Bar key={k} label={LABELS[k] ?? k} value={v} />)}
      </section>

      <section className="grid sm:grid-cols-2 gap-4">
        <div className="p-5 bg-slate-900 rounded-xl border border-slate-800">
          <h2 className="font-semibold mb-3 text-emerald-400">What went well</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-300">{f.strengths.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
        <div className="p-5 bg-slate-900 rounded-xl border border-slate-800">
          <h2 className="font-semibold mb-3 text-amber-400">What to improve</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-300">{f.improvements.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Question by question</h2>
        {f.question_feedback.map((q, i) => (
          <div key={i} className="p-5 bg-slate-900 rounded-xl border border-slate-800 space-y-2 text-sm">
            <p className="font-medium">{q.question}</p>
            <p className="text-slate-400">You said: {q.answer_summary}</p>
            <p>{q.feedback}</p>
            <p className="text-blue-300">A stronger answer: {q.better_answer}</p>
          </div>
        ))}
      </section>

      <section className="p-5 bg-slate-900 rounded-xl border border-slate-800">
        <h2 className="font-semibold mb-3">Practice next</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-slate-300">{f.next_steps.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </section>

      <details className="p-5 bg-slate-900 rounded-xl border border-slate-800">
        <summary className="cursor-pointer font-semibold">Full transcript</summary>
        <div className="mt-4 space-y-2 text-sm">
          {transcript.map((t, i) => (
            <p key={i}><span className="text-slate-500">{t.role === "user" ? "You" : "Interviewer"}: </span>{t.text}</p>
          ))}
        </div>
      </details>
    </div>
  );
}
