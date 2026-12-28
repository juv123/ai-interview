"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import SignOutButton from "./SignOutButton";

type Session = {
  id: string;
  title: string | null;
  interview_type: string | null;
  score: number | null;
  status: string | null;
  created_at: string;
};

type Props = { name: string; sessions: Session[]; children: ReactNode };

function Icon({ name, className = "h-5 w-5" }: { name: "grid" | "plus" | "chart" | "menu" | "chevron" | "clock" | "target" | "trophy"; className?: string }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    chart: <><path d="M4 19V9" /><path d="M10 19V5" /><path d="M16 19v-7" /><path d="M22 19H2" /></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
    trophy: <><path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" /><path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>{paths[name]}</svg>;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function statusClasses(status?: string | null) {
  const normalized = status?.toLowerCase();
  if (normalized === "completed" || normalized === "complete") return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
  if (normalized === "in_progress" || normalized === "in progress") return "border-blue-400/20 bg-blue-400/10 text-blue-300";
  return "border-slate-600 bg-slate-800 text-slate-300";
}

export default function DashboardShell({ name, sessions, children }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const setupHref = `/interview/setup?name=${encodeURIComponent(name)}`;
  const scored = sessions.filter((session) => typeof session.score === "number");
  const average = scored.length ? Math.round(scored.reduce((sum, session) => sum + (session.score ?? 0), 0) / scored.length) : 0;
  const best = scored.length ? Math.max(...scored.map((session) => session.score ?? 0)) : 0;
  const completed = sessions.filter((session) => ["completed", "complete"].includes(session.status?.toLowerCase() ?? "")).length;

  const nav = (
    <nav className="mt-6 space-y-1" aria-label="Primary navigation">
      <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex h-11 items-center gap-3 rounded-lg bg-blue-500/15 px-3 text-sm font-medium text-blue-300">
        <Icon name="grid" />{(!collapsed || mobileOpen) && <span>Dashboard</span>}
      </Link>
      <Link href={setupHref} onClick={() => setMobileOpen(false)} className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white">
        <Icon name="plus" />{(!collapsed || mobileOpen) && <span>New interview</span>}
      </Link>
    </nav>
  );

  const sidebar = (mobile = false) => (
    <div className="flex h-full flex-col">
      <div className={`flex h-16 items-center ${collapsed && !mobile ? "justify-center px-2" : "px-4"}`}>
        <Link href="/dashboard" className="flex items-center gap-3" aria-label="AI Interview home">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-600 text-sm font-bold text-white">AI</span>
          {(!collapsed || mobile) && <span className="font-semibold tracking-tight text-white">Interview Coach</span>}
        </Link>
      </div>
      {nav}
      <div className="mt-auto border-t border-slate-800 p-3">
        <div className={`flex items-center ${collapsed && !mobile ? "justify-center" : "gap-3"} rounded-lg px-2 py-2`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-800 text-xs font-semibold text-slate-200">{name.slice(0, 2).toUpperCase()}</span>
          {(!collapsed || mobile) && <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{name}</p><SignOutButton /></div>}
        </div>
      </div>
    </div>
  );

  const kpis = [
    { label: "Total interviews", value: sessions.length, detail: "All time", icon: "clock" as const },
    { label: "Average score", value: `${average}/100`, detail: scored.length ? "Scored attempts" : "No scores yet", icon: "chart" as const },
    { label: "Best score", value: `${best}/100`, detail: "Personal best", icon: "trophy" as const },
    { label: "Completed", value: completed, detail: "All time", icon: "target" as const },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {mobileOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/70 md:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 transform border-r border-slate-800 bg-slate-950 transition-transform md:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>{sidebar(true)}</aside>
      <aside className={`fixed inset-y-0 left-0 hidden border-r border-slate-800 bg-slate-950 transition-[width] md:block ${collapsed ? "w-[76px]" : "w-64"}`}>{sidebar()}</aside>

      <div className={`min-w-0 transition-[margin] ${collapsed ? "md:ml-[76px]" : "md:ml-64"}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/90 bg-slate-950/90 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-2">
            <button onClick={() => setMobileOpen(true)} className="grid h-10 w-10 place-items-center rounded-lg text-slate-300 hover:bg-slate-800 md:hidden" aria-label="Open navigation"><Icon name="menu" /></button>
            <button onClick={() => setCollapsed((value) => !value)} className="hidden h-10 w-10 place-items-center rounded-lg text-slate-400 hover:bg-slate-800 md:grid" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}><span className={collapsed ? "" : "rotate-180"}><Icon name="chevron" /></span></button>
            <span className="text-sm font-medium text-slate-300">Dashboard</span>
          </div>
          <Link href={setupHref} className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:px-4"><Icon name="plus" className="h-4 w-4" /><span className="hidden sm:inline">New interview</span></Link>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 md:px-8 md:py-8">
          {children}
          <section aria-labelledby="overview-heading" className="mt-8">
            <div className="mb-4"><h2 id="overview-heading" className="text-lg font-semibold text-white">Overview</h2><p className="mt-1 text-sm text-slate-400">Your interview performance at a glance.</p></div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {kpis.map((kpi) => (
                <article key={kpi.label} className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3"><div><p className="text-sm text-slate-400">{kpi.label}</p><p className="mt-2 text-3xl font-bold tracking-tight text-white">{kpi.value}</p></div><span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-500/10 text-blue-400"><Icon name={kpi.icon} /></span></div>
                  <p className="mt-4 text-xs font-medium text-slate-500">{kpi.detail}</p>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="sessions-heading" className="mt-8">
            <div className="mb-4 flex items-end justify-between gap-3"><div><h2 id="sessions-heading" className="text-lg font-semibold text-white">Recent interviews</h2><p className="mt-1 text-sm text-slate-400">Review sessions and open detailed feedback.</p></div><span className="text-xs text-slate-500">{sessions.length} total</span></div>
            {sessions.length ? (
              <>
                <div className="hidden overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 md:block"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3.5 font-medium">Interview</th><th className="px-5 py-3.5 font-medium">Type</th><th className="px-5 py-3.5 font-medium">Status</th><th className="px-5 py-3.5 font-medium">Date</th><th className="px-5 py-3.5 text-right font-medium">Score</th></tr></thead>
                  <tbody className="divide-y divide-slate-800">{sessions.map((session) => (
                    <tr key={session.id} className="group transition hover:bg-slate-800/60">
                      <td className="px-5 py-4"><Link href={`/feedback/${session.id}`} className="font-medium text-slate-100 hover:text-blue-400">{session.title || "Untitled interview"}</Link></td>
                      <td className="px-5 py-4 text-slate-400">{session.interview_type || "General"}</td>
                      <td className="px-5 py-4"><span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusClasses(session.status)}`}>{session.status?.replace("_", " ") || "Unknown"}</span></td>
                      <td className="px-5 py-4 text-slate-400">{formatDate(session.created_at)}</td><td className="px-5 py-4 text-right font-semibold text-white">{session.score != null ? `${session.score}/100` : "—"}</td>
                    </tr>
                  ))}</tbody>
                </table></div></div>
                <div className="grid gap-3 md:hidden">{sessions.map((session) => (
                  <Link key={session.id} href={`/feedback/${session.id}`} className="rounded-xl border border-slate-800 bg-slate-900 p-4 transition hover:border-slate-700">
                    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate font-semibold text-white">{session.title || "Untitled interview"}</h3><p className="mt-1 text-xs text-slate-500">{formatDate(session.created_at)}</p></div><span className="shrink-0 text-lg font-bold text-white">{session.score != null ? session.score : "—"}</span></div>
                    <div className="mt-4 flex items-center justify-between gap-2"><span className="truncate text-xs text-slate-400">{session.interview_type || "General"}</span><span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusClasses(session.status)}`}>{session.status?.replace("_", " ") || "Unknown"}</span></div>
                  </Link>
                ))}</div>
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-5 py-12 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-800 text-slate-400"><Icon name="plus" /></span><h3 className="mt-4 font-semibold text-white">No interviews yet</h3><p className="mt-1 text-sm text-slate-400">Start your first interview to build your performance history.</p><Link href={setupHref} className="mt-5 inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-500">Start an interview</Link></div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
