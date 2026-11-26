"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import Avatar from "./Avatar";
import Logo from "./Logo";

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/devs", label: "Find developers", show: true },
    { href: "/dashboard", label: "Dashboard", show: !!user },
    { href: "/admin", label: "Admin", show: user?.role === "admin" },
  ].filter((l) => l.show);

  const doLogout = () => {
    logout();
    setOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />

        <div className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                pathname.startsWith(l.href) ? "bg-honey-soft text-honey-deep" : "text-ink-soft hover:text-ink"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <div className="h-9 w-32 animate-pulse rounded-lg bg-line" />
          ) : user ? (
            <>
              <Link href="/profile/edit" className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-card">
                <Avatar name={user.name} url={user.avatar_url} size={32} />
                <span className="text-sm font-medium">{user.name.split(" ")[0]}</span>
                <span className="rounded bg-line px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-soft">
                  {user.role}
                </span>
              </Link>
              <button onClick={doLogout} className="btn-ghost py-2">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm font-semibold text-ink-soft hover:text-ink">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary py-2">
                Join DevHive
              </Link>
            </>
          )}
        </div>

        <button className="rounded-lg p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>

      {open && (
        <div className="border-t border-line bg-paper px-4 py-3 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-2 font-medium">
              {l.label}
            </Link>
          ))}
          {user ? (
            <>
              <Link href="/profile/edit" onClick={() => setOpen(false)} className="block py-2 font-medium">
                Edit profile
              </Link>
              <button onClick={doLogout} className="py-2 font-medium text-rust">
                Log out
              </button>
            </>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link href="/login" onClick={() => setOpen(false)} className="btn-ghost flex-1">
                Log in
              </Link>
              <Link href="/signup" onClick={() => setOpen(false)} className="btn-primary flex-1">
                Join
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
