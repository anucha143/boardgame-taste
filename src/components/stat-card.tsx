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
    <article className="border-line bg-surface relative rounded-2xl border p-4 shadow-xs sm:p-5">
      <div className="min-w-0">
        <div>
          <p className="text-muted pr-11 text-sm leading-5 font-bold">
            {label}
          </p>
          <p className="mt-1 text-2xl leading-tight font-black tabular-nums sm:text-3xl">
            {value}
          </p>
        </div>
        <span className="bg-brand-soft text-brand absolute top-4 right-4 grid size-10 place-items-center rounded-xl sm:top-5 sm:right-5">
          <Icon aria-hidden="true" className="size-5" />
        </span>
      </div>
      {hint && <p className="text-muted mt-3 text-xs leading-5">{hint}</p>}
    </article>
  );
}
