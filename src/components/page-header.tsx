import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        {eyebrow && (
          <p className="mb-2 text-sm font-black uppercase text-brand">{eyebrow}</p>
        )}
        <h1 className="text-balance text-4xl font-black tracking-[-0.05em] sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-pretty text-base leading-7 text-muted sm:text-lg">
            {description}
          </p>
        )}
      </div>
      {action}
    </header>
  );
}
