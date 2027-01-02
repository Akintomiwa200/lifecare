"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckCircle2, Mail } from "lucide-react";
import {
  AuthLogoMark,
  AUTH_PILL_CTA_CLASSES,
  CodeInput,
  DeliveryReportPanel,
  ErrorBanner,
  IconInput,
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
    <div className="w-full space-y-6">
      <div className="space-y-4">
        <AuthLogoMark />
        <div>
          <h1 className="text-[1.85rem] font-bold leading-tight tracking-[-0.03em] text-slate-950">
            Reset Password
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
            We&apos;ll send one 6-digit verification code to both your email and SMS number.
          </p>
        </div>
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
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Account email or phone number
            </label>
            <IconInput
              icon={<Mail size={16} strokeWidth={1.9} />}
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="doctor@ksatria.health or +234..."
            />
          </div>
          <div className="pt-1">
            <PrimarySubmit loading={loading}>Send Reset Code</PrimarySubmit>
          </div>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={(e) => void handleReset(e)} className="space-y-4">
          {report && <DeliveryReportPanel report={report} />}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">6-digit reset code</label>
            <CodeInput value={code} onChange={setCode} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">New password</label>
            <PasswordInput
              value={newPassword}
              onChange={setNewPassword}
              minLength={8}
              placeholder="Min 8 characters with a letter and a number"
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">Confirm new password</label>
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              minLength={8}
              placeholder="Re-enter your new password"
              autoComplete="new-password"
            />
          </div>
          <div className="pt-1">
            <PrimarySubmit loading={loading} disabled={code.length !== 6}>
              Reset Password &amp; Sign Out All Devices
            </PrimarySubmit>
          </div>
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setStep("request")}
              className="font-semibold text-slate-500 hover:text-slate-900"
            >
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
        <div className="space-y-4 rounded-2xl border border-emerald-200/80 bg-white/90 p-6 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={24} />
          </div>
          <p className="text-sm font-semibold text-slate-900">{doneMessage}</p>
          <button
            type="button"
            onClick={() => {
              router.push("/login");
              router.refresh();
            }}
            className={`${AUTH_PILL_CTA_CLASSES} cursor-pointer rounded-full px-7 py-2.5 text-sm font-semibold text-white transition`}
          >
            Sign In with New Password
          </button>
        </div>
      )}

      <p className="text-center text-xs text-slate-500">
        Remembered your password?{" "}
        <Link href="/login" className="font-semibold text-slate-900 transition hover:text-teal-700">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
