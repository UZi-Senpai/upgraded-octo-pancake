"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { Stars } from "@/components/StarRating";
import StatusBadge from "@/components/StatusBadge";
import { ErrorBox, Protected, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { longDate, money } from "@/lib/format";
import type { AdminJob, Stats, User } from "@/lib/types";

type Tab = "users" | "jobs" | "reviews";

function AdminPanel() {
  const [tab, setTab] = useState<Tab>("users");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<User[] | null>(null);
  const [jobs, setJobs] = useState<AdminJob[] | null>(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const loadStats = () => api<Stats>("/admin/stats").then(setStats).catch((e) => setError(e.message));
  const loadJobs = () => api<AdminJob[]>("/admin/jobs").then(setJobs).catch((e) => setError(e.message));

  useEffect(() => {
    loadStats();
    loadJobs();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      api<User[]>(`/admin/users?q=${encodeURIComponent(q)}`)
        .then(setUsers)
        .catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const toggleBan = async (u: User) => {
    if (!confirm(`${u.is_banned ? "Unban" : "Ban"} ${u.name}?`)) return;
    try {
      const updated = await api<User>(`/admin/users/${u.id}/ban`, { method: "PATCH" });
      setUsers((us) => us!.map((x) => (x.id === u.id ? updated : x)));
      loadStats();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const deleteReview = async (reviewId: number) => {
    if (!confirm("Delete this review permanently?")) return;
    try {
      await api(`/admin/reviews/${reviewId}`, { method: "DELETE" });
      loadJobs();
      loadStats();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const reviews = jobs?.filter((j) => j.review) ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <p className="font-mono text-xs uppercase text-muted">admin</p>
      <h1 className="text-3xl font-bold">Platform overview</h1>

      {error && <div className="mt-4"><ErrorBox message={error} /></div>}

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {(
          [
            ["Users", stats?.users],
            ["Developers", stats?.developers],
            ["Clients", stats?.clients],
            ["Jobs", stats?.jobs],
            ["Avg rating", stats?.avg_rating?.toFixed(2) ?? "-"],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="card p-4">
            <div className="text-sm text-muted">{label}</div>
            <div className="mt-1 font-display text-2xl font-bold">{value ?? "…"}</div>
          </div>
        ))}
      </div>
      {stats && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {Object.entries(stats.jobs_by_status).map(([s, n]) => (
            <span key={s} className="flex items-center gap-1.5">
              <StatusBadge status={s as AdminJob["status"]} /> <span className="font-semibold">{n}</span>
            </span>
          ))}
          <span className="ml-auto text-muted">
            {stats.banned} banned · {stats.reviews} reviews · {stats.messages} messages
          </span>
        </div>
      )}

      <div className="mt-8 flex gap-1 border-b border-line">
        {(["users", "jobs", "reviews"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold capitalize ${tab === t ? "border-honey" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="card mt-4 overflow-x-auto">
        {tab === "users" && (
          <>
            <div className="border-b border-line p-3">
              <input className="input max-w-sm" placeholder="Search users…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {!users ? (
              <Spinner />
            ) : (
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-paper text-left text-xs uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {users.map((u) => (
                    <tr key={u.id} className={u.is_banned ? "bg-rust-soft/40" : ""}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={u.name} url={u.avatar_url} size={32} />
                          <div>
                            <div className="font-semibold">{u.name}</div>
                            <div className="text-xs text-muted">@{u.username} · {u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs uppercase">{u.role}</td>
                      <td className="px-4 py-3 text-ink-soft">{longDate(u.created_at)}</td>
                      <td className="px-4 py-3">
                        {u.is_banned ? <span className="font-semibold text-rust">Banned</span> : <span className="text-moss">Active</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {u.role !== "admin" && (
                          <button onClick={() => toggleBan(u)} className={`${u.is_banned ? "btn-ghost" : "btn-danger"} py-1.5`}>
                            {u.is_banned ? "Unban" : "Ban"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}

        {tab === "jobs" &&
          (!jobs ? (
            <Spinner />
          ) : (
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-paper text-left text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Job</th>
                  <th className="px-4 py-3">Client → Developer</th>
                  <th className="px-4 py-3">Budget</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="px-4 py-3">
                      <Link href={`/jobs/${j.id}`} className="font-semibold hover:text-honey-deep">
                        #{j.id} {j.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {j.client.name} → {j.developer.name}
                    </td>
                    <td className="px-4 py-3">{money(j.budget)}</td>
                    <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
                    <td className="px-4 py-3 text-ink-soft">{longDate(j.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === "reviews" &&
          (!jobs ? (
            <Spinner />
          ) : reviews.length === 0 ? (
            <p className="p-8 text-center text-muted">No reviews yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {reviews.map((j) => (
                <li key={j.review!.id} className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Stars value={j.review!.rating} size={14} />
                      <span className="text-sm font-semibold">{j.client.name}</span>
                      <span className="text-sm text-muted">→ {j.developer.name}</span>
                    </div>
                    <div className="text-xs text-muted">{j.title}</div>
                    {j.review!.comment && <p className="mt-1 text-sm text-ink-soft">{j.review!.comment}</p>}
                  </div>
                  <button onClick={() => deleteReview(j.review!.id)} className="btn-ghost shrink-0 py-1.5 text-rust">
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          ))}
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Protected roles={["admin"]}>
      <AdminPanel />
    </Protected>
  );
}
