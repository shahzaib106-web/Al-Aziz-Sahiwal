import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-cream px-4">
      <div className="max-w-md rounded-panel border border-brand-line bg-white p-8 text-center shadow-card">
        <p className="text-sm font-bold uppercase tracking-widest text-brand-red">404</p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-brand-ink">Page not found</h1>
        <p className="mt-3 text-sm text-brand-muted">
          The page you were looking for doesn’t exist. Let’s get you back to our menu.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[46px] items-center rounded-full bg-brand-red px-6 text-sm font-bold text-white"
          >
            Home
          </Link>
          <Link
            href="/menu"
            className="inline-flex min-h-[46px] items-center rounded-full border-2 border-brand-red px-6 text-sm font-bold text-brand-red"
          >
            Full Menu
          </Link>
        </div>
      </div>
    </div>
  );
}
