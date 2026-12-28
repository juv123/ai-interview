"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

const TYPES = ["Technical", "Behavioral", "System design", "HR"];
const ROLES = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Software Engineer",
  "DevOps Engineer",
  "Site Reliability Engineer",
  "Data Engineer",
  "Data Scientist",
  "Machine Learning Engineer",
  "Mobile Developer",
  "QA Engineer",
  "Product Manager",
  "Project Manager",
  "UX/UI Designer",
  "Business Analyst",
  "Solutions Architect",
  "Cloud Engineer",
  "Cybersecurity Engineer",
  "Database Administrator",
  "Technical Support Engineer",
];

export default function InterviewSetup() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [role, setRole] = useState("");
  const [type, setType] = useState(TYPES[0]);

  useEffect(() => {
    const passedName = new URLSearchParams(window.location.search).get("name")?.trim() || "";
    createClient().auth.getUser().then(({ data }) => {
      const user = data.user;
      if (user) {
        const metadata = user.user_metadata as Record<string, unknown>;
        const identityMetadata = (user.identities ?? [])
          .map((identity) => identity.identity_data)
          .filter((value): value is Record<string, unknown> => !!value);
        const metadataName =
          [metadata.full_name, metadata.name, metadata.display_name, ...identityMetadata.flatMap((value) => [value.full_name, value.name, value.display_name])]
            .find((value): value is string => typeof value === "string" && value.trim().length > 0)
            ?.trim() || "";
        setName(metadataName || passedName || user.email || "User");
        setIsAuthenticated(true);
      } else {
        setName(passedName);
        setIsAuthenticated(false);
      }
    });
  }, []);

  function start(e: React.FormEvent) {
    e.preventDefault();
    sessionStorage.setItem("userProfile", JSON.stringify({ name, role }));
    sessionStorage.setItem("interviewType", type);
    router.push("/interview/room");
  }

  return (
    <div className="min-h-screen p-4">
      <Link href="/dashboard" className="inline-flex items-center text-sm text-slate-400 hover:text-slate-200">← Back to dashboard</Link>
      <div className="flex justify-center pt-8">
      <form onSubmit={start} className="w-full max-w-md space-y-4 p-8 bg-slate-900 rounded-xl border border-slate-800">
        <h1 className="text-2xl font-semibold">Set up your interview</h1>
        <label className="block text-sm text-slate-400">Your name
          <input
            className="mt-1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
            readOnly={isAuthenticated === true}
            disabled={isAuthenticated === null}
          />
        </label>
        <label className="block text-sm text-slate-400">Role you're applying for
          <select className="mt-1" value={role} onChange={(e) => setRole(e.target.value)} required>
            <option value="" disabled>Select a role</option>
            {ROLES.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <label className="block text-sm text-slate-400">Interview type
          <select className="mt-1" value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <p className="text-xs text-slate-500">Your browser will ask for microphone access. Use headphones to avoid echo.</p>
        <button disabled={isAuthenticated === null} className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:cursor-wait disabled:opacity-50 rounded-lg font-medium">Begin interview</button>
      </form>
      </div>
    </div>
  );
}
