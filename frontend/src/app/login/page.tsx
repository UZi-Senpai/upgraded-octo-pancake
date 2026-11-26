"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorBox } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

const DEMO = [
  { label: "Client", login: "ali", password: "password123" },
  { label: "Developer", login: "ayesha", password: "password123" },
  { label: "Admin", login: "admin", password: "admin123" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const me = await login(form.login, form.password);
      router.push(me.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-1 text-ink-soft">Log in to your DevHive account.</p>

      <form onSubmit={submit} className="card mt-8 space-y-4 p-6">
        {error && <ErrorBox message={error} />}
        <div>
          <label className="label" htmlFor="login">
            Email or username
          </label>
          <input id="login" className="input" required value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input id="password" type="password" className="input" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
        <p className="text-center text-sm text-ink-soft">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-honey-deep hover:underline">
            Create an account
          </Link>
        </p>
      </form>

      <div className="mt-6 rounded-xl border border-dashed border-line p-4">
        <p className="font-mono text-xs uppercase text-muted">Demo accounts (after running seed.py)</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMO.map((d) => (
            <button key={d.label} type="button" className="btn-ghost py-1.5 text-xs" onClick={() => setForm({ login: d.login, password: d.password })}>
              {d.label}: {d.login}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
