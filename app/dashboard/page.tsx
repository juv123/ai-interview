import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import DashboardShell from "@/components/DashboardShell";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const supabase = createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: sessions } = await supabase
    .from("sessions")
    .select("id, title, interview_type, score, status, created_at")
    .order("created_at", { ascending: false });

  const metadata = user.user_metadata as Record<string, unknown> | undefined;
  const identityMetadata = (user.identities ?? [])
    .map((identity) => identity.identity_data)
    .filter((value): value is Record<string, unknown> => !!value);
  const name =
    [metadata?.full_name, metadata?.name, metadata?.display_name, ...identityMetadata.flatMap((value) => [value.full_name, value.name, value.display_name])]
      .find((value): value is string => typeof value === "string" && value.trim().length > 0)
      ?.trim() || user.email || "User";
  const dashboardSessions = (sessions ?? []).map((session) => ({
    id: session.id,
    title: session.title,
    interview_type: session.interview_type,
    score: session.score,
    status: session.status,
    created_at: session.created_at,
  }));

  return (
    <DashboardShell name={name} sessions={dashboardSessions}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-400">Overview</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">Welcome back, {name}</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">Track your interview practice and continue improving from your latest feedback.</p>
        </div>
      </div>
    </DashboardShell>
  );
}
