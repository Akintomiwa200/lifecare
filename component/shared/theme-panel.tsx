"use client";

import { Check } from "lucide-react";
import { useTheme } from "./theme-provider";
import { Panel } from "../ui";

/**
 * Settings card for choosing the active color theme.
 * Applies immediately through ThemeContext (CSS variables on <html>) and persists
 * to localStorage so it is restored before first paint on the next visit.
 */
export function ThemeSettingsPanel({ className = "" }: { className?: string }) {
  const { theme, themes, setTheme } = useTheme();

  return (
    <Panel
      title="Appearance & Color Theme"
      subtitle="Personal display preference — applies immediately and is saved on this device."
      className={className}
    >
      <div
        role="radiogroup"
        aria-label="Color theme"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {themes.map((item) => {
          const selected = item.name === theme;
          const t = item.tokens;
          return (
            <button
              key={item.name}
              type="button"
              role="radio"
              aria-checked={selected}
              data-theme-option={item.name}
              onClick={() => setTheme(item.name)}
              className={`flex flex-col gap-3 rounded-xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                selected
                  ? "border-teal-500 bg-teal-50/60 ring-1 ring-teal-500"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="flex h-9 w-full items-center overflow-hidden rounded-lg border border-black/5"
                  style={{ backgroundColor: t.surfaceSoft }}
                  aria-hidden="true"
                >
                  <span className="h-full w-1/2" style={{ backgroundColor: t.primary }} />
                  <span className="h-full w-1/6" style={{ backgroundColor: t.accent }} />
                  <span className="h-full flex-1" style={{ backgroundColor: t.ink }} />
                </span>
                {selected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">{item.label}</div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">{item.description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
