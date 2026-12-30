"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Mail, MessageSquare, Terminal } from "lucide-react";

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

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function InfoBanner({ message, tone = "teal" }: { message: string | null; tone?: "teal" | "amber" }) {
  if (!message) return null;
  const cls =
    tone === "amber"
      ? "border-amber-200 bg-amber-50 text-amber-900"
      : "border-teal-200 bg-teal-50 text-teal-900";
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${cls}`}>
      <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
  minLength,
  required = true,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
  required?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={minLength}
        required={required}
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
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
      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.5em] text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
    />
  );
}

export function DeliveryReportPanel({ report }: { report: DeliveryReportData }) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="text-xs font-semibold text-slate-800">
        Verification code sent to both channels:
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
            <Mail size={13} className="text-teal-600" /> Email
          </div>
          <div className="mt-1 text-xs font-medium text-slate-900">{report.maskedEmail ?? "—"}</div>
          {report.email && (
            <div className="mt-1.5">
              <span
                className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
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

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
            <MessageSquare size={13} className="text-teal-600" /> SMS
          </div>
          <div className="mt-1 text-xs font-medium text-slate-900">{report.maskedPhone ?? "—"}</div>
          {report.sms && (
            <div className="mt-1.5">
              <span
                className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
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
        <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs text-amber-900">
            <Terminal size={14} />
            <span>
              <strong>Dev mode code</strong> (SMTP/SMS unconfigured or dev mode):{" "}
              <code className="rounded bg-white px-2 py-0.5 font-mono text-sm font-bold tracking-widest text-slate-900">
                {report.devCode}
              </code>
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(report.devCode ?? "")}
            className="text-[11px] font-semibold text-amber-800 underline hover:text-amber-950"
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
      className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}

export const authInputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15";
