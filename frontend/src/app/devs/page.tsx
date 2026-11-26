"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import DevCard from "@/components/DevCard";
import { Empty, ErrorBox, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import type { DeveloperCard } from "@/lib/types";

function Browse() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [q, setQ] = useState(params.get("q") ?? "");
  const [skill, setSkill] = useState(params.get("skill") ?? "");
  const [maxRate, setMaxRate] = useState(params.get("max_rate") ?? "");
  const [sort, setSort] = useState(params.get("sort") ?? "rating");
  const queryString = params.toString();

  // Results are tagged with the query they belong to, so a stale result shows as "loading".
  const [result, setResult] = useState<{ qs: string; devs?: DeveloperCard[]; error?: string } | null>(null);
  const fresh = result?.qs === queryString ? result : null;
  const devs = fresh?.devs ?? null;
  const error = fresh?.error ?? "";

  useEffect(() => {
    api<DeveloperCard[]>(`/developers?${queryString}`)
      .then((d) => setResult({ qs: queryString, devs: d }))
      .catch((e) => setResult({ qs: queryString, error: e.message }));
  }, [queryString]);

  const apply = (e?: React.FormEvent, overrides: Record<string, string> = {}) => {
    e?.preventDefault();
    const next = new URLSearchParams();
    const values = { q, skill, max_rate: maxRate, sort, ...overrides };
    Object.entries(values).forEach(([k, v]) => v && !(k === "sort" && v === "rating") && next.set(k, v));
    router.push(`${pathname}${next.size ? `?${next}` : ""}`);
  };

  const clear = () => {
    setQ("");
    setSkill("");
    setMaxRate("");
    setSort("rating");
    router.push(pathname);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-bold">Find developers</h1>
      <p className="mt-1 text-ink-soft">Search by name, skill or speciality.</p>

      <form onSubmit={apply} className="card mt-6 grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <input className="input" placeholder="Search name, title, bio…" value={q} onChange={(e) => setQ(e.target.value)} />
        <input className="input" placeholder="Skill (e.g. react)" value={skill} onChange={(e) => setSkill(e.target.value)} />
        <input className="input" type="number" min={0} placeholder="Max $/hr" value={maxRate} onChange={(e) => setMaxRate(e.target.value)} />
        <select
          className="input"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            apply(undefined, { sort: e.target.value });
          }}
        >
          <option value="rating">Top rated</option>
          <option value="rate_low">Lowest rate</option>
          <option value="rate_high">Highest rate</option>
          <option value="newest">Newest</option>
        </select>
        <button className="btn-primary">Search</button>
      </form>

      <div className="mt-6 flex items-center justify-between text-sm text-ink-soft">
        <span>{devs ? `${devs.length} developer${devs.length === 1 ? "" : "s"} found` : " "}</span>
        {queryString && (
          <button onClick={clear} className="font-semibold text-honey-deep hover:underline">
            Clear filters
          </button>
        )}
      </div>

      <div className="mt-4">
        {error ? (
          <ErrorBox message={error} />
        ) : devs === null ? (
          <Spinner />
        ) : devs.length === 0 ? (
          <Empty title="No developers match" text="Try a different skill or remove some filters." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {devs.map((d) => (
              <DevCard key={d.id} dev={d} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DevsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Browse />
    </Suspense>
  );
}
