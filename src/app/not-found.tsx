import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-surface text-text flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <p className="font-display text-8xl font-black text-gold tabular-nums">404</p>
        <h1 className="mt-4 font-display text-xl font-bold text-text">Page not found</h1>
        <p className="mt-3 text-sm leading-relaxed text-text-sub">
          This page doesn&apos;t exist or was moved. Head back to the dashboard.
        </p>
        <Link
          href="/dashboard"
          className="mt-8 inline-flex h-11 items-center rounded-full bg-gold px-6 text-sm font-semibold text-surface hover:bg-gold/90 transition-colors"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
