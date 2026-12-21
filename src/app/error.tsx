"use client";

import Link from "next/link";

export default function GlobalErrorPage({
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-cream px-4">
      <div className="max-w-md rounded-panel border border-brand-line bg-white p-8 text-center shadow-card">
        <h1 className="font-serif text-3xl font-semibold text-brand-ink">Something went wrong</h1>
        <p className="mt-3 text-sm text-brand-muted">
          Sorry — we hit an unexpected issue loading this page. Please try again or call us on 0319-6526413.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[46px] items-center rounded-full bg-brand-red px-6 text-sm font-bold text-white"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[46px] items-center rounded-full border-2 border-brand-red px-6 text-sm font-bold text-brand-red"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
