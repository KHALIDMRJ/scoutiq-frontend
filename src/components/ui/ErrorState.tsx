"use client";

type ErrorStateProps = {
  title?: string;
  message?: string | null;
  onRetry?: () => void;
  compact?: boolean;
};

export function ErrorState({
  title = "Couldn't load",
  message,
  onRetry,
  compact,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={[
        "rounded-xl border border-border bg-surface-2",
        compact ? "p-4" : "p-6",
        "flex items-start gap-3",
      ].join(" ")}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger ring-1 ring-danger/20">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-text">{title}</p>
        {message && (
          <p className="mt-0.5 text-xs text-text-sub line-clamp-2">{message}</p>
        )}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-3 px-3 text-xs font-medium text-text hover:border-gold/40 hover:text-gold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5"
            aria-hidden="true"
          >
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
          </svg>
          Retry
        </button>
      )}
    </div>
  );
}

export default ErrorState;
