import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
type CommonProps = { children: ReactNode; variant?: Variant; size?: Size; className?: string };

const styles: Record<Variant, string> = { primary: "bg-teal-700 text-white hover:bg-teal-800", secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50", ghost: "bg-transparent text-slate-600 hover:bg-slate-100", danger: "bg-rose-600 text-white hover:bg-rose-700" };
const sizes: Record<Size, string> = { sm: "px-3 py-1.5 text-xs", md: "px-3.5 py-2 text-xs", lg: "px-4 py-2.5 text-sm" };
function buttonClasses(variant: Variant, size: Size, className: string) { return `inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${sizes[size]} ${className}`; }

export function Button({ children, href, variant = "primary", size = "md", className = "", ...buttonProps }: CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: string }) {
  const classes = buttonClasses(variant, size, className);
  if (href) return <Link href={href} aria-disabled={buttonProps.disabled} className={`${classes} ${buttonProps.disabled ? "pointer-events-none opacity-50" : ""}`}>{children}</Link>;
  return <button {...buttonProps} className={classes}>{children}</button>;
}

export function PrimaryButton({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) { return <Button variant="primary" {...props}>{children}</Button>; }
export function SecondaryButton({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) { return <Button variant="secondary" size="sm" {...props}>{children}</Button>; }
