"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";

const TYPES = ["Technical", "Behavioral", "System design", "HR"];

export default function InterviewSetup() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [type, setType] = useState(TYPES[0]);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      setName(data.user?.user_metadata?.full_name || "");
    });
  }, []);

  function start(e: React.FormEvent) {
    e.preventDefault();
    sessionStorage.setItem("userProfile", JSON.stringify({ name, role }));
    sessionStorage.setItem("interviewType", type);
    router.push("/interview/room");
  }

  return (
    <div className="flex justify-center items-center min-h-screen p-4">
      <form onSubmit={start} className="w-full max-w-md space-y-4 p-8 bg-slate-900 rounded-xl border border-slate-800">
        <h1 className="text-2xl font-semibold">Set up your interview</h1>
        <label className="block text-sm text-slate-400">Your name
          <input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="block text-sm text-slate-400">Role you're applying for
          <input className="mt-1" placeholder="e.g. Frontend Developer" value={role} onChange={(e) => setRole(e.target.value)} required />
        </label>
        <label className="block text-sm text-slate-400">Interview type
          <select className="mt-1" value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <p className="text-xs text-slate-500">Your browser will ask for microphone access. Use headphones to avoid echo.</p>
        <button className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium">Begin interview</button>
      </form>
    </div>
  );
}
