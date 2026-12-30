"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Building2, Users } from "lucide-react";
import { PLANS } from "@/lib/domain/plans";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, SELF_SIGNUP_ROLES } from "@/lib/auth/roles";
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

export function SignupForm({
  initialMode,
  initialCode,
}: {
  initialMode: "hospital" | "staff";
  initialCode?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"hospital" | "staff">(initialMode);
  const [step, setStep] = useState<"form" | "verify" | "pending">("form");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [report, setReport] = useState<DeliveryReportData | null>(null);
  const [code, setCode] = useState("");
  const [emailForVerify, setEmailForVerify] = useState("");
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const cooldown = useCountdown(0);

  // Hospital fields
  const [hospitalName, setHospitalName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [hospitalPhone, setHospitalPhone] = useState("");
  const [plan, setPlan] = useState("PROFESSIONAL");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [hospitalPassword, setHospitalPassword] = useState("");

  // Staff fields
  const [hospitalCode, setHospitalCode] = useState(initialCode ?? "");
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPhone, setStaffPhone] = useState("");
  const [staffRole, setStaffRole] = useState<string>("DOCTOR");
  const [department, setDepartment] = useState("");
  const [staffPassword, setStaffPassword] = useState("");

  function switchMode(next: "hospital" | "staff") {
    setMode(next);
    setStep("form");
    setError(null);
    setInfo(null);
    setReport(null);
    setCode("");
  }

  async function handleSubmitSignup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload =
        mode === "hospital"
          ? {
              mode: "hospital",
              hospitalName,
              city,
              address,
              country,
              phone: hospitalPhone || adminPhone,
              plan,
              adminName,
              adminEmail,
              adminPhone,
              password: hospitalPassword,
            }
          : {
              mode: "staff",
              hospitalCode,
              name: staffName,
              email: staffEmail,
              phone: staffPhone,
              role: staffRole,
              department,
              password: staffPassword,
            };

      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as DeliveryReportData & { ok?: boolean };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Could not start signup.");
        return;
      }
      setReport(data);
      setEmailForVerify(mode === "hospital" ? adminEmail : staffEmail);
      setInfo(data.message ?? null);
      setStep("verify");
      cooldown.setSeconds(data.resendAfterSeconds ?? 60);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailForVerify, code }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        pendingApproval?: boolean;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Verification failed.");
        return;
      }
      setVerifyMessage(data.message ?? "Verified!");
      if (data.pendingApproval) {
        setStep("pending");
        return;
      }
      router.push(data.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Network error while verifying code.");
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
        body: JSON.stringify({ purpose: "SIGNUP", identifier: emailForVerify }),
      });
      const data = (await res.json()) as DeliveryReportData & { ok?: boolean };
      if (!res.ok || !data.ok) {
        setError(data.message ?? "Could not resend code.");
        return;
      }
      setReport(data);
      setInfo("A fresh code has been sent to your email and phone.");
      cooldown.setSeconds(data.resendAfterSeconds ?? 60);
    } catch {
      setError("Network error while resending code.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-2xl space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_20px_50px_rgba(13,148,136,0.08)] sm:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your Lifecare account</h1>
        <p className="mt-1 text-sm text-slate-500">
          Open a new hospital tenant on Lifecare SaaS, or join your hospital team with its join code.
        </p>
      </div>

      {step === "form" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => switchMode("hospital")}
            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
              mode === "hospital"
                ? "border-teal-500 bg-teal-50 ring-1 ring-teal-500"
                : "border-slate-200 hover:border-teal-200"
            }`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Building2 size={20} />
            </span>
            <span>
              <span className="block text-sm font-bold text-slate-900">Register a Hospital</span>
              <span className="mt-0.5 block text-xs text-slate-500">
                New tenant workspace + Hospital Admin account (14-day free trial).
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => switchMode("staff")}
            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
              mode === "staff"
                ? "border-teal-500 bg-teal-50 ring-1 ring-teal-500"
                : "border-slate-200 hover:border-teal-200"
            }`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-white">
              <Users size={20} />
            </span>
            <span>
              <span className="block text-sm font-bold text-slate-900">Join Hospital Staff</span>
              <span className="mt-0.5 block text-xs text-slate-500">
                Use your hospital&apos;s join code (e.g. KSH-LAGOS) and pick your role.
              </span>
            </span>
          </button>
        </div>
      )}

      <ErrorBanner message={error} />
      <InfoBanner message={info} />

      {step === "form" && mode === "hospital" && (
        <form onSubmit={(e) => void handleSubmitSignup(e)} className="space-y-5">
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Choose SaaS plan</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PLANS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlan(p.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    plan === p.id
                      ? "border-teal-500 bg-teal-50 ring-1 ring-teal-500"
                      : "border-slate-200 hover:border-teal-200"
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{p.name}</div>
                  <div className="mt-0.5 text-lg font-extrabold text-teal-700">
                    ${p.monthlyPriceCents / 100}
                    <span className="text-[11px] font-normal text-slate-500">/mo</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">Up to {p.maxStaff} staff</div>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">All new hospitals start with a 14-day full-feature trial.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Hospital / Clinic name *</label>
              <input required value={hospitalName} onChange={(e) => setHospitalName(e.target.value)} placeholder="Cedar Crest Specialist Hospital" className={authInputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">City</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Lagos" className={authInputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Country</label>
              <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Nigeria" className={authInputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Hospital address</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="14 Adeola Odeku Street, Victoria Island" className={authInputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Hospital switchboard phone</label>
              <input value={hospitalPhone} onChange={(e) => setHospitalPhone(e.target.value)} placeholder="+234 1 234 5678" className={authInputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Hospital Admin full name *</label>
              <input required value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Dr. Funke Adeyemi" className={authInputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Admin email (receives code) *</label>
              <input type="email" required value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="admin@cedarcrest.org" className={authInputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Admin phone for SMS code *</label>
              <input type="tel" required value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} placeholder="+234 803 123 4567" className={authInputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password *</label>
              <PasswordInput value={hospitalPassword} onChange={setHospitalPassword} minLength={8} placeholder="Min 8 characters with a letter and a number" autoComplete="new-password" />
              <p className="mt-1 text-[11px] text-slate-500">At least 8 characters, including a letter and a number.</p>
            </div>
          </div>

          <PrimarySubmit loading={loading}>Continue — send verification code to Email & SMS</PrimarySubmit>
        </form>
      )}

      {step === "form" && mode === "staff" && (
        <form onSubmit={(e) => void handleSubmitSignup(e)} className="space-y-4">
          <div className="rounded-xl border border-teal-100 bg-teal-50/70 p-3.5 text-xs text-teal-900">
            Ask your Hospital Administrator for your hospital&apos;s <strong>join code</strong>. Demo codes:{" "}
            {["KSH-LAGOS", "MPH-ABUJA", "SMH-PHC"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setHospitalCode(c)}
                className="ml-1.5 rounded bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-teal-800 hover:bg-teal-100"
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Hospital join code *</label>
              <input required value={hospitalCode} onChange={(e) => setHospitalCode(e.target.value.toUpperCase())} placeholder="KSH-LAGOS" className={`${authInputClass} font-mono uppercase`} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Your role *</label>
              <select value={staffRole} onChange={(e) => setStaffRole(e.target.value)} className={authInputClass}>
                {SELF_SIGNUP_ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">{ROLE_DESCRIPTIONS[staffRole as keyof typeof ROLE_DESCRIPTIONS]}</p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Full name *</label>
              <input required value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Dr. Chidi Eze" className={authInputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email (receives code) *</label>
              <input type="email" required value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} placeholder="chidi.eze@hospital.org" className={authInputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Phone for SMS code *</label>
              <input type="tel" required value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} placeholder="+234 809 000 1111" className={authInputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Department (optional)</label>
              <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Cardiology, Laboratory, Front Desk…" className={authInputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password *</label>
              <PasswordInput value={staffPassword} onChange={setStaffPassword} minLength={8} autoComplete="new-password" />
              <p className="mt-1 text-[11px] text-slate-500">Min 8 characters, including a letter and a number.</p>
            </div>
          </div>

          <PrimarySubmit loading={loading}>Continue — send verification code to Email & SMS</PrimarySubmit>
        </form>
      )}

      {step === "verify" && (
        <form onSubmit={(e) => void handleVerify(e)} className="space-y-4">
          {report && <DeliveryReportPanel report={report} />}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Enter 6-digit verification code</label>
            <CodeInput value={code} onChange={setCode} />
            <p className="mt-1.5 text-center text-[11px] text-slate-500">
              Sent to <strong>{emailForVerify}</strong> and your phone. Expires in 10 minutes (max 5 attempts).
            </p>
          </div>
          <PrimarySubmit loading={loading} disabled={code.length !== 6}>
            Verify Email & SMS — Activate Account
          </PrimarySubmit>
          <div className="flex items-center justify-between text-xs">
            <button type="button" onClick={() => setStep("form")} className="font-semibold text-slate-600 hover:text-slate-900">
              ← Edit details
            </button>
            <button
              type="button"
              disabled={loading || cooldown.seconds > 0}
              onClick={() => void handleResend()}
              className="font-semibold text-teal-700 hover:text-teal-800 disabled:text-slate-400"
            >
              {cooldown.seconds > 0 ? `Resend code in ${cooldown.seconds}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      {step === "pending" && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-2xl">⏳</div>
          <h2 className="text-lg font-bold text-slate-900">Email & phone verified — awaiting approval</h2>
          <p className="text-sm text-slate-600">{verifyMessage}</p>
          <p className="text-xs text-slate-500">
            Your Hospital Administrator has been notified in real time. Once they approve your account from Staff &amp; Approvals, you can sign in.
          </p>
          <Link
            href="/login"
            className="inline-block rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Go to Sign in
          </Link>
        </div>
      )}

      <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-teal-700 hover:text-teal-800">
          Sign in here
        </Link>
      </div>
    </div>
  );
}
