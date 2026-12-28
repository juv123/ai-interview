export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 sm:px-6 md:ml-64 md:px-8" aria-label="Loading dashboard">
      <div className="mx-auto max-w-[1600px] animate-pulse">
        <div className="h-7 w-52 rounded bg-slate-800" />
        <div className="mt-3 h-4 w-80 max-w-full rounded bg-slate-800" />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-32 rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="h-4 w-24 rounded bg-slate-800" />
              <div className="mt-4 h-8 w-20 rounded bg-slate-800" />
            </div>
          ))}
        </div>
        <div className="mt-8 h-64 rounded-xl border border-slate-800 bg-slate-900" />
      </div>
    </div>
  );
}
