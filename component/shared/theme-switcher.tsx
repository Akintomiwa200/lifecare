"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Palette } from "lucide-react";
import { useTheme } from "./theme-provider";

export function ThemeSwitcher({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { theme, tokens, themes, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && containerRef.current && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        aria-label="Change color theme"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="theme-switcher-menu"
        onClick={() => setOpen((prev) => !prev)}
        className={compact ? "inline-flex h-9 w-9 items-center justify-center rounded-full bg-theme-surface text-theme-body transition hover:bg-theme-surface-tint focus-visible:ring-2 focus-visible:ring-theme-primary" : "inline-flex h-9 items-center gap-2 rounded-full border border-theme-border-strong bg-theme-surface/85 px-2.5 text-xs font-medium text-theme-body shadow-xs backdrop-blur-sm transition hover:border-theme-primary hover:bg-theme-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary sm:px-3"}
      >
        <Palette size={15} className="shrink-0" style={{ color: tokens.primary }} />
        {!compact && <span className="hidden md:inline">Theme</span>}
        {!compact && <span
          className="h-3 w-3 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: tokens.primary }}
          aria-hidden="true"
        />}
      </button>

      {open && (
        <div
          id="theme-switcher-menu"
          role="menu"
          aria-label="Color themes"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-2xl border border-theme-border-strong bg-theme-surface p-2 shadow-[0_18px_44px_rgba(15,23,42,0.14)]"
        >
          <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            Color theme
          </p>
          {themes.map((item) => {
            const active = item.name === theme;
            return (
              <button
                key={item.name}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(item.name);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                  active ? "bg-theme-surface-tint" : "hover:bg-theme-surface-soft"
                }`}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-slate-200/80"
                  style={{ backgroundColor: item.tokens.surfaceSoft }}
                  aria-hidden="true"
                >
                  <span
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: item.tokens.primary }}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-slate-800">{item.label}</span>
                  <span className="block truncate text-[10.5px] text-slate-500">
                    {item.name === "sky" ? "Default (sections 2 & 3)" : item.description}
                  </span>
                </span>
                {active && <Check size={14} className="shrink-0 text-slate-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
