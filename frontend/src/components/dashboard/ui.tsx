import { cn } from "@/lib/cn";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  back?: React.ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div>
        {back}
        <h1 className="font-display text-3xl md:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-ink-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ children, className, title, description }: { children: React.ReactNode; className?: string; title?: string; description?: string }) {
  return (
    <section className={cn("rounded-3xl border hairline bg-ink-900 p-6 md:p-8", className)}>
      {title && (
        <header className="mb-6">
          <h2 className="font-display text-xl text-ink-100">{title}</h2>
          {description && <p className="mt-1 text-sm text-ink-400">{description}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  Icon,
  progress,
}: {
  label: string;
  value: number | string;
  hint?: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  /** 0–1: renders a thin bar under the hint (e.g. published / total). */
  progress?: number;
}) {
  const pct = progress === undefined ? null : Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <div className="group relative overflow-hidden rounded-3xl border hairline bg-ink-900 p-6 transition-all duration-500 hover:-translate-y-0.5 hover:border-gold-300/30">
      <div className="pointer-events-none absolute -top-10 -end-10 size-32 rounded-full bg-gold-400/5 blur-2xl transition-all group-hover:bg-gold-400/10" />
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-400">{label}</p>
        <span className="flex size-10 items-center justify-center rounded-xl border border-gold-300/15 bg-gold-300/10">
          <Icon className="size-5 text-gold-300" strokeWidth={1.6} />
        </span>
      </div>
      <p className="mt-4 font-latin text-5xl font-semibold text-gold-100">{value}</p>
      {hint && <p className="mt-2 text-xs text-ink-500">{hint}</p>}
      {pct !== null && (
        <div className="mt-4 flex items-center gap-3">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink-100/[0.05]">
            <div className="h-full rounded-full bg-gold transition-[width] duration-1000" style={{ width: `${pct}%` }} />
          </div>
          <span className="font-latin text-xs text-ink-400" dir="ltr">{pct}%</span>
        </div>
      )}
    </div>
  );
}

export function EmptyState({
  Icon,
  title,
  description,
  action,
}: {
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink-100/10 px-6 py-20 text-center">
      <div className="mb-5 flex h-20 w-16 items-center justify-center arch border hairline">
        <Icon className="size-7 text-gold-300/70" strokeWidth={1.3} />
      </div>
      <h3 className="font-display text-xl">{title}</h3>
      {description && <p className="mt-2 max-w-sm text-sm text-ink-400">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
