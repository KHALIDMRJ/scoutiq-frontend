import Link from "next/link";
import { AnimatedPitch } from "./AnimatedPitch";

interface AuthShellProps {
  children: React.ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="min-h-dvh grid lg:grid-cols-2 bg-surface">
      {/* Left — visual */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-border bg-surface-2">
        <div className="absolute inset-0">
          <AnimatedPitch />
        </div>

        <div className="relative z-10 p-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 group"
            aria-label="ScoutIQ home"
          >
            <span className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gold/15 ring-1 ring-gold/30">
              <span className="absolute inset-0 rounded-lg bg-gold/20 blur-md group-hover:bg-gold/30 transition-colors" />
              <svg
                viewBox="0 0 24 24"
                className="relative h-5 w-5 text-gold"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3l2.5 5.5L20 9l-4 4 1 5.5L12 16l-5 2.5L8 13 4 9l5.5-0.5z" />
              </svg>
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-text">
              ScoutIQ
            </span>
          </Link>
        </div>

        <figure className="relative z-10 p-10 max-w-md">
          <svg
            className="h-6 w-6 text-gold/60 mb-3"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M9.4 5.4C5.6 7.1 3 10.6 3 14.5c0 2.8 2 4.5 4.3 4.5 2 0 3.5-1.5 3.5-3.4 0-1.8-1.3-3.2-3-3.2-.3 0-.7 0-1 .2.5-2 2.2-3.8 4.6-5L9.4 5.4zm10 0c-3.8 1.7-6.4 5.2-6.4 9.1 0 2.8 2 4.5 4.3 4.5 2 0 3.5-1.5 3.5-3.4 0-1.8-1.3-3.2-3-3.2-.3 0-.7 0-1 .2.5-2 2.2-3.8 4.6-5L19.4 5.4z" />
          </svg>
          <blockquote className="font-display text-2xl leading-snug text-text text-balance">
            Three minutes of ScoutIQ replaces an afternoon of tape. It sees the
            patterns my eyes miss.
          </blockquote>
          <figcaption className="mt-4 flex items-center gap-3">
            <span className="h-8 w-8 rounded-full bg-gradient-to-br from-gold to-gold-dim ring-1 ring-gold/30" />
            <span className="text-sm">
              <span className="block font-medium text-text">Marc Velasco</span>
              <span className="block text-text-sub">
                Lead Scout · La Liga Academy
              </span>
            </span>
          </figcaption>
        </figure>
      </aside>

      {/* Right — form */}
      <section className="flex flex-col">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between border-b border-border px-6 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2"
            aria-label="ScoutIQ home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold/15 ring-1 ring-gold/30">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 text-gold"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3l2.5 5.5L20 9l-4 4 1 5.5L12 16l-5 2.5L8 13 4 9l5.5-0.5z" />
              </svg>
            </span>
            <span className="font-display text-base font-semibold">
              ScoutIQ
            </span>
          </Link>
        </header>

        <div className="flex-1 grid place-items-center px-4 sm:px-6 py-8 sm:py-12 lg:py-16">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </section>
    </main>
  );
}

export default AuthShell;
