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
        <aside className="@container relative hidden flex-col overflow-hidden rounded-[22px] bg-[radial-gradient(ellipse_70%_55%_at_18%_22%,var(--theme-accent-soft),transparent_62%),radial-gradient(ellipse_55%_48%_at_78%_18%,var(--theme-surface-tint),transparent_60%),radial-gradient(ellipse_60%_50%_at_72%_78%,var(--theme-accent-soft),transparent_62%),linear-gradient(165deg,var(--theme-primary),var(--theme-surface-tint)_55%,var(--theme-accent-soft))] p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:sticky lg:top-2 lg:flex lg:h-[calc(100vh-1rem)] xl:p-11">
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
              <div className="relative z-10 -ml-[1.15rem] mr-3 h-[clamp(6.4rem,24cqw,11.75rem)] w-[clamp(6.4rem,24cqw,11.75rem)] shrink-0" aria-hidden="true">
                <div className="absolute left-1/2 top-[68%] z-0 h-[62%] w-[78%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_50%_45%,var(--theme-accent-soft)_0%,color-mix(in_srgb,var(--theme-primary)_78%,transparent)_36%,color-mix(in_srgb,var(--theme-accent)_35%,transparent)_58%,transparent_74%)] blur-[14px]" />
                <div className="absolute inset-0 z-[1] rounded-full bg-[radial-gradient(circle_at_32%_26%,rgba(255,255,255,0.98)_0_7%,rgba(255,255,255,0.4)_15%,transparent_29%),radial-gradient(circle_at_72%_78%,rgba(255,255,255,0.55)_0_3%,transparent_10%),radial-gradient(circle_at_50%_42%,var(--theme-accent-soft)_0%,var(--theme-accent)_18%,var(--theme-primary)_38%,var(--theme-primary-hover)_65%,var(--theme-accent-soft)_100%)] shadow-[inset_0_-28px_32px_color-mix(in_srgb,var(--theme-primary)_62%,transparent),inset_16px_10px_22px_rgba(255,255,255,0.38),0_20px_36px_-16px_color-mix(in_srgb,var(--theme-primary)_45%,transparent)] after:absolute after:left-[18%] after:top-[11%] after:h-[26%] after:w-[48%] after:-rotate-24 after:rounded-full after:bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(255,255,255,0.08))] after:blur-[0.4px] after:content-['']" />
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
          <main className="relative flex flex-1 flex-col overflow-hidden rounded-[22px] border border-white/85 bg-[linear-gradient(180deg,var(--theme-surface-soft),var(--theme-surface)_58%,var(--theme-surface-muted))] px-6 py-7 shadow-[0_1px_3px_rgba(15,23,42,0.03)] before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(45deg,color-mix(in_srgb,var(--theme-primary)_8%,transparent)_25%,transparent_25%),linear-gradient(-45deg,color-mix(in_srgb,var(--theme-primary)_8%,transparent)_25%,transparent_25%),linear-gradient(45deg,transparent_75%,color-mix(in_srgb,var(--theme-accent)_8%,transparent)_75%),linear-gradient(-45deg,transparent_75%,color-mix(in_srgb,var(--theme-accent)_8%,transparent)_75%)] before:bg-[length:68px_68px] before:[background-position:0_0,0_34px,34px_-34px,-34px_0] before:[mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.95)_0%,rgba(0,0,0,0.45)_42%,rgba(0,0,0,0)_76%)] before:[-webkit-mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.95)_0%,rgba(0,0,0,0.45)_42%,rgba(0,0,0,0)_76%)] before:content-[''] sm:px-12 sm:py-10 lg:px-14">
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
