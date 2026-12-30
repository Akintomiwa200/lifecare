"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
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

export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [report, setReport] = useState<DeliveryReportData | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const cooldown = useCountdown(0);

  async function requestReset() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const data = (await res.json()) as DeliveryReportData & { ok?: boolean; generic?: boolean };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Could not process request.");
        return;
      }
      setInfo(data.message ?? "If an account matches, a reset code was sent to email and SMS.");
      if (!data.generic) {
        setReport(data);
        cooldown.setSeconds(data.resendAfterSeconds ?? 60);
      } else {
        setReport(null);
      }
      setStep("reset");
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, code, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Password reset failed.");
        return;
      }
      setDoneMessage(data.message ?? "Password reset successful.");
      setStep("done");
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/resend-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "PASSWORD_RESET", identifier }),
      });
      const data = (await res.json()) as DeliveryReportData & { ok?: boolean };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Could not resend code.");
        return;
      }
      if (data.maskedEmail) setReport(data);
      setInfo(data.message ?? "If an account matches, a fresh code has been sent.");
      cooldown.setSeconds(data.resendAfterSeconds ?? 60);
    } catch {
      setError("Network error while resending code.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-lg space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_20px_50px_rgba(13,148,136,0.08)] sm:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-500">
          We&apos;ll send a single 6-digit verification code to <strong>both</strong> your email and SMS phone number.
          Resetting your password signs out all active sessions.
        </p>
      </div>

      <ErrorBanner message={error} />
      <InfoBanner message={info} />

      {step === "request" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void requestReset();
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Account email or phone number</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="doctor@ksatria.health or +234..."
              className={authInputClass}
            />
          </div>
          <PrimarySubmit loading={loading}>Send reset code to Email & SMS</PrimarySubmit>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={(e) => void handleReset(e)} className="space-y-4">
          {report && <DeliveryReportPanel report={report} />}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">6-digit reset code</label>
            <CodeInput value={code} onChange={setCode} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">New password</label>
            <PasswordInput value={newPassword} onChange={setNewPassword} minLength={8} autoComplete="new-password" />
            <p className="mt-1 text-[11px] text-slate-500">Min 8 characters, including a letter and a number.</p>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Confirm new password</label>
            <PasswordInput value={confirmPassword} onChange={setConfirmPassword} minLength={8} autoComplete="new-password" />
          </div>
          <PrimarySubmit loading={loading} disabled={code.length !== 6}>
            Reset Password & Sign Out All Devices
          </PrimarySubmit>
          <div className="flex items-center justify-between text-xs">
            <button type="button" onClick={() => setStep("request")} className="font-semibold text-slate-600 hover:text-slate-900">
              ← Change account
            </button>
            <button
              type="button"
              disabled={loading || cooldown.seconds > 0}
              onClick={() => void handleResend()}
              className="font-semibold text-teal-700 hover:text-teal-800 disabled:text-slate-400"
            >
              {cooldown.seconds > 0 ? `Resend in ${cooldown.seconds}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      {step === "done" && (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
          <div className="text-3xl">✅</div>
          <p className="text-sm font-semibold text-emerald-900">{doneMessage}</p>
          <button
            type="button"
            onClick={() => {
              router.push("/login");
              router.refresh();
            }}
            className="rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Sign in with new password
          </button>
        </div>
      )}

      <div className="border-t border-slate-100 pt-4 text-center text-xs">
        <Link href="/login" className="font-semibold text-teal-700 hover:text-teal-800">
          ← Back to sign in
        </Link>
      </div>
    </div>
  );
}
