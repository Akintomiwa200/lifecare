import type { ReactNode } from "react";

export function Field({ label, children, id, hint, error, required = false, className = "" }: { label: string; children: ReactNode; id?: string; hint?: string; error?: string; required?: boolean; className?: string }) {
  return <div className={`flex flex-col gap-1.5 text-xs font-medium text-slate-600 ${className}`}><label htmlFor={id}>{label}{required && <span className="ml-1 text-rose-600" aria-hidden="true">*</span>}</label>{children}{error ? <span role="alert" className="font-normal text-rose-600">{error}</span> : hint ? <span className="font-normal text-slate-400">{hint}</span> : null}</div>;
}

export const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100";
export const textareaClass = `${inputClass} min-h-24 resize-y`;
