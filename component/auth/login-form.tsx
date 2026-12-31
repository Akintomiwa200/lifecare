"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { safeRedirectPath } from "@/lib/auth/format";
import {
  AuthDivider,
  AuthLogoMark,
  ErrorBanner,
  IconInput,
  InfoBanner,
  PasswordInput,
  PrimarySubmit,
} from "./auth-shared";

function formatOAuthError(oauthError?: string, notice?: string): string | null {
  switch (oauthError) {
    case "google_not_configured":
      return "Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env and authorize /api/auth/google/callback in Google Cloud Console.";
    case "google_cancelled":
      return "Google sign-in was cancelled.";
    case "google_invalid_state":
      return "Google sign-in session expired or could not be verified. Please try again.";
    case "google_auth_denied":
      return notice ?? "Your Google account could not be signed in.";
    case "google_failed":
      return "Could not complete Google sign-in. Please try again.";
    default:
      return null;
  }
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LoginForm({
  nextPath,
  notice,
  reason,
  oauthError,
}: {
  nextPath?: string;
  notice?: string;
  reason?: string;
  oauthError?: string;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(() => formatOAuthError(oauthError, notice));
  const [info] = useState<string | null>(
    oauthError
      ? null
      : (notice ?? (reason === "session_revoked" ? "Your session was ended. Please sign in again." : null)),
  );
  const [loading, setLoading] = useState(false);

  const destination = safeRedirectPath(nextPath, "/dashboard");
  const googleHref = nextPath
    ? `/api/auth/google?next=${encodeURIComponent(destination)}`
    : "/api/auth/google";

  async function handlePasswordLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; redirectTo?: string };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Invalid credentials.");
        return;
      }
      router.push(data.redirectTo && nextPath ? destination : (data.redirectTo ?? destination));
      router.refresh();
    } catch {
      setError("Network error — please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Elevated logo mark + crisp header */}
      <div className="space-y-4">
        <AuthLogoMark />
        <div>
          <h1 className="text-[1.95rem] font-bold leading-tight tracking-[-0.03em] text-slate-950">
            Welcome Back
          </h1>
          <p className="mt-1.5 text-[14px] text-slate-500">
            Sign in to access your hospital workspace
          </p>
        </div>
      </div>

      <ErrorBanner message={error} />
      <InfoBanner message={info} />

      <form onSubmit={(e) => void handlePasswordLogin(e)} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">Email</label>
          <IconInput
            icon={<Mail size={16} strokeWidth={1.9} />}
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="you@hospital.org"
            autoComplete="username"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">Password</label>
          <PasswordInput
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </div>

        <div className="flex items-center justify-end pt-0.5">
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-slate-600 transition hover:text-teal-700"
          >
            Forgot Password?
          </Link>
        </div>

        <div className="pt-1">
          <PrimarySubmit loading={loading}>Sign In</PrimarySubmit>
        </div>
      </form>

      <AuthDivider label="Or Continue With" />

      <a
        href={googleHref}
        className="flex w-full items-center justify-center gap-2.5 rounded-full border border-slate-200/75 bg-white/95 px-5 py-3 text-sm font-semibold text-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:bg-white"
      >
        <GoogleIcon />
        <span>Sign in With Google</span>
      </a>

      <div className="space-y-1.5 text-center text-xs text-slate-500">
        <p>
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-semibold text-slate-900 transition hover:text-teal-700">
            Sign up
          </Link>
        </p>
        <p className="text-[11px] text-slate-400">
          Have a hospital join code?{" "}
          <Link href="/signup?mode=staff" className="font-medium text-teal-700 hover:underline">
            Join hospital staff
          </Link>
        </p>
      </div>
    </div>
  );
}
