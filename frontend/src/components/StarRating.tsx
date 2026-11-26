"use client";

import { useId, useState } from "react";

function Star({ fill, size }: { fill: number; size: number }) {
  const id = `s${useId().replace(/:/g, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs>
        <linearGradient id={id}>
          <stop offset={`${fill * 100}%`} stopColor="#f2a516" />
          <stop offset={`${fill * 100}%`} stopColor="#e8e0d0" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
    </svg>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} fill={Math.max(0, Math.min(1, value - (i - 1)))} />
      ))}
    </span>
  );
}

export function RatingSummary({ avg, count }: { avg: number | null; count: number }) {
  if (avg == null) return <span className="text-sm text-muted">No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Stars value={avg} size={15} />
      <span className="font-semibold">{avg.toFixed(1)}</span>
      <span className="text-muted">({count})</span>
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const labels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
  return (
    <div className="flex items-center gap-3">
      <div className="flex" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => onChange(i)}
            onMouseEnter={() => setHover(i)}
            className="p-0.5 transition hover:scale-110"
            aria-label={`${i} star${i > 1 ? "s" : ""}`}
          >
            <Star size={30} fill={(hover || value) >= i ? 1 : 0} />
          </button>
        ))}
      </div>
      <span className="text-sm font-medium text-ink-soft">{labels[hover || value]}</span>
    </div>
  );
}
