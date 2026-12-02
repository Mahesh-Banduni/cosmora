import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-primary,#fafafa)] px-6 py-16">
      <div className="max-w-md rounded-2xl border border-[var(--border-subtle,#e5e5e5)] bg-[var(--bg-surface,#ffffff)] p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted,#71717a)]">
          404
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text-primary,#18181b)]">
          Page not found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary,#52525b)]">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-[var(--text-primary,#18181b)] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
