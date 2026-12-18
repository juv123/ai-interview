import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import SignOutButton from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: sessions } = await supabase
    .from("sessions")
    .select("id, title, interview_type, score, status, created_at")
    .order("created_at", { ascending: false });

  const name = user.user_metadata?.full_name || user.email;

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-slate-400 mt-1">Signed in as {name}</p>
        </div>
        <SignOutButton />
      </div>

      <Link href="/interview/setup" className="inline-block px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium mb-8">
        Start new interview
      </Link>

      {sessions && sessions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sessions.map((s) => (
            <Link key={s.id} href={`/feedback/${s.id}`} className="p-5 bg-slate-900 rounded-xl border border-slate-800 hover:border-blue-500">
              <h3 className="font-semibold">{s.title}</h3>
              <p className="text-sm text-slate-400 mt-1">{new Date(s.created_at).toLocaleDateString()}</p>
              <div className="flex justify-between items-center mt-4">
                <span className="px-3 py-1 bg-slate-800 rounded-full text-xs">{s.interview_type}</span>
                {s.score != null && <span className="text-lg font-semibold">{s.score}/100</span>}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-slate-500">No interviews yet. Start your first one to get feedback.</p>
      )}
    </div>
  );
}
