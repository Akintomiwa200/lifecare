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
  return <section {...sectionProps} className={`rounded-[20px] border border-theme-border-strong bg-theme-surface shadow-[0_8px_22px_-18px_rgba(30,60,90,0.25)] ${className}`}>
    {(title || subtitle || action) && <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 ${headerClassName}`}>{(title || subtitle) && <div>{title && <h2 className="text-sm font-semibold text-slate-900">{title}</h2>}{subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}</div>}{action}</div>}
    <div className={`${bodyPadding} ${bodyClassName}`}>{children}</div>
  </section>;
}
