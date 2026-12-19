import { describe, it, expect } from "vitest";
import { clamp, normalize } from "../lib/feedback";
//for testing
describe("clamp", () => {
  it("keeps scores between 0 and 100", () => {
    expect(clamp(150)).toBe(100);
    expect(clamp(-20)).toBe(0);
    expect(clamp(72.6)).toBe(73);
  });
  it("turns bad values into 0", () => {
    expect(clamp("abc")).toBe(0);
    expect(clamp(undefined)).toBe(0);
  });
});

describe("normalize", () => {
  it("fills safe defaults when the AI returns an empty object", () => {
    const f = normalize({});
    expect(f.overall_score).toBe(0);
    expect(f.summary).toBe("");
    expect(f.category_scores).toEqual({ communication: 0, technical_depth: 0, structure: 0, confidence: 0 });
    expect(f.strengths).toEqual([]);
    expect(f.question_feedback).toEqual([]);
  });

  it("handles null input without crashing", () => {
    expect(() => normalize(null)).not.toThrow();
  });

  it("forces lists to be arrays of strings", () => {
    const f = normalize({ strengths: "not a list", improvements: [1, "clear examples", ""] });
    expect(f.strengths).toEqual([]);
    expect(f.improvements).toEqual(["1", "clear examples"]);
  });

  it("keeps valid feedback and clamps its scores", () => {
    const f = normalize({
      overall_score: 140,
      summary: "Good",
      category_scores: { communication: 80, technical_depth: -5, structure: 60, confidence: "x" },
      question_feedback: [{ question: "Q1", answer_summary: "A1", feedback: "F1", better_answer: "B1" }],
    });
    expect(f.overall_score).toBe(100);
    expect(f.category_scores.technical_depth).toBe(0);
    expect(f.category_scores.confidence).toBe(0);
    expect(f.question_feedback[0].question).toBe("Q1");
  });
});