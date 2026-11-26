"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ErrorBox, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

function SignupForm() {
  const params = useSearchParams();
  const { signup } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<"developer" | "client">(params.get("role") === "client" ? "client" : "developer");
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "", title: "", skills: "", hourly_rate: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signup({
        name: form.name,
        username: form.username,
        email: form.email,
        password: form.password,
        role,
        ...(role === "developer" && {
          title: form.title,
          skills: form.skills,
          hourly_rate: Number(form.hourly_rate) || 0,
        }),
      });
      router.push(role === "developer" ? "/profile/edit?welcome=1" : "/devs");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-3xl font-bold">Join DevHive</h1>
      <p className="mt-1 text-ink-soft">Choose how you&apos;ll use DevHive.</p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {(
          [
            ["developer", "I'm a developer", "I want to get hired"],
            ["client", "I'm a client", "I want to hire devs"],
          ] as const
        ).map(([r, t, d]) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`card p-4 text-left transition ${role === r ? "border-honey bg-honey-soft ring-4 ring-honey/20" : "hover:border-ink/30"}`}
          >
            <div className="font-display font-semibold">{t}</div>
            <div className="text-sm text-ink-soft">{d}</div>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        {error && <ErrorBox message={error} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Full name</label>
            <input className="input" required minLength={2} value={form.name} onChange={set("name")} />
          </div>
          <div>
            <label className="label">Username</label>
            <input className="input" required minLength={3} pattern="[a-zA-Z0-9_]+" title="Letters, numbers and _ only" value={form.username} onChange={set("username")} />
          </div>
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" required value={form.email} onChange={set("email")} />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" required minLength={6} value={form.password} onChange={set("password")} placeholder="At least 6 characters" />
        </div>

        {role === "developer" && (
          <div className="space-y-4 border-t border-line pt-4">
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
                <input className="input" type="number" min={0} value={form.hourly_rate} onChange={set("hourly_rate")} placeholder="25" />
              </div>
            </div>
          </div>
        )}

        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Creating account…" : `Create ${role} account`}
        </button>
        <p className="text-center text-sm text-ink-soft">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-honey-deep hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <SignupForm />
    </Suspense>
  );
}
