"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled application error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-primary,#fafafa)] px-6 py-16">
      <div className="max-w-md rounded-2xl border border-[var(--border-subtle,#e5e5e5)] bg-[var(--bg-surface,#ffffff)] p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--destructive,#dc2626)]">
          Unexpected error
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text-primary,#18181b)]">
          Something went wrong
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary,#52525b)]">
          An unexpected error occurred while loading this page. Try again, or
          contact support if the problem persists.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-xs text-[var(--text-muted,#71717a)]">
            Reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-[var(--text-primary,#18181b)] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Try again
          </button>
        </div>
      </div>
    </main>
  );
}
