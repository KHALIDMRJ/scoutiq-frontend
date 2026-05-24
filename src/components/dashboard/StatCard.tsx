import { Skeleton } from "@/components/ui/Skeleton";

type StatCardProps = {
  label: string;
  value: string | number | null;
  hint?: string;
  delta?: { value: number; label?: string };
  icon: React.ReactNode;
  loading?: boolean;
};

export function StatCard({
  label,
  value,
  hint,
  delta,
  icon,
  loading,
}: StatCardProps) {
  return (
    <article className="group relative overflow-hidden rounded-xl border border-border bg-surface-2 p-3 sm:p-5 transition-colors hover:border-text-sub/30">
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        <p className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-text-sub">
          {label}
        </p>
        <span className="grid h-7 w-7 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-lg bg-gold/10 text-gold ring-1 ring-gold/20">
          {icon}
        </span>
      </div>
      <div className="mt-2 sm:mt-3 flex items-baseline gap-2">
        {loading ? (
          <Skeleton className="h-7 sm:h-9 w-20 sm:w-24" />
        ) : (
          <span className="font-display text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums text-text">
            {value ?? "—"}
          </span>
        )}
        {!loading && delta && (
          <span
            className={[
              "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
              delta.value >= 0
                ? "bg-success/10 text-success"
                : "bg-danger/10 text-danger",
            ].join(" ")}
          >
            <svg
              viewBox="0 0 12 12"
              className={`h-2.5 w-2.5 ${delta.value < 0 ? "rotate-180" : ""}`}
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M6 2l4 5H2z" />
            </svg>
            {Math.abs(delta.value)}%
          </span>
        )}
      </div>
      {hint && !loading && (
        <p className="mt-1 text-xs text-text-sub">{hint}</p>
      )}
      {/* corner glow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gold/0 blur-2xl transition-colors duration-500 group-hover:bg-gold/[0.06]"
      />
    </article>
  );
}

export default StatCard;
