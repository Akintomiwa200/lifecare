import { statusTone, type Tone } from "@/lib/utils/format";

const tones: Record<Tone, string> = {
  teal: "bg-teal-50 text-teal-700 border-teal-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
};
const dots: Record<Tone, string> = { teal: "bg-teal-500", blue: "bg-blue-500", amber: "bg-amber-500", violet: "bg-violet-500", rose: "bg-rose-500", emerald: "bg-emerald-500", slate: "bg-slate-400" };

export function Badge({ value, tone = "slate", dot = true, className = "" }: { value: string; tone?: Tone; dot?: boolean; className?: string }) {
  const resolved = tone === "slate" ? statusTone(value) : tone;
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${tones[resolved]} ${className}`}>{dot && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dots[resolved]}`} />}{value.replace(/_/g, " ")}</span>;
}
