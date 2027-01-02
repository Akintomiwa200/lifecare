"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Menu, X } from "lucide-react";
import { SiteButton } from "./primitives";

export type NavigationItem = { label: string; href: string };

export const MARKETING_NAV_ITEMS: readonly NavigationItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Features", href: "/features" },
  { label: "Pricing", href: "/pricing" },
  { label: "Contact Us", href: "/contact" },
];

const DEFAULT_ACTION: NavigationItem = { label: "Sign up", href: "/signup" };

/**
 * Shared optimistic navigation target store.
 *
 * Under Next.js Cache Components, previous route segments can be kept mounted inside
 * hidden React <Activity> boundaries where component useState is frozen. Keeping the
 * pending click target in a module-level store (cleared globally when the route commits
 * or on popstate) ensures reactivated cached pages never show a stale active link.
 */
const pendingListeners = new Set<() => void>();
let pendingTarget: string | null = null;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;

function getPendingTarget(): string | null {
  return pendingTarget;
}

function getServerPendingTarget(): string | null {
  return null;
}

function subscribePending(listener: () => void): () => void {
  pendingListeners.add(listener);
  return () => {
    pendingListeners.delete(listener);
  };
}

function emitPendingChange() {
  for (const listener of pendingListeners) listener();
}

function setPendingTarget(href: string | null) {
  if (pendingTimer !== null) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  if (pendingTarget === href) return;
  pendingTarget = href;
  emitPendingChange();
}

function startPendingTarget(href: string) {
  setPendingTarget(href);
  // Safety fallback if navigation is aborted before pathname commits.
  pendingTimer = setTimeout(() => {
    if (pendingTarget === href) setPendingTarget(null);
  }, 10_000);
}

function cleanPath(value: string): string {
  const withoutHash = value.split("#")[0] || "/";
  const withoutQuery = withoutHash.split("?")[0] || "/";
  if (withoutQuery.length > 1 && withoutQuery.endsWith("/")) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery;
}

function matchesItem(item: NavigationItem, target: string): boolean {
  if (item.href.startsWith("#")) {
    return target === item.href;
  }
  if (target.startsWith("#")) {
    return false;
  }
  const itemPath = cleanPath(item.href);
  const targetPath = cleanPath(target);
  if (itemPath === "/") {
    return targetPath === "/";
  }
  return targetPath === itemPath || targetPath.startsWith(`${itemPath}/`);
}

export function Navbar({
  brand = "lifecare",
  brandHref = "/",
  items = MARKETING_NAV_ITEMS,
  action = DEFAULT_ACTION,
  activeHref,
  className = "",
}: {
  brand?: string;
  brandHref?: string;
  items?: readonly NavigationItem[];
  action?: NavigationItem;
  /** Optional explicit active target override; defaults to live URL pathname. */
  activeHref?: string;
  className?: string;
}) {
  const pathname = usePathname();
  const pendingHref = useSyncExternalStore(subscribePending, getPendingTarget, getServerPendingTarget);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Render-phase adjustment (no effect setState): close mobile menu on committed route change.
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Clear optimistic target globally as soon as pathname commits or browser Back/Forward fires.
  useEffect(() => {
    setPendingTarget(null);
    const onPopState = () => {
      setPendingTarget(null);
      setOpen(false);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [pathname]);

  const currentPath = pathname ?? "/";
  const activeTarget = pendingHref ?? activeHref ?? currentPath;

  function handleItemClick(item: NavigationItem) {
    // Immediate real-time highlight on click, before route transition commits.
    startPendingTarget(item.href);
    setOpen(false);
  }

  return (
    <header className={`fixed inset-x-0 top-0 z-50 px-4 py-3 sm:px-6 ${className}`}>
      <nav
        aria-label="Main navigation"
        className={`relative mx-auto flex max-w-6xl items-center justify-between rounded-full border border-white/80 px-5 py-2.5 backdrop-blur-md transition-all duration-200 sm:px-7 ${
          scrolled || open
            ? "bg-white/95 shadow-[0_10px_32px_rgba(30,60,90,0.1)]"
            : "bg-white/75 shadow-[0_8px_28px_rgba(30,60,90,0.07)]"
        }`}
      >
        <Link
          href={brandHref}
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 text-lg font-semibold tracking-tight text-theme-ink"
          aria-label={`${brand} home`}
        >
          <Activity className="text-theme-primary" size={21} strokeWidth={2.7} />
          <span>{brand}</span>
        </Link>

        <div className="hidden items-center gap-1.5 md:flex lg:gap-2">
          {items.map((item) => {
            const active = matchesItem(item, activeTarget);
            return (
              <Link
                key={item.href}
                href={item.href}
                data-nav-link={item.href}
                data-active={active ? "true" : "false"}
                aria-current={active ? "page" : undefined}
                onClick={() => handleItemClick(item)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary ${
                  active
                    ? "bg-theme-surface-tint font-semibold text-theme-ink shadow-[inset_0_0_0_1px_var(--theme-border-strong)]"
                    : "font-medium text-slate-600 hover:bg-theme-surface-soft hover:text-theme-ink"
                }`}
              >
                {active && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-theme-primary" />}
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-full px-3.5 py-2 text-xs font-semibold text-theme-body hover:bg-theme-surface-soft hover:text-theme-ink sm:inline-flex"
          >
            Log in
          </Link>
          <div className="hidden sm:block">
            <SiteButton href={action.href} size="sm">
              {action.label}
            </SiteButton>
          </div>
          <button
            type="button"
            className="rounded-full p-2 text-slate-700 hover:bg-white md:hidden"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {open && (
          <div
            id="mobile-navigation"
            className="absolute left-0 right-0 top-[calc(100%+8px)] rounded-2xl border border-theme-border bg-theme-surface p-3 shadow-xl md:hidden"
          >
            <div className="grid gap-1">
              {items.map((item) => {
                const active = matchesItem(item, activeTarget);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-nav-link={item.href}
                    data-active={active ? "true" : "false"}
                    aria-current={active ? "page" : undefined}
                    onClick={() => handleItemClick(item)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition ${
                      active
                        ? "bg-theme-surface-tint font-semibold text-theme-ink"
                        : "text-slate-700 hover:bg-theme-surface-soft hover:text-theme-ink"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-theme-primary" />}
                  </Link>
                );
              })}
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-theme-surface-soft"
              >
                Log in
              </Link>
              <SiteButton href={action.href} size="sm" className="mt-1" onClick={() => setOpen(false)}>
                {action.label}
              </SiteButton>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
