import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { getSessionContext } from "@/lib/supabase/auth";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false }
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const ctx = await getSessionContext();

  if (!ctx) {
    redirect("/login?next=/admin");
  }

  if (!ctx.profile || (ctx.profile.role !== "admin" && ctx.profile.role !== "staff")) {
    // Logged into Auth but NOT a restaurant staff profile — never loop-redirect.
    return (
      <AppRouterCacheProvider>
        <AdminShell fullName={ctx.user.email || "Signed-in user"} role="staff">
          <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-white p-8 text-center shadow">
            <h2 className="font-serif text-2xl font-semibold text-brand-ink">Staff profile required</h2>
            <p className="mt-3 text-sm text-brand-muted">
              Your account ({ctx.user.email}) is not linked to an Al Aziz staff profile in this restaurant’s schema. Use the Sign Out button in the sidebar and sign in with an authorised restaurant staff account.
            </p>
          </div>
        </AdminShell>
      </AppRouterCacheProvider>
    );
  }

  return (
    <AppRouterCacheProvider>
      <AdminShell fullName={ctx.profile.full_name} role={ctx.profile.role}>
        {children}
      </AdminShell>
    </AppRouterCacheProvider>
  );
}
