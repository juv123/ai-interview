export type Turn = { role: "assistant" | "user"; text: string };

export type Feedback = {
  overall_score: number;
  summary: string;
  category_scores: {
    communication: number;
    technical_depth: number;
    structure: number;
    confidence: number;
  };
  strengths: string[];
  improvements: string[];
  question_feedback: {
    question: string;
    answer_summary: string;
    feedback: string;
    better_answer: string;
  }[];
  next_steps: string[];
};
