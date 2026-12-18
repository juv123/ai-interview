import OpenAI from "openai";
import type { ChatCompletionCreateParamsNonStreaming } from "openai/resources/chat/completions";

// Groq has a free tier and speaks the OpenAI API format.
// Groq retires models often, so we try several and finally ask Groq which ones exist.
export const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const FALLBACKS = ["openai/gpt-oss-20b", "qwen/qwen3.6-27b"];
const SKIP = /whisper|tts|orpheus|guard|safeguard|compound|embed|moderation/i;

let discovered: string[] | null = null;

export function llm() {
  const key = (process.env.GROQ_API_KEY || "").trim().replace(/^["']|["']$/g, "");
  if (!key) throw new Error("GROQ_API_KEY is missing. Add it to .env.local and restart npm run dev.");
  return new OpenAI({ apiKey: key, baseURL: "https://api.groq.com/openai/v1" });
}

// Turns any LLM failure into a short readable reason
export function explain(e: any): string {
  const status = e?.status;
  const msg = e?.error?.message || e?.message || "Unknown error";
  if (status === 401) return `Groq rejected the API key (401). Create a new key at console.groq.com/keys, paste it into .env.local without quotes, and restart npm run dev.`;
  if (status === 429) return `Groq rate limit reached (429). Wait a minute and try again.`;
  if (status === 404 || status === 400) return `Groq rejected the request (${status}): ${msg}`;
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|fetch failed|Connection error/i.test(msg)) return `Could not reach api.groq.com. Check your internet, DNS or VPN. (${msg})`;
  return `${status ? `(${status}) ` : ""}${msg}`;
}

async function discoverModels(client: OpenAI): Promise<string[]> {
  if (discovered) return discovered;
  const list = await client.models.list();
  const ids = list.data.map((m) => m.id).filter((id) => !SKIP.test(id));
  const rank = (id: string) => (/gpt-oss-120b/.test(id) ? 0 : /gpt-oss/.test(id) ? 1 : /llama/.test(id) ? 2 : /qwen/.test(id) ? 3 : 4);
  discovered = ids.sort((a, b) => rank(a) - rank(b));
  return discovered;
}

// Tries the main model, then fallbacks, then whatever Groq currently offers
export async function chat(params: Omit<ChatCompletionCreateParamsNonStreaming, "model">) {
  const client = llm();
  const tried = new Set<string>();
  let lastErr: any;

  const attempt = async (model: string) => {
    tried.add(model);
    const extra: any = /gpt-oss/.test(model) ? { reasoning_effort: "low" } : {};
    return client.chat.completions.create({ ...params, ...extra, model });
  };

  for (const model of [MODEL, ...FALLBACKS]) {
    try {
      return await attempt(model);
    } catch (e: any) {
      lastErr = e;
      if (e?.status !== 400 && e?.status !== 404) throw e; // key, rate limit, network: no point trying others
    }
  }
  try {
    for (const model of await discoverModels(client)) {
      if (tried.has(model)) continue;
      try {
        return await attempt(model);
      } catch (e: any) {
        lastErr = e;
        if (e?.status !== 400 && e?.status !== 404) throw e;
      }
    }
  } catch (e: any) {
    lastErr = lastErr ?? e;
  }
  throw lastErr;
}