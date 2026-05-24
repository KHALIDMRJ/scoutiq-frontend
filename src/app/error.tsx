"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-surface text-text flex items-center justify-center px-6" style={{ fontFamily: "system-ui, sans-serif" }}>
        <div className="text-center max-w-sm">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-danger/30 bg-danger/10">
            <svg viewBox="0 0 24 24" className="h-8 w-8 text-danger" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <h1 style={{ fontWeight: 700, fontSize: "1.25rem", marginBottom: "8px" }}>Something went wrong</h1>
          <p style={{ color: "#7a9e87", fontSize: "0.875rem", lineHeight: "1.6", marginBottom: "24px" }}>
            {error.message || "An unexpected error occurred. Our team has been notified."}
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
            <button
              onClick={reset}
              style={{ background: "#f0b429", color: "#070d0a", border: "none", borderRadius: "9999px", padding: "10px 24px", fontWeight: 600, fontSize: "0.875rem", cursor: "pointer" }}
            >
              Try again
            </button>
            <Link
              href="/dashboard"
              style={{ background: "transparent", color: "#7a9e87", border: "1px solid #1a3024", borderRadius: "9999px", padding: "10px 24px", fontWeight: 600, fontSize: "0.875rem", textDecoration: "none" }}
            >
              Go home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
