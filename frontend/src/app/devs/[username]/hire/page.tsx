"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { RatingSummary } from "@/components/StarRating";
import { ErrorBox, Protected, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { DeveloperDetail, Job } from "@/lib/types";

function HireForm() {
  const { username } = useParams<{ username: string }>();
  const router = useRouter();
  const [dev, setDev] = useState<DeveloperDetail | null>(null);
  const [form, setForm] = useState({ title: "", description: "", budget: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<DeveloperDetail>(`/developers/${username}`)
      .then(setDev)
      .catch((e) => setError(e.message));
  }, [username]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const job = await api<Job>("/jobs", {
        method: "POST",
        body: { developer_username: username, title: form.title, description: form.description, budget: Number(form.budget) },
      });
      router.push(`/jobs/${job.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  if (!dev && !error) return <Spinner />;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href={`/devs/${username}`} className="text-sm font-medium text-ink-soft hover:text-ink">
        ← Back to profile
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Send a hire request</h1>

      {dev && (
        <div className="card mt-6 flex items-center gap-4 p-4">
          <Avatar name={dev.name} url={dev.avatar_url} size={52} hex />
          <div className="flex-1">
            <div className="font-semibold">{dev.name}</div>
            <div className="text-sm text-ink-soft">{dev.title}</div>
            <RatingSummary avg={dev.avg_rating} count={dev.review_count} />
          </div>
          <div className="text-right font-display text-xl font-bold">
            {money(dev.hourly_rate)}
            <span className="text-sm font-normal text-muted">/hr</span>
          </div>
        </div>
      )}

      <form onSubmit={submit} className="card mt-4 space-y-4 p-6">
        {error && <ErrorBox message={error} />}
        <div>
          <label className="label">Job title</label>
          <input className="input" required minLength={3} maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Build a portfolio website" />
        </div>
        <div>
          <label className="label">Describe the work</label>
          <textarea className="input min-h-36" required minLength={10} maxLength={5000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What do you need built? Include features, tech preferences and deadline." />
        </div>
        <div>
          <label className="label">Budget (USD)</label>
          <input className="input max-w-48" type="number" required min={1} step="any" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="500" />
          <p className="mt-1.5 text-xs text-muted">No payment is taken. The budget is shared with the developer so they can decide.</p>
        </div>
        <button className="btn-honey w-full" disabled={busy || !dev}>
          {busy ? "Sending…" : "Send hire request"}
        </button>
      </form>
    </div>
  );
}

export default function HirePage() {
  return (
    <Protected roles={["client"]}>
      <HireForm />
    </Protected>
  );
}
