import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteButton } from "./primitives";

export type PageHeroAction = { label: string; href: string };

/**
 * Shared hero header for marketing subpages (/about, /features, /pricing, /contact).
 * Includes top padding that clears the fixed pill navbar and follows active theme tokens.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  badge,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  description: string;
  primaryAction?: PageHeroAction;
  secondaryAction?: PageHeroAction;
  badge?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-theme-bg px-4 pb-14 pt-32 sm:px-6 sm:pb-20 sm:pt-40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[420px] bg-[radial-gradient(ellipse_at_top,var(--theme-surface-tint),transparent_72%)]"
      />
      <div className="relative mx-auto max-w-4xl text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-theme-border-strong bg-theme-surface-soft px-4 py-1.5 text-xs font-semibold text-theme-body">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-theme-primary" />
            {eyebrow}
          </span>
          {badge && (
            <span className="inline-flex items-center rounded-full bg-theme-primary px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm">
              {badge}
            </span>
          )}
        </div>

        <h1 className="mt-6 text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.035em] text-theme-ink sm:text-5xl lg:text-[3.65rem]">
          {title}
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-theme-body sm:text-lg sm:leading-8">
          {description}
        </p>

        {(primaryAction || secondaryAction) && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {primaryAction && (
              <SiteButton href={primaryAction.href} size="lg">
                {primaryAction.label}
                <ArrowRight size={16} aria-hidden="true" />
              </SiteButton>
            )}
            {secondaryAction && (
              <SiteButton href={secondaryAction.href} variant="quiet" size="lg">
                {secondaryAction.label}
              </SiteButton>
            )}
          </div>
        )}

        {children && <div className="mt-10">{children}</div>}

        <p className="mt-10 text-xs text-theme-muted">
          <Link href="/" className="font-medium text-theme-body transition hover:text-theme-ink">
            lifecare home
          </Link>
          <span aria-hidden="true" className="mx-2">/</span>
          <span>{eyebrow}</span>
        </p>
      </div>
    </section>
  );
}
