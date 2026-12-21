import type { Metadata } from "next";
import { Suspense } from "react";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { LoginForm } from "@/components/admin/login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Staff Login",
  description: "Secure restaurant staff and administrator login for Al Aziz Restaurant Sahiwal.",
  robots: { index: false, follow: false }
};

export default function LoginPage() {
  return (
    <AppRouterCacheProvider>
      <Suspense fallback={<div className="min-h-screen bg-brand-cream" />}>
        <LoginForm />
      </Suspense>
    </AppRouterCacheProvider>
  );
}
