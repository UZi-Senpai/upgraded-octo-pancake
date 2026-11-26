"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import ChatBox from "@/components/ChatBox";
import { StarInput, Stars } from "@/components/StarRating";
import StatusBadge from "@/components/StatusBadge";
import { Empty, ErrorBox, Protected, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { longDate, money } from "@/lib/format";
import type { Job, JobStatus, Review } from "@/lib/types";

const ACTIONS: Record<string, { label: string; cls: string; confirm?: string }> = {
  accepted: { label: "Accept job", cls: "btn-primary" },
  rejected: { label: "Decline", cls: "btn-ghost", confirm: "Decline this request?" },
  completed: { label: "Mark as completed", cls: "btn-primary", confirm: "Confirm the work is done? You'll be able to leave a review." },
  cancelled: { label: "Cancel job", cls: "btn-ghost", confirm: "Cancel this job?" },
};

const TIMELINE: JobStatus[] = ["pending", "accepted", "completed"];

function ReviewForm({ job, onDone }: { job: Job; onDone: (r: Review) => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError("Please choose a star rating.");
    setBusy(true);
    try {
      onDone(await api<Review>(`/jobs/${job.id}/review`, { method: "POST", body: { rating, comment } }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form id="review" onSubmit={submit} className="card space-y-4 border-honey bg-honey-soft/50 p-6">
      <div>
        <h2 className="text-lg font-semibold">Rate {job.developer.name.split(" ")[0]}&apos;s work</h2>
        <p className="text-sm text-ink-soft">Your review appears on their public profile.</p>
      </div>
      {error && <ErrorBox message={error} />}
      <StarInput value={rating} onChange={setRating} />
      <textarea className="input min-h-24" placeholder="How was working with them? (optional)" value={comment} maxLength={2000} onChange={(e) => setComment(e.target.value)} />
      <button className="btn-honey" disabled={busy}>
        {busy ? "Submitting…" : "Submit review"}
      </button>
    </form>
  );
}

function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Job>(`/jobs/${id}`)
      .then(setJob)
      .catch((e) => setError(e.message));
  }, [id]);

  if (error)
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <Empty title="Job not found" text="It doesn't exist or you don't have access to it." action={{ href: "/dashboard", label: "Back to dashboard" }} />
      </div>
    );
  if (!job || !user) return <Spinner />;

  const act = async (status: string) => {
    const a = ACTIONS[status];
    if (a.confirm && !confirm(a.confirm)) return;
    setBusy(true);
    setActionError("");
    try {
      setJob(await api<Job>(`/jobs/${job.id}/status`, { method: "PATCH", body: { status } }));
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const isParticipant = user.id === job.client.id || user.id === job.developer.id;
  const closed = job.status === "rejected" || job.status === "cancelled";
  const step = TIMELINE.indexOf(job.status);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href={user.role === "admin" ? "/admin" : "/dashboard"} className="text-sm font-medium text-ink-soft hover:text-ink">
        ← Back
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-muted">JOB #{job.id} · created {longDate(job.created_at)}</p>
                <h1 className="mt-1 text-2xl font-bold">{job.title}</h1>
              </div>
              <StatusBadge status={job.status} />
            </div>

            {!closed && (
              <ol className="mt-6 grid grid-cols-3 gap-2">
                {["Requested", "In progress", "Completed"].map((label, i) => (
                  <li key={label}>
                    <div className={`h-1.5 rounded-full ${i <= step ? "bg-honey" : "bg-line"}`} />
                    <div className={`mt-1.5 text-xs font-medium ${i <= step ? "text-ink" : "text-muted"}`}>{label}</div>
                  </li>
                ))}
              </ol>
            )}

            <p className="mt-6 whitespace-pre-line text-ink-soft">{job.description}</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-paper p-3">
                <div className="text-xs text-muted">Budget</div>
                <div className="font-display text-xl font-bold">{money(job.budget)}</div>
              </div>
              {[
                ["Client", job.client, null],
                ["Developer", job.developer, `/devs/${job.developer.username}`],
              ].map(([label, u, href]) => {
                const person = u as Job["client"];
                const inner = (
                  <div className="flex items-center gap-2 rounded-lg bg-paper p-3">
                    <Avatar name={person.name} url={person.avatar_url} size={32} />
                    <div className="min-w-0">
                      <div className="text-xs text-muted">{label as string}</div>
                      <div className="truncate text-sm font-semibold">{person.name}</div>
                    </div>
                  </div>
                );
                return href ? <Link key={label as string} href={href as string} className="hover:opacity-80">{inner}</Link> : <div key={label as string}>{inner}</div>;
              })}
            </div>

            {actionError && <div className="mt-4"><ErrorBox message={actionError} /></div>}
            {job.actions.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-6">
                {job.actions.map((a) => (
                  <button key={a} disabled={busy} onClick={() => act(a)} className={ACTIONS[a].cls}>
                    {ACTIONS[a].label}
                  </button>
                ))}
              </div>
            )}
            {job.status === "pending" && user.id === job.client.id && (
              <p className="mt-4 text-sm text-muted">Waiting for {job.developer.name} to accept your request.</p>
            )}
          </div>

          {job.can_review && <ReviewForm job={job} onDone={(review) => setJob({ ...job, review, can_review: false })} />}

          {job.review && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold">Client review</h2>
              <div className="mt-2 flex items-center gap-2">
                <Stars value={job.review.rating} size={20} />
                <span className="font-semibold">{job.review.rating}/5</span>
              </div>
              {job.review.comment && <p className="mt-2 text-ink-soft">“{job.review.comment}”</p>}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <ChatBox jobId={job.id} me={user} canSend={isParticipant && !closed} />
          {!isParticipant && <p className="mt-2 text-center text-xs text-muted">Viewing as admin (read-only)</p>}
        </div>
      </div>
    </div>
  );
}

export default function JobPage() {
  return (
    <Protected>
      <JobDetail />
    </Protected>
  );
}
