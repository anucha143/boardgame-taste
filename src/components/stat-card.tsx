import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
}) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-muted">{label}</p>
          <p className="mt-1 text-3xl font-black tracking-[-0.04em] tabular-nums">
            {value}
          </p>
        </div>
        <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </div>
      {hint && <p className="mt-3 text-xs leading-5 text-subtle">{hint}</p>}
    </article>
  );
}
