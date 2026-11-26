"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Avatar from "@/components/Avatar";
import { ErrorBox, Protected, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

function EditForm() {
  const { user, setUser } = useAuth();
  const welcome = useSearchParams().get("welcome");
  const me = user!;
  const isDev = me.role === "developer";

  const [form, setForm] = useState({
    name: me.name,
    bio: me.bio,
    avatar_url: me.avatar_url,
    title: me.profile?.title ?? "",
    skills: me.profile?.skills.join(", ") ?? "",
    hourly_rate: String(me.profile?.hourly_rate ?? ""),
    portfolio_url: me.profile?.portfolio_url ?? "",
    github_url: me.profile?.github_url ?? "",
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSaved(false);
    setForm({ ...form, [k]: e.target.value });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      let updated = await api<User>("/users/me", {
        method: "PUT",
        body: { name: form.name, bio: form.bio, avatar_url: form.avatar_url },
      });
      if (isDev) {
        updated = await api<User>("/developers/me", {
          method: "PUT",
          body: {
            title: form.title,
            skills: form.skills,
            hourly_rate: Number(form.hourly_rate) || 0,
            portfolio_url: form.portfolio_url,
            github_url: form.github_url,
          },
        });
      }
      setUser(updated);
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      {welcome && (
        <div className="mb-6 rounded-xl border border-honey bg-honey-soft p-4 text-sm">
          <strong>Welcome to DevHive!</strong> Complete your profile so clients can find and trust you.
        </div>
      )}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Edit profile</h1>
        {isDev && (
          <Link href={`/devs/${me.username}`} className="text-sm font-semibold text-honey-deep hover:underline">
            View public profile →
          </Link>
        )}
      </div>

      <form onSubmit={submit} className="card mt-6 space-y-5 p-6">
        {error && <ErrorBox message={error} />}
        <div className="flex items-center gap-4">
          <Avatar name={form.name || me.name} url={form.avatar_url} size={72} hex={isDev} />
          <div className="flex-1">
            <label className="label">Avatar image URL (optional)</label>
            <input className="input" value={form.avatar_url} onChange={set("avatar_url")} placeholder="https://…" />
          </div>
        </div>
        <div>
          <label className="label">Full name</label>
          <input className="input" required minLength={2} value={form.name} onChange={set("name")} />
        </div>
        <div>
          <label className="label">Bio</label>
          <textarea className="input min-h-28" value={form.bio} onChange={set("bio")} maxLength={2000} placeholder={isDev ? "Tell clients what you're great at…" : "Tell developers about you or your company…"} />
        </div>

        {isDev && (
          <div className="space-y-5 border-t border-line pt-5">
            <h2 className="text-lg font-semibold">Developer details</h2>
            <div>
              <label className="label">Professional title</label>
              <input className="input" value={form.title} onChange={set("title")} placeholder="e.g. Full-Stack React Developer" />
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
              <div>
                <label className="label">Skills (comma separated)</label>
                <input className="input" value={form.skills} onChange={set("skills")} placeholder="react, node.js, mongodb" />
              </div>
              <div>
                <label className="label">Rate ($/hr)</label>
                <input className="input" type="number" min={0} value={form.hourly_rate} onChange={set("hourly_rate")} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">GitHub URL</label>
                <input className="input" type="url" value={form.github_url} onChange={set("github_url")} placeholder="https://github.com/you" />
              </div>
              <div>
                <label className="label">Portfolio URL</label>
                <input className="input" type="url" value={form.portfolio_url} onChange={set("portfolio_url")} placeholder="https://you.dev" />
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button className="btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
          {saved && <span className="text-sm font-medium text-moss">✓ Saved</span>}
        </div>
      </form>
    </div>
  );
}

export default function EditProfilePage() {
  return (
    <Protected>
      <Suspense fallback={<Spinner />}>
        <EditForm />
      </Suspense>
    </Protected>
  );
}
