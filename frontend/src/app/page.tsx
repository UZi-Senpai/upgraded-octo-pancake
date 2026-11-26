"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import DevCard from "@/components/DevCard";
import { api } from "@/lib/api";
import type { DeveloperCard } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";

const POPULAR = ["react", "python", "nextjs", "flutter", "docker", "fastapi"];

const STEPS = [
  { n: "01", t: "Find your dev", d: "Search by skill, rate and rating. Read real reviews from past clients." },
  { n: "02", t: "Send a hire request", d: "Describe the job and your budget. The developer accepts or declines." },
  { n: "03", t: "Chat & collaborate", d: "Every job has its own chat thread to share updates and files." },
  { n: "04", t: "Complete & rate", d: "Mark the job done and leave a review to help the community." },
];

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [devs, setDevs] = useState<DeveloperCard[] | null>(null);

  useEffect(() => {
    api<DeveloperCard[]>("/developers?sort=rating&limit=6")
      .then(setDevs)
      .catch(() => setDevs([]));
  }, []);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/devs${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <>
      <section className="honeycomb text-paper">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-[1.3fr_1fr] md:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-honey/30 bg-honey/10 px-3 py-1 font-mono text-xs text-honey">
              <span className="h-1.5 w-1.5 rounded-full bg-honey" /> the marketplace for developers
            </span>
            <h1 className="mt-6 text-5xl font-bold leading-[1.05] md:text-6xl">
              Hire developers who <span className="text-honey">ship.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-paper/70">
              DevHive connects clients with skilled, reviewed developers. Post a job, chat, get it built and rate the work.
            </p>

            <form onSubmit={search} className="mt-8 flex max-w-lg gap-2 rounded-xl bg-paper p-1.5">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Try “react”, “python” or “mobile”"
                className="min-w-0 flex-1 bg-transparent px-3 text-ink outline-none placeholder:text-muted"
              />
              <button className="btn-honey">Search</button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2">
              {POPULAR.map((s) => (
                <Link
                  key={s}
                  href={`/devs?skill=${s}`}
                  className="rounded-md border border-paper/15 px-2.5 py-1 font-mono text-xs text-paper/70 hover:border-honey hover:text-honey"
                >
                  {s}
                </Link>
              ))}
            </div>
          </div>

          <div className="hidden items-center justify-center md:flex">
            <div className="relative" style={{ width: 328, height: 344 }}>
              {(
                [
                  [100, 0, "bg-honey", "</>"],
                  [0, 58, "bg-paper/10", "API"],
                  [200, 58, "bg-paper/10", "UI"],
                  [100, 116, "bg-honey/80", "★ 5.0"],
                  [0, 174, "bg-paper/5", ""],
                  [200, 174, "bg-paper/10", "DB"],
                  [100, 232, "bg-paper/5", ""],
                ] as const
              ).map(([x, y, bg, label], i) => (
                <div
                  key={i}
                  style={{ left: x, top: y }}
                  className={`hex absolute flex h-28 w-32 items-center justify-center font-mono text-lg font-bold ${bg} ${
                    bg.startsWith("bg-honey") ? "text-ink" : "text-paper/60"
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Top-rated developers</h2>
            <p className="mt-1 text-ink-soft">Ranked by client reviews.</p>
          </div>
          <Link href="/devs" className="text-sm font-semibold text-honey-deep hover:underline">
            Browse all →
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {devs === null
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="card h-56 animate-pulse" />)
            : devs.map((d) => <DevCard key={d.id} dev={d} />)}
        </div>
        {devs?.length === 0 && (
          <p className="mt-6 text-center text-ink-soft">No developers yet, or the API server isn&apos;t running.</p>
        )}
      </section>

      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-3xl font-bold">How DevHive works</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n}>
                <span className="font-mono text-sm font-bold text-honey-deep">{s.n}</span>
                <h3 className="mt-2 text-lg font-semibold">{s.t}</h3>
                <p className="mt-1 text-sm text-ink-soft">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {!user && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card p-8">
              <h3 className="text-2xl font-bold">Are you a developer?</h3>
              <p className="mt-2 text-ink-soft">Build your profile, get hired and grow your reputation with every review.</p>
              <Link href="/signup?role=developer" className="btn-primary mt-6">
                Join as a developer
              </Link>
            </div>
            <div className="card border-honey bg-honey-soft p-8">
              <h3 className="text-2xl font-bold">Need something built?</h3>
              <p className="mt-2 text-ink-soft">Find the right developer for your project in minutes.</p>
              <Link href="/signup?role=client" className="btn-honey mt-6">
                Join as a client
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
