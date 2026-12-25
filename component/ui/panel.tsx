import type { HTMLAttributes, ReactNode } from "react";

export function Panel({ title, subtitle, action, children, className = "", headerClassName = "", bodyClassName = "", padding = "md", ...sectionProps }: {
  title?: ReactNode;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
  padding?: "none" | "sm" | "md" | "lg";
} & Omit<HTMLAttributes<HTMLElement>, "title">) {
  const bodyPadding = { none: "", sm: "p-3", md: "p-5", lg: "p-6" }[padding];
  return <section {...sectionProps} className={`rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}>
    {(title || subtitle || action) && <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 ${headerClassName}`}>{(title || subtitle) && <div>{title && <h2 className="text-sm font-semibold text-slate-900">{title}</h2>}{subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}</div>}{action}</div>}
    <div className={`${bodyPadding} ${bodyClassName}`}>{children}</div>
  </section>;
}
