"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { safeRedirectPath } from "@/lib/auth/format";
import {
  authInputClass,
  CodeInput,
  DeliveryReportPanel,
  ErrorBanner,
  InfoBanner,
  PasswordInput,
  PrimarySubmit,
  useCountdown,
  type DeliveryReportData,
} from "./auth-shared";

const DEMO_ACCOUNTS = [
  { label: "Super Admin (SaaS Owner)", email: "superadmin@lifecare.health", password: "SuperAdmin@2026" },
  { label: "Hospital Admin — Ksatria", email: "admin@ksatria.health", password: "Hospital@2026" },
  { label: "Hospital Admin — MediPrime", email: "admin@mediprime.health", password: "Hospital@2026" },
  { label: "Doctor (Ksatria)", email: "doctor@ksatria.health", password: "Demo@2026" },
  { label: "Nurse (Ksatria)", email: "nurse@ksatria.health", password: "Demo@2026" },
  { label: "Pharmacist (Ksatria)", email: "pharmacist@ksatria.health", password: "Demo@2026" },
  { label: "Lab Technician (Ksatria)", email: "lab@ksatria.health", password: "Demo@2026" },
  { label: "Radiologist (Ksatria)", email: "radiology@ksatria.health", password: "Demo@2026" },
  { label: "Receptionist (Ksatria)", email: "reception@ksatria.health", password: "Demo@2026" },
  { label: "Cashier (Ksatria)", email: "cashier@ksatria.health", password: "Demo@2026" },
  { label: "Accountant (Ksatria)", email: "accountant@ksatria.health", password: "Demo@2026" },
];

export function LoginForm({
  nextPath,
  notice,
  reason,
}: {
  nextPath?: string;
  notice?: string;
  reason?: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"password" | "code">("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [report, setReport] = useState<DeliveryReportData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(notice ?? (reason === "session_revoked" ? "Your session was ended. Please sign in again." : null));
  const [loading, setLoading] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const cooldown = useCountdown(0);

  const destination = safeRedirectPath(nextPath, "/dashboard");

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

  async function requestOtp() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", identifier }),
      });
      const data = (await res.json()) as DeliveryReportData & { ok?: boolean; generic?: boolean };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Could not send sign-in code.");
        return;
      }
      setOtpSent(true);
      if (data.generic) {
        setReport(null);
        setInfo(data.message ?? "If an account matches, a code has been sent.");
      } else {
        setReport(data);
        setInfo(null);
        cooldown.setSeconds(data.resendAfterSeconds ?? 60);
      }
    } catch {
      setError("Network error while requesting code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", identifier, code }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; redirectTo?: string };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Invalid or expired code.");
        return;
      }
      router.push(nextPath ? destination : (data.redirectTo ?? destination));
      router.refresh();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-lg space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_20px_50px_rgba(13,148,136,0.08)] sm:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to Lifecare</h1>
        <p className="mt-1 text-sm text-slate-500">
          Access your hospital workspace — menus, modules and permissions adapt to your role in real time.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => {
            setTab("password");
            setError(null);
          }}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            tab === "password" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Password
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("code");
            setError(null);
          }}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            tab === "code" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Email + SMS Code
        </button>
      </div>

      <ErrorBanner message={error} />
      <InfoBanner message={info} />

      {tab === "password" ? (
        <form onSubmit={(e) => void handlePasswordLogin(e)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email or phone number</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@hospital.org or +2348031234567"
              autoComplete="username"
              className={authInputClass}
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Password</label>
              <Link href="/forgot-password" className="text-xs font-semibold text-teal-700 hover:text-teal-800">
                Forgot password?
              </Link>
            </div>
            <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
          </div>
          <PrimarySubmit loading={loading}>Sign in</PrimarySubmit>
        </form>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Account email or phone number
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={identifier}
                disabled={otpSent}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@ksatria.health"
                className={authInputClass}
              />
              <button
                type="button"
                disabled={loading || !identifier || cooldown.seconds > 0}
                onClick={() => void requestOtp()}
                className="shrink-0 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {otpSent ? (cooldown.seconds > 0 ? `Resend (${cooldown.seconds}s)` : "Resend") : "Send code"}
              </button>
            </div>
            {otpSent && (
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setReport(null);
                  setCode("");
                }}
                className="mt-1.5 text-[11px] font-semibold text-teal-700 hover:underline"
              >
                Use a different account
              </button>
            )}
          </div>

          {report && <DeliveryReportPanel report={report} />}

          {otpSent && (
            <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
              <CodeInput value={code} onChange={setCode} />
              <PrimarySubmit loading={loading} disabled={code.length !== 6}>
                Verify & Sign in
              </PrimarySubmit>
            </form>
          )}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
        <span className="text-slate-500">New to Lifecare?</span>
        <div className="flex items-center gap-4">
          <Link href="/signup?mode=staff" className="font-semibold text-slate-700 hover:text-teal-700">
            Join hospital staff
          </Link>
          <Link href="/signup" className="font-semibold text-teal-700 hover:text-teal-800">
            Register hospital →
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <button
          type="button"
          onClick={() => setShowDemo((s) => !s)}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-slate-700"
        >
          <span>Demo accounts (click to fill credentials)</span>
          <span className="text-slate-400">{showDemo ? "−" : "+"}</span>
        </button>
        {showDemo && (
          <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setTab("password");
                  setIdentifier(acc.email);
                  setPassword(acc.password);
                  setError(null);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left hover:border-teal-300 hover:bg-teal-50"
              >
                <div className="text-[11px] font-semibold text-slate-800">{acc.label}</div>
                <div className="truncate text-[10px] text-slate-500">{acc.email}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
