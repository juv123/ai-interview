import type { Feedback } from "./types";

// Cleans whatever the AI returns so the UI never crashes on a malformed answer.
export const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const strs = (a: unknown) => (Array.isArray(a) ? a.map(String).filter(Boolean) : []);

export function normalize(raw: any): Feedback {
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