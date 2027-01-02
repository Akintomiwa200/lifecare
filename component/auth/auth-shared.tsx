"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageSquare,
  Terminal,
} from "lucide-react";

export type DeliveryInfo = {
  channel: string;
  provider: string;
  delivered: boolean;
  simulated: boolean;
  detail: string;
};

export type DeliveryReportData = {
  challengeId?: string;
  maskedEmail?: string;
  maskedPhone?: string;
  email?: DeliveryInfo;
  sms?: DeliveryInfo;
  expiresInSeconds?: number;
  resendAfterSeconds?: number;
  devCode?: string;
  message?: string;
};

export function AuthLogoMark() {
  return (
    <Link
      href="/"
      aria-label="Lifecare home"
      className="inline-flex h-12 w-12 items-center justify-center rounded-[15px] border border-white/90 bg-white text-teal-600 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.14),0_2px_6px_-2px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-8px_rgba(13,148,136,0.22)]"
    >
      <Activity size={22} strokeWidth={2.4} />
    </Link>
  );
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200/80 bg-rose-50/90 px-4 py-3 text-xs font-medium text-rose-800 shadow-[0_1px_2px_rgba(225,29,72,0.04)]">
      <AlertCircle size={15} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function InfoBanner({
  message,
  tone = "teal",
}: {
  message: string | null;
  tone?: "teal" | "amber";
}) {
  if (!message) return null;
  const cls =
    tone === "amber"
      ? "border-amber-200/80 bg-amber-50/90 text-amber-900"
      : "border-teal-200/80 bg-teal-50/85 text-teal-900";
  return (
    <div className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium ${cls}`}>
      <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function IconInput({
  icon,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  icon: ReactNode;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
        {icon}
      </span>
      <input {...props} className={`${authInputClass} pl-10 ${className}`} />
    </div>
  );
}

export function PasswordInput({
  value,
  onChange,
  placeholder = "••••••••",
  autoComplete,
  minLength,
  required = true,
  withIcon = true,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
  required?: boolean;
  withIcon?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      {withIcon && (
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
          <Lock size={16} strokeWidth={1.9} />
        </span>
      )}
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={minLength}
        required={required}
        className={`${authInputClass} ${withIcon ? "pl-10" : ""} pr-11`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition hover:text-slate-700"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

export function CodeInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="\d{6}"
      maxLength={6}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      placeholder="000000"
      autoComplete="one-time-code"
      className="w-full rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-center font-mono text-2xl font-semibold tracking-[0.45em] text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)] outline-none transition placeholder:text-slate-300 focus:border-teal-400 focus:ring-4 focus:ring-teal-500/10"
    />
  );
}

export function DeliveryReportPanel({ report }: { report: DeliveryReportData }) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/75 bg-white/80 p-4 backdrop-blur-xs">
      <div className="text-xs font-semibold text-slate-800">
        Verification code sent to both channels:
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
            <Mail size={13} className="text-teal-600" /> Email
          </div>
          <div className="mt-1 truncate text-xs font-medium text-slate-900">
            {report.maskedEmail ?? "—"}
          </div>
          {report.email && (
            <div className="mt-1.5">
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  report.email.simulated
                    ? "bg-amber-100 text-amber-800"
                    : report.email.delivered
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                }`}
              >
                {report.email.simulated
                  ? `Simulated (${report.email.provider})`
                  : report.email.delivered
                    ? `Sent (${report.email.provider})`
                    : `Failed (${report.email.provider})`}
              </span>
              <p className="mt-1 text-[10px] leading-snug text-slate-500">{report.email.detail}</p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
            <MessageSquare size={13} className="text-teal-600" /> SMS
          </div>
          <div className="mt-1 truncate text-xs font-medium text-slate-900">
            {report.maskedPhone ?? "—"}
          </div>
          {report.sms && (
            <div className="mt-1.5">
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  report.sms.simulated
                    ? "bg-amber-100 text-amber-800"
                    : report.sms.delivered
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                }`}
              >
                {report.sms.simulated
                  ? `Simulated (${report.sms.provider})`
                  : report.sms.delivered
                    ? `Sent (${report.sms.provider})`
                    : `Failed (${report.sms.provider})`}
              </span>
              <p className="mt-1 text-[10px] leading-snug text-slate-500">{report.sms.detail}</p>
            </div>
          )}
        </div>
      </div>

      {report.devCode && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs text-amber-900">
            <Terminal size={14} className="shrink-0" />
            <span>
              <strong>Dev code:</strong>{" "}
              <code className="rounded-md bg-white px-2 py-0.5 font-mono text-sm font-bold tracking-widest text-slate-900">
                {report.devCode}
              </code>
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(report.devCode ?? "")}
            className="shrink-0 text-[11px] font-semibold text-amber-800 underline hover:text-amber-950"
          >
            Copy
          </button>
        </div>
      )}
    </div>
  );
}

export function useCountdown(initial = 0) {
  const [seconds, setSeconds] = useState(initial);
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [seconds]);
  return { seconds, setSeconds };
}

export const AUTH_PILL_CTA_CLASSES =
  "bg-[linear-gradient(160deg,color-mix(in_srgb,var(--theme-primary)_55%,var(--theme-ink)),color-mix(in_srgb,var(--theme-primary)_35%,var(--theme-ink)))] shadow-[inset_0_1px_1px_rgba(255,255,255,0.42),inset_0_-2px_6px_color-mix(in_srgb,var(--theme-ink)_25%,transparent),0_12px_26px_-10px_color-mix(in_srgb,var(--theme-primary)_55%,transparent)] enabled:hover:bg-[linear-gradient(160deg,color-mix(in_srgb,var(--theme-primary)_65%,var(--theme-ink)),color-mix(in_srgb,var(--theme-primary-hover)_45%,var(--theme-ink)))] enabled:hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),inset_0_-2px_6px_color-mix(in_srgb,var(--theme-ink)_22%,transparent),0_14px_30px_-10px_color-mix(in_srgb,var(--theme-primary)_65%,transparent)] enabled:active:translate-y-[0.5px]";

export function PrimarySubmit({
  loading,
  children,
  disabled,
  onClick,
  type = "submit",
}: {
  loading?: boolean;
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  type?: "submit" | "button";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${AUTH_PILL_CTA_CLASSES} w-full cursor-pointer rounded-full px-5 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none`}
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}

export function AuthDivider({ label = "Or Continue With" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-slate-200/80" />
      <span className="text-[11px] font-medium text-slate-400">{label}</span>
      <span className="h-px flex-1 bg-slate-200/80" />
    </div>
  );
}

export const authInputClass =
  "w-full rounded-xl border border-slate-200/75 bg-white/95 px-3.5 py-2.5 text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)] outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-500/10";
