"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Activity, ArrowLeft, ShieldCheck } from "lucide-react";

const AVATARS = [
  { src: "/images/avatar-doctor-1.jpg", alt: "Hospital physician" },
  { src: "/images/avatar-doctor-2.jpg", alt: "Clinical specialist" },
  { src: "/images/avatar-doctor-3.jpg", alt: "Pharmacist and nursing lead" },
];

export function AuthShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isSignup = pathname.startsWith("/signup");

  return (
    <div className="flex min-h-screen w-full items-stretch bg-theme-surface-tint p-1.5 text-theme-ink sm:p-2">
      <div className="grid w-full flex-1 grid-cols-1 gap-1.5 sm:gap-2 lg:grid-cols-2 lg:gap-2.5">
        {/* Left panel: wordmark wrapped around the glass orb and its orbit */}
        <aside className="auth-hero-wash relative hidden flex-col overflow-hidden rounded-[22px] p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:sticky lg:top-2 lg:flex lg:h-[calc(100vh-1rem)] xl:p-11">
          <div className="relative z-20 flex items-center justify-between">
            <Link
              href="/"
              aria-label="Back to home"
              className="group inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/65 text-slate-700 shadow-[0_6px_20px_rgba(15,23,42,0.06)] backdrop-blur-md transition hover:bg-white/90"
            >
              <ArrowLeft
                size={15}
                className="transition group-hover:-translate-x-0.5 group-hover:text-theme-body"
              />
            </Link>
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center">
            <div className="flex max-w-full items-center justify-center px-1">
              <span className="relative z-0 select-none text-[clamp(2.15rem,9.2cqw,5.2rem)] font-black leading-none tracking-[-0.065em] text-white [text-shadow:0_8px_24px_rgba(88,28,135,0.12)]">
                LIFECARE
              </span>
              <div className="auth-orbit z-10 -ml-[1.15rem] mr-3 shrink-0" aria-hidden="true">
                <div className="auth-orbit__glow" />
                <div className="auth-orbit__sphere" />
              </div>
              <span className="relative z-0 select-none text-[clamp(0.72rem,2.7cqw,1.5rem)] font-semibold tracking-[0.16em] text-white/70">
                SOFTWARE
              </span>
            </div>
          </div>

          <div className="relative z-10 max-w-md pb-2">
            <h2 className="text-[1.65rem] font-bold leading-tight tracking-[-0.03em] text-slate-950 xl:text-[1.85rem]">
              Intelligent Care Software
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              Coordinate clinical work, staff access, and hospital operations from one tenant-safe workspace across every interaction.
            </p>
          </div>
        </aside>

        {/* Right split column: main form card + bottom trust strip */}
        <div className="flex min-w-0 flex-col gap-1.5 sm:gap-2">
          <main className="auth-checker-card relative flex flex-1 flex-col overflow-hidden rounded-[22px] border border-white/85 px-6 py-7 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:px-12 sm:py-10 lg:px-14">
            {/* Compact back-to-home bar on mobile/tablet where left card is hidden */}
            <div className="relative z-10 mb-4 flex items-center justify-between lg:hidden">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200/70 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 backdrop-blur"
              >
                <Activity size={14} className="text-theme-accent-strong" strokeWidth={2.6} />
                <span>lifecare</span>
              </Link>
              <Link
                href={isSignup ? "/login" : "/signup"}
                className="text-xs font-semibold text-theme-body hover:text-theme-ink"
              >
                {isSignup ? "Sign in" : "Create account"}
              </Link>
            </div>
            <div
              className={`relative z-10 mx-auto flex w-full flex-1 flex-col justify-center ${
                isSignup ? "max-w-[620px]" : "max-w-[460px]"
              }`}
            >
              {children}
            </div>
          </main>

          {/* Bottom compact trust / platform card */}
          <footer className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-white/85 bg-theme-surface px-6 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:px-8">
            <div className="flex items-center gap-3.5">
              <div className="flex -space-x-2.5">
                {AVATARS.map((avatar) => (
                  <Image
                    key={avatar.src}
                    src={avatar.src}
                    alt={avatar.alt}
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-full object-cover object-top ring-2 ring-white shadow-xs"
                  />
                ))}
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight text-slate-900">
                  29 HIS Modules
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  10 role-scoped workspaces &middot; tenant-isolated
                </div>
              </div>
            </div>

            <div className="hidden items-center gap-1.5 rounded-full border border-slate-200/70 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 sm:inline-flex">
              <ShieldCheck size={13} className="text-theme-accent-strong" />
              <span>Google OAuth &amp; Live RBAC</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
