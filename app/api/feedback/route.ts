import { NextResponse } from "next/server";
import { chat, explain } from "@/lib/llm";
import { createServerSupabase } from "@/lib/supabase-server";
import type { Feedback, Turn } from "@/lib/types";

export const maxDuration = 60;

const SHAPE = `Return ONLY a JSON object with exactly this shape:
{
  "overall_score": 0-100 integer,
  "summary": "2-3 sentence overview",
  "category_scores": { "communication": 0-100, "technical_depth": 0-100, "structure": 0-100, "confidence": 0-100 },
  "strengths": ["..."],
  "improvements": ["..."],
  "question_feedback": [ { "question": "...", "answer_summary": "...", "feedback": "...", "better_answer": "..." } ],
  "next_steps": ["..."]
}`;

const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const strs = (a: unknown) => (Array.isArray(a) ? a.map(String).filter(Boolean) : []);

function normalize(raw: any): Feedback {
  const c = raw?.category_scores ?? {};
  return {
    overall_score: clamp(raw?.overall_score),
    summary: String(raw?.summary ?? ""),
    category_scores: {
      communication: clamp(c.communication),
      technical_depth: clamp(c.technical_depth),
      structure: clamp(c.structure),
      confidence: clamp(c.confidence),
    },
    strengths: strs(raw?.strengths),
    improvements: strs(raw?.improvements),
    question_feedback: (Array.isArray(raw?.question_feedback) ? raw.question_feedback : []).map((q: any) => ({
      question: String(q?.question ?? ""),
      answer_summary: String(q?.answer_summary ?? ""),
      feedback: String(q?.feedback ?? ""),
      better_answer: String(q?.better_answer ?? ""),
    })),
    next_steps: strs(raw?.next_steps),
  };
}

const SYSTEM = `You are an expert interview coach evaluating a mock interview transcript.
Judge ONLY what the candidate actually said. Never invent answers or praise things that are not in the transcript.
Scoring guide: 90+ exceptional, 75-89 strong, 60-74 adequate with gaps, 40-59 weak, below 40 very poor or mostly missing answers.
Be specific: quote or reference the candidate's own words. Be direct but constructive.
- strengths: 2-4 items. improvements: 2-4 items, each actionable.
- question_feedback: one entry per interviewer question that the candidate answered; better_answer is a concise model answer (2-4 sentences) the candidate could give.
- next_steps: 3 concrete practice actions.
If the candidate gave very short or off-topic answers, score low and say so plainly.

${SHAPE}`;

async function handle(req: Request) {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let body: { transcript?: Turn[]; interviewType?: string; role?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const transcript = (body.transcript ?? []).filter((t) => t?.text && (t.role === "user" || t.role === "assistant"));
  const interviewType = body.interviewType || "Technical";
  const role = body.role || "Candidate";

  const userWords = transcript.filter((t) => t.role === "user").map((t) => t.text).join(" ").length;
  if (transcript.filter((t) => t.role === "user").length < 2 || userWords < 20) {
    return NextResponse.json({ error: "The interview was too short to evaluate. Answer at least two questions and try again." }, { status: 400 });
  }

  const formatted = transcript.map((t) => `${t.role === "user" ? "Candidate" : "Interviewer"}: ${t.text}`).join("\n");

  let feedback: Feedback;
  try {
    const completion = await chat({
      temperature: 0.3,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Interview type: ${interviewType}\nRole: ${role}\n\nTranscript:\n${formatted}` },
      ],
      response_format: { type: "json_object" },
    });
    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("Empty response from the model");
    feedback = normalize(JSON.parse(content));
  } catch (e: any) {
    console.error("LLM error", e);
    return NextResponse.json({ error: `Feedback generation failed: ${explain(e)}` }, { status: 502 });
  }

  const { data, error } = await supabase
    .from("sessions")
    .insert({
      user_id: user.id,
      title: `${interviewType} interview – ${role}`,
      interview_type: interviewType,
      role,
      score: feedback.overall_score,
      transcript,
      feedback,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Supabase insert error", error);
    return NextResponse.json({ error: "Could not save your session. Did you run supabase/schema.sql?" }, { status: 500 });
  }

  return NextResponse.json({ id: data.id });
}

export async function POST(req: Request) {
  try {
    return await handle(req);
  } catch (e: any) {
    console.error("Feedback route crashed", e);
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}