import Link from "next/link";
import type { DeveloperCard } from "@/lib/types";
import { money } from "@/lib/format";
import Avatar from "./Avatar";
import { RatingSummary } from "./StarRating";

export default function DevCard({ dev }: { dev: DeveloperCard }) {
  return (
    <Link
      href={`/devs/${dev.username}`}
      className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-honey hover:shadow-[0_8px_30px_-12px_rgba(168,97,10,0.35)]"
    >
      <div className="flex items-start gap-3">
        <Avatar name={dev.name} url={dev.avatar_url} size={52} hex />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold group-hover:text-honey-deep">{dev.name}</h3>
          <p className="truncate text-sm text-ink-soft">{dev.title || "Developer"}</p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-ink-soft">{dev.bio || "No bio yet."}</p>
      <div className="mb-4 mt-3 flex flex-wrap gap-1.5">
        {dev.skills.slice(0, 4).map((s) => (
          <span key={s} className="chip">
            {s}
          </span>
        ))}
        {dev.skills.length > 4 && <span className="chip">+{dev.skills.length - 4}</span>}
      </div>
      <div className="mt-auto flex items-end justify-between border-t border-line pt-3">
        <RatingSummary avg={dev.avg_rating} count={dev.review_count} />
        <div className="text-right">
          <span className="font-display text-lg font-bold">{money(dev.hourly_rate)}</span>
          <span className="text-xs text-muted">/hr</span>
        </div>
      </div>
    </Link>
  );
}
