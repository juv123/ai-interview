import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  chat: vi.fn(),
  explain: vi.fn((error: unknown) => error instanceof Error ? error.message : "LLM error"),
  createServerSupabase: vi.fn(),
}));

vi.mock("@/lib/llm", () => ({
  chat: mocks.chat,
  explain: mocks.explain,
}));

vi.mock("@/lib/supabase-server", () => ({
  createServerSupabase: mocks.createServerSupabase,
}));

import { POST as interviewPost } from "../app/api/interview/route";
import { POST as feedbackPost } from "../app/api/feedback/route";

function request(body: unknown) {
  return new Request("http://localhost", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("interview API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requires authentication", async () => {
    mocks.createServerSupabase.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
    });

    const response = await interviewPost(request({}));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Not signed in" });
  });

  it("returns an interviewer reply", async () => {
    mocks.createServerSupabase.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }) },
    });
    mocks.chat.mockResolvedValue({
      choices: [{ message: { content: "Tell me about a challenging project." } }],
    });

    const response = await interviewPost(request({
      messages: [{ role: "user", text: "I built an interview platform." }],
      role: "Software Engineer",
      interviewType: "Technical",
      name: "Alex",
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      reply: "Tell me about a challenging project.",
      done: false,
    });
  });
});

describe("feedback API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects malformed JSON", async () => {
    mocks.createServerSupabase.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }) },
    });
    const response = await feedbackPost(new Request("http://localhost", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{",
    }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid request" });
  });

  it("rejects an interview that is too short", async () => {
    mocks.createServerSupabase.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }) },
    });

    const response = await feedbackPost(request({
      transcript: [{ role: "user", text: "Short" }],
    }));

    expect(response.status).toBe(400);
  });

  it("generates feedback and saves a session", async () => {
    const single = vi.fn().mockResolvedValue({ data: { id: "session-1" }, error: null });
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    mocks.createServerSupabase.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }) },
      from: vi.fn(() => ({ insert })),
    });
    mocks.chat.mockResolvedValue({
      choices: [{ message: { content: JSON.stringify({
        overall_score: 82,
        summary: "Strong and structured.",
        category_scores: { communication: 80, technical_depth: 85, structure: 82, confidence: 81 },
        strengths: ["Clear explanation"],
        improvements: ["Add trade-offs"],
        question_feedback: [],
        next_steps: ["Practice system design"],
      }) } }],
    });

    const response = await feedbackPost(request({
      transcript: [
        { role: "assistant", text: "Describe your most challenging project." },
        { role: "user", text: "I led a migration that improved reliability and reduced deployment time significantly." },
        { role: "assistant", text: "What trade-offs did you consider?" },
        { role: "user", text: "We considered consistency, delivery speed, team ownership, and operational complexity." },
      ],
      interviewType: "Technical",
      role: "Software Engineer",
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "session-1" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      user_id: "user-1",
      score: 82,
      role: "Software Engineer",
    }));
  });
});
