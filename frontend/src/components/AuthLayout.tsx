import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-amber-950 px-12 py-16 text-amber-50 lg:flex lg:flex-col lg:justify-between">
        <Link className="text-lg font-semibold tracking-tight" to="/">
          The Menu
        </Link>
        <div className="max-w-md">
          <p className="text-sm uppercase tracking-[0.2em] text-amber-300">
            For restaurants, event planners, and more
          </p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight">
            Build a list of anything your guests can agree on.
          </h2>
          <p className="mt-4 text-amber-100/80">
            Sign in to add items, update prices, and keep your list current
            from one workspace.
          </p>
        </div>
        <p className="text-sm text-amber-200/70">Made with ❤️</p>
      </aside>

      <main className="flex items-center justify-center bg-[#f8f5f0] px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <Link
            className="mb-8 block text-lg font-semibold text-amber-900 lg:hidden"
            to="/"
          >
            The Menu
          </Link>
          <h1 className="text-2xl font-semibold text-stone-900">{title}</h1>
          <p className="mt-2 text-sm text-stone-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
