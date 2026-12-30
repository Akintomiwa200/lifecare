import Link from "next/link";
import { Activity, ShieldCheck, Smartphone, Mail, Globe2 } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4faf9] text-slate-900">
      <header className="border-b border-teal-900/5 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Activity size={20} />
            </span>
            <span>
              lifecare
              <span className="ml-2 hidden text-[11px] font-medium text-slate-500 sm:inline">
                Multi-Tenant Hospital SaaS
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/login" className="font-semibold text-slate-600 hover:text-teal-700">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800"
            >
              Register Hospital
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">{children}</main>

      <footer className="border-t border-teal-900/5 bg-white/60 px-4 py-5 text-center text-[11px] text-slate-500">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <span className="inline-flex items-center gap-1.5">
            <Mail size={13} className="text-teal-600" /> Email verification via Nodemailer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Smartphone size={13} className="text-teal-600" /> SMS verification (Africa&apos;s Talking sandbox / Twilio / Termii)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={13} className="text-teal-600" /> httpOnly sessions · Live RBAC · scrypt
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Globe2 size={13} className="text-teal-600" /> Tenant-isolated hospital workspaces
          </span>
        </div>
      </footer>
    </div>
  );
}
