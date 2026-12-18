import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { chat, explain } from "@/lib/llm";
import type { Turn } from "@/lib/types";

export const maxDuration = 30;
const TOTAL_ASSISTANT_TURNS = 7; // greeting + 6 questions, then a closing message

async function handle(req: Request) {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { messages = [], role = "the role", interviewType = "Technical", name = "the candidate" } =
    (await req.json()) as { messages: Turn[]; role: string; interviewType: string; name: string };

  const asked = messages.filter((m) => m.role === "assistant").length;
  const wrapUp = asked >= TOTAL_ASSISTANT_TURNS;

  const system = `You are a professional interviewer running a ${interviewType} interview for the ${role} role. The candidate is ${name}.
Rules:
- Ask exactly one question at a time. Keep every turn under 40 words, in plain spoken English (no lists, no markdown).
- If the last answer was vague or short, ask one specific follow-up before moving on.
- If it was strong, acknowledge it in a few words and move to a new relevant topic.
- Never give feedback, scores or model answers during the interview.
${wrapUp ? "- The interview is over now. Thank the candidate warmly in one or two sentences and say it is finished. Do not ask a question." : ""}`;

  try {
    const res = await chat({
      temperature: 0.6,
      max_tokens: 1000,
      messages: [
        { role: "system", content: system },
        ...messages.slice(-24).map((m) => ({ role: m.role, content: m.text })),
      ],
    });
    const reply = res.choices[0]?.message?.content?.trim();
    if (!reply) throw new Error("Empty reply");
    return NextResponse.json({ reply, done: wrapUp });
  } catch (e) {
    console.error("LLM error", e);
    return NextResponse.json({ error: `AI interviewer failed: ${explain(e)}` }, { status: 502 });
  }
}

export async function POST(req: Request) {
  try {
    return await handle(req);
  } catch (e: any) {
    console.error("Interview route crashed", e);
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}