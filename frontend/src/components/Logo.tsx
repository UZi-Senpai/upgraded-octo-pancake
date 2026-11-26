import Link from "next/link";

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
        <path d="M16 2 28 9v14l-12 7-12-7V9z" fill="#f2a516" />
        <path d="M12.5 12 9 16l3.5 4M19.5 12 23 16l-3.5 4" stroke="#1b1813" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`font-display text-xl font-bold tracking-tight ${light ? "text-paper" : "text-ink"}`}>
        Dev<span className="text-honey">Hive</span>
      </span>
    </Link>
  );
}
