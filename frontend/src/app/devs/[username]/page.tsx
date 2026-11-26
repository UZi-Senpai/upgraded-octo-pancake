"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import { RatingSummary, Stars } from "@/components/StarRating";
import { Empty, ErrorBox, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { longDate, money, timeAgo } from "@/lib/format";
import type { DeveloperDetail } from "@/lib/types";

export default function DeveloperProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const [dev, setDev] = useState<DeveloperDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<DeveloperDetail>(`/developers/${username}`)
      .then(setDev)
      .catch((e) => setError(e.message));
  }, [username]);

  if (error)
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <Empty title="Developer not found" text={error} action={{ href: "/devs", label: "Browse developers" }} />
      </div>
    );
  if (!dev) return <Spinner />;

  const isMe = user?.username === dev.username;
  const hireAction = () => {
    if (isMe) return <Link href="/profile/edit" className="btn-ghost w-full">Edit my profile</Link>;
    if (!user) return <Link href="/login" className="btn-honey w-full">Log in to hire</Link>;
    if (user.role !== "client") return <p className="text-center text-sm text-muted">Only client accounts can hire developers.</p>;
    return <Link href={`/devs/${dev.username}/hire`} className="btn-honey w-full">Hire {dev.name.split(" ")[0]}</Link>;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/devs" className="text-sm font-medium text-ink-soft hover:text-ink">
        ← All developers
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Avatar name={dev.name} url={dev.avatar_url} size={96} hex />
              <div>
                <h1 className="text-3xl font-bold">{dev.name}</h1>
                <p className="text-lg text-ink-soft">{dev.title || "Developer"}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
                  <RatingSummary avg={dev.avg_rating} count={dev.review_count} />
                  <span>@{dev.username}</span>
                  <span>Member since {longDate(dev.created_at)}</span>
                </div>
              </div>
            </div>
            <h2 className="mt-8 text-lg font-semibold">About</h2>
            <p className="mt-2 whitespace-pre-line text-ink-soft">{dev.bio || "This developer hasn't written a bio yet."}</p>

            <h2 className="mt-6 text-lg font-semibold">Skills</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {dev.skills.length ? dev.skills.map((s) => <span key={s} className="chip px-2.5 py-1 text-sm">{s}</span>) : <span className="text-sm text-muted">No skills listed</span>}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-xl font-semibold">
              Reviews <span className="text-muted">({dev.review_count})</span>
            </h2>
            {dev.reviews.length === 0 ? (
              <p className="mt-3 text-sm text-ink-soft">No reviews yet. Hire them and be the first to review!</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {dev.reviews.map((r) => (
                  <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={r.client.name} url={r.client.avatar_url} size={34} />
                        <div>
                          <div className="text-sm font-semibold">{r.client.name}</div>
                          <div className="text-xs text-muted">{r.job_title}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <Stars value={r.rating} size={14} />
                        <div className="text-xs text-muted">{timeAgo(r.created_at)}</div>
                      </div>
                    </div>
                    {r.comment && <p className="mt-2 text-sm text-ink-soft">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <div className="text-sm text-muted">Hourly rate</div>
            <div className="font-display text-4xl font-bold">
              {money(dev.hourly_rate)}
              <span className="text-base font-normal text-muted">/hr</span>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-paper p-3">
                <dt className="text-muted">Jobs done</dt>
                <dd className="font-display text-xl font-bold">{dev.completed_jobs}</dd>
              </div>
              <div className="rounded-lg bg-paper p-3">
                <dt className="text-muted">Rating</dt>
                <dd className="font-display text-xl font-bold">{dev.avg_rating?.toFixed(1) ?? "-"}</dd>
              </div>
            </dl>
            <div className="mt-5">{hireAction()}</div>
          </div>
          {(dev.github_url || dev.portfolio_url) && (
            <div className="card space-y-2 p-6 text-sm">
              <h3 className="font-semibold">Links</h3>
              {dev.github_url && (
                <a href={dev.github_url} target="_blank" rel="noreferrer" className="block truncate text-honey-deep hover:underline">
                  GitHub ↗
                </a>
              )}
              {dev.portfolio_url && (
                <a href={dev.portfolio_url} target="_blank" rel="noreferrer" className="block truncate text-honey-deep hover:underline">
                  Portfolio ↗
                </a>
              )}
            </div>
          )}
          {error && <ErrorBox message={error} />}
        </aside>
      </div>
    </div>
  );
}
