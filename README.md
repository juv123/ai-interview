# AI Interview Platform
Next.js 14 + Supabase (auth/db) + Vapi (voice interview) + OpenAI (feedback).

## Setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in all 4 keys.
   - Vapi: use the **Public Key** (dashboard -> API keys). Add `http://localhost:3000` if your Vapi account has allowed domains.
3. Supabase: SQL Editor -> run `supabase/schema.sql`.
   For quick testing turn off Authentication -> Providers -> Email -> "Confirm email".
4. `npm run dev` -> http://localhost:3000

## Flow
login -> dashboard -> interview/setup -> interview/room (Vapi call)
-> POST /api/feedback (OpenAI scores transcript, saves to Supabase) -> /feedback/[id]
