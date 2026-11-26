import type { JobStatus } from "@/lib/types";

const STYLES: Record<JobStatus, string> = {
  pending: "bg-honey-soft text-honey-deep",
  accepted: "bg-sky-soft text-sky",
  completed: "bg-moss-soft text-moss",
  rejected: "bg-rust-soft text-rust",
  cancelled: "bg-line text-ink-soft",
};

const LABELS: Record<JobStatus, string> = {
  pending: "Pending",
  accepted: "In progress",
  completed: "Completed",
  rejected: "Declined",
  cancelled: "Cancelled",
};

export default function StatusBadge({ status }: { status: JobStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${STYLES[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {LABELS[status]}
    </span>
  );
}
