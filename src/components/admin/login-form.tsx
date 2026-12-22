"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import { LockKeyhole } from "lucide-react";
import { BRAND } from "@/lib/constants/brand";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const nextParam = params.get("next");
  const nextUrl = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    params.get("error") === "config"
      ? "Supabase is not configured on the server."
      : params.get("error") === "unauthorized"
        ? "Your account does not have restaurant staff access."
        : null
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });
      if (error || !data.user) {
        setErrorMsg(error?.message || "Invalid email or password.");
        setLoading(false);
        return;
      }

      // Verify restaurant staff profile in our configured schema before granting access.
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!profile || !["admin", "staff"].includes(String(profile.role))) {
        await supabase.auth.signOut();
        setErrorMsg("This account is not registered as restaurant staff in Al Aziz.");
        setLoading(false);
        return;
      }

      router.replace(nextUrl);
      router.refresh();
    } catch {
      setErrorMsg("Could not connect to Supabase Auth. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-cream px-4 py-12">
      <div className="w-full max-w-md rounded-panel border border-brand-line bg-white p-8 shadow-brand sm:p-10">
        <div className="flex flex-col items-center text-center">
          <Image
            src={BRAND.logoPath}
            alt={BRAND.nameUr}
            width={BRAND.logoWidth}
            height={BRAND.logoHeight}
            className="h-20 w-auto object-contain"
            priority
          />
          <h1 className="mt-6 flex items-center gap-2 font-serif text-2xl font-semibold text-brand-ink">
            <LockKeyhole className="h-5 w-5 text-brand-red" /> Restaurant Staff Login
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Sign in with your staff account to manage orders, menu and restaurant settings.
          </p>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            data-testid="login-error"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-brand-red-dark"
          >
            {errorMsg}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5" data-testid="admin-login-form">
          <TextField
            label="Email address"
            type="email"
            name="email"
            required
            fullWidth
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            data-testid="login-email"
            inputProps={{ "data-testid": "login-email-input" }}
          />
          <TextField
            label="Password"
            type="password"
            name="password"
            required
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            inputProps={{ "data-testid": "login-password-input" }}
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={loading}
            data-testid="login-submit-button"
            sx={{
              minHeight: 50,
              borderRadius: "9999px",
              backgroundColor: "#d9141d",
              fontWeight: 800,
              "&:hover": { backgroundColor: "#b30f17" }
            }}
          >
            {loading ? <CircularProgress size={24} sx={{ color: "white" }} /> : "Sign In"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-brand-muted">
          Protected staff area for Al Aziz team members only.
        </p>
        <div className="mt-2 text-center">
          <Link href="/" className="inline-flex min-h-[36px] items-center font-bold text-brand-red hover:underline">
            ← Back to restaurant website
          </Link>
        </div>
      </div>
    </div>
  );
}
