"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import StatusBadge from "@/components/StatusBadge";
import { Empty, ErrorBox, Protected, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { money, timeAgo } from "@/lib/format";
import type { Job, JobStatus } from "@/lib/types";

const ACTION_LABEL: Record<string, { label: string; cls: string }> = {
  accepted: { label: "Accept", cls: "btn-primary" },
  rejected: { label: "Decline", cls: "btn-ghost" },
  completed: { label: "Mark complete", cls: "btn-primary" },
  cancelled: { label: "Cancel", cls: "btn-ghost" },
};

const TABS: { key: string; label: string; statuses: JobStatus[] }[] = [
  { key: "active", label: "Active", statuses: ["pending", "accepted"] },
  { key: "completed", label: "Completed", statuses: ["completed"] },
  { key: "closed", label: "Closed", statuses: ["rejected", "cancelled"] },
];

function JobRow({ job, asClient, onAction }: { job: Job; asClient: boolean; onAction: (job: Job, s: JobStatus) => void }) {
  const other = asClient ? job.developer : job.client;
  return (
    <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <Link href={`/jobs/${job.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar name={other.name} url={other.avatar_url} size={44} />
        <div className="min-w-0">
          <div className="truncate font-semibold hover:text-honey-deep">{job.title}</div>
          <div className="text-sm text-ink-soft">
            {asClient ? "Developer" : "Client"}: {other.name} · {money(job.budget)} · {timeAgo(job.updated_at)}
          </div>
        </div>
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={job.status} />
        {job.actions.map((a) => (
          <button key={a} onClick={() => onAction(job, a)} className={`${ACTION_LABEL[a].cls} py-1.5`}>
            {ACTION_LABEL[a].label}
          </button>
        ))}
        {job.can_review && (
          <Link href={`/jobs/${job.id}#review`} className="btn-honey py-1.5">
            Leave review
          </Link>
        )}
        <Link href={`/jobs/${job.id}`} className="btn-ghost py-1.5">
          Open
        </Link>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [tab, setTab] = useState("active");
  const [error, setError] = useState("");

  const isClient = user!.role === "client";

  const load = useCallback(() => {
    api<{ as_client: Job[]; as_developer: Job[] }>("/jobs/mine")
      .then((d) => setJobs(isClient ? d.as_client : d.as_developer))
      .catch((e) => setError(e.message));
  }, [isClient]);

  useEffect(load, [load]);

  const act = async (job: Job, status: JobStatus) => {
    if (status === "cancelled" && !confirm("Cancel this job?")) return;
    try {
      const updated = await api<Job>(`/jobs/${job.id}/status`, { method: "PATCH", body: { status } });
      setJobs((js) => js!.map((j) => (j.id === job.id ? updated : j)));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (user!.role === "admin")
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <Empty title="You're an admin" text="Admins manage the platform from the admin panel." action={{ href: "/admin", label: "Open admin panel" }} />
      </div>
    );

  const count = (statuses: JobStatus[]) => jobs?.filter((j) => statuses.includes(j.status)).length ?? 0;
  const current = TABS.find((t) => t.key === tab)!;
  const visible = jobs?.filter((j) => current.statuses.includes(j.status)) ?? [];
  const earnings = jobs?.filter((j) => j.status === "completed").reduce((s, j) => s + j.budget, 0) ?? 0;

  const stats = isClient
    ? [
        ["Pending requests", count(["pending"])],
        ["In progress", count(["accepted"])],
        ["Completed", count(["completed"])],
        ["Total spent", money(earnings)],
      ]
    : [
        ["New requests", count(["pending"])],
        ["In progress", count(["accepted"])],
        ["Completed", count(["completed"])],
        ["Total earned", money(earnings)],
      ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase text-muted">{user!.role} dashboard</p>
          <h1 className="text-3xl font-bold">Hi, {user!.name.split(" ")[0]} 👋</h1>
        </div>
        {isClient ? (
          <Link href="/devs" className="btn-honey">Hire a developer</Link>
        ) : (
          <Link href={`/devs/${user!.username}`} className="btn-ghost">View my public profile</Link>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card p-4">
            <div className="text-sm text-muted">{label}</div>
            <div className="mt-1 font-display text-2xl font-bold">{value}</div>
          </div>
        ))}
      </div>

      {error && <div className="mt-6"><ErrorBox message={error} /></div>}

      <div className="mt-8 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === t.key ? "border-honey text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label} <span className="ml-1 rounded bg-line px-1.5 text-xs">{count(t.statuses)}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {jobs === null ? (
          <Spinner />
        ) : visible.length === 0 ? (
          <Empty
            title={`No ${current.label.toLowerCase()} jobs`}
            text={isClient ? "Find a developer and send them a hire request." : "When clients hire you, their requests show up here."}
            action={isClient ? { href: "/devs", label: "Browse developers" } : { href: "/profile/edit", label: "Improve your profile" }}
          />
        ) : (
          visible.map((j) => <JobRow key={j.id} job={j} asClient={isClient} onAction={act} />)
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Protected>
      <Dashboard />
    </Protected>
  );
}
