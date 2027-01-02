"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight } from "lucide-react";

export type FooterColumn = { title: string; items: { label: string; href: string }[] };

const defaultColumns: FooterColumn[] = [
  { title: "Platform", items: [{ label: "Features", href: "/features" }, { label: "About", href: "/about" }, { label: "Pricing", href: "/pricing" }] },
  { title: "Explore", items: [{ label: "Home", href: "/" }, { label: "Live dashboard", href: "/dashboard" }, { label: "Request a demo", href: "/contact" }] },
  { title: "Get in touch", items: [{ label: "Contact Us", href: "/contact" }, { label: "Email us", href: "mailto:hello@lifecare.health" }] },
];

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color-mix(in_srgb,var(--theme-primary)_41%,var(--theme-ink))]";

const FOOTER_LINK =
  `inline-flex items-center gap-[3px] text-[0.8125rem] font-[550] text-theme-ink hover:underline hover:underline-offset-[3px] ${FOCUS_RING}`;

const subscribe = () => () => {};
const getClientYear = () => String(new Date().getFullYear());
const getServerYear = () => "2026";

export function Footer({
  brand = "lifecare",
  brandHref = "/",
  description = "Connected hospital operations, clinical care, and business performance in one platform.",
  columns = defaultColumns,
  className = "",
}: {
  brand?: string;
  brandHref?: string;
  description?: string;
  columns?: FooterColumn[];
  className?: string;
}) {
  // Read the current year only on the client, with a stable server snapshot
  // so prerendering under Cache Components never sees an unstable `new Date()`.
  const year = useSyncExternalStore(subscribe, getClientYear, getServerYear);

  return (
    <footer id="contact" className={`mx-[10px] mb-3 mt-0 overflow-hidden rounded-b-[18px] border border-t-0 border-theme-border-strong bg-[#f3f6f9] text-theme-ink shadow-[0_8px_20px_-12px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_47%,var(--theme-ink))_40%,transparent)] ${className}`}>
      <div className="relative isolate grid min-h-[clamp(260px,39vw,490px)] place-items-center bg-[radial-gradient(ellipse_at_24%_42%,color-mix(in_srgb,var(--theme-primary)_38%,var(--theme-surface))_0%,transparent_60%),radial-gradient(ellipse_at_78%_53%,color-mix(in_srgb,var(--theme-primary)_30%,var(--theme-surface))_0%,transparent_62%),linear-gradient(180deg,#f3f6f9_0%,color-mix(in_srgb,var(--theme-primary)_42%,var(--theme-surface))_44%,color-mix(in_srgb,var(--theme-primary)_33%,var(--theme-surface))_74%,#f3f6f9_100%)] px-6 pb-20 pt-12">
        <svg className="pointer-events-none absolute bottom-[-1px] z-[-1] h-[42%] w-full" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="lifecare-footer-back" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="color-mix(in srgb, var(--theme-primary) 71%, var(--theme-surface))" />
              <stop offset="1" stopColor="color-mix(in srgb, var(--theme-primary) 20%, var(--theme-surface))" />
            </linearGradient>
            <linearGradient id="lifecare-footer-front" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="color-mix(in srgb, var(--theme-primary) 42%, var(--theme-surface))" />
              <stop offset="1" stopColor="#f3f6f9" />
            </linearGradient>
          </defs>
          <path d="M0 145 C190 136 310 165 490 148 S790 125 975 112 C1080 102 1120 58 1230 43 S1360 25 1440 18 L1440 220 L0 220Z" fill="url(#lifecare-footer-back)" />
          <path d="M0 149 C180 136 330 160 480 146 S745 99 910 104 C1090 108 1210 161 1440 144 L1440 220 L0 220Z" fill="url(#lifecare-footer-front)" />
        </svg>
        <div className="text-center">
          <h2 className="[font-family:Georgia,'Times_New_Roman',serif] text-[clamp(1.8rem,3.4vw,3.3rem)] font-normal leading-[1.12] tracking-[-0.045em]">Bring clarity and connection<br /> to your hospital</h2>
          <Link href="/signup" className={`mt-5 inline-flex rounded-full bg-[color-mix(in_srgb,var(--theme-primary)_12%,var(--theme-ink))] px-[18px] py-2.5 text-[0.8125rem] font-semibold text-white hover:bg-[color-mix(in_srgb,var(--theme-primary)_29%,var(--theme-ink))] ${FOCUS_RING}`}>Start your workspace</Link>
        </div>
      </div>
      <div className="mx-auto grid max-w-[1080px] grid-cols-[1.15fr_1fr] gap-12 px-8 pb-[clamp(64px,10vw,140px)] pt-[clamp(38px,7vw,96px)] max-[700px]:grid-cols-1 max-[700px]:gap-8 max-[700px]:px-5 max-[700px]:pb-12 max-[700px]:pt-8">
        <div>
          <Link href={brandHref} className={`inline-flex items-center gap-[7px] text-lg font-[650] tracking-[-0.035em] ${FOCUS_RING}`}><Activity size={21} strokeWidth={2.7} aria-hidden="true" className="text-theme-primary-hover" />{brand}</Link>
          <p className="mt-2.5 max-w-[250px] text-[0.8125rem] leading-normal text-theme-body">{description}</p>
          <p className="mt-5 text-xs text-theme-muted">© {year} {brand}. All rights reserved.</p>
        </div>
        <nav aria-label="Footer navigation" className="grid grid-cols-3 gap-5 max-[700px]:gap-3">
          {columns.map((group) => (
            <div key={group.title}>
              <h2 className="text-[0.8125rem] font-medium text-theme-muted">{group.title}</h2>
              <ul className="mt-3 grid gap-[9px]">{group.items.map(({ label, href }) => (
                <li key={`${label}-${href}`}>{href.startsWith("mailto:") ? <a href={href} className={FOOTER_LINK}>{label}<ArrowUpRight size={12} aria-hidden="true" /></a> : <Link href={href} className={FOOTER_LINK}>{label}</Link>}</li>
              ))}</ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
