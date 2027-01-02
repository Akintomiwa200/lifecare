import { Activity, HeartPulse, Thermometer } from "lucide-react";

export function ClinicalVitalSigns({ value }: { value: string }) {
  const parts = value.split(/\s*[·;|]\s*/).filter(Boolean).map(part => {
    const label = /^(?:BP|blood pressure)\b/i.test(part) ? "Blood pressure"
      : /^(?:HR|heart rate)\b/i.test(part) ? "Heart rate"
      : /^(?:temp|temperature)\b/i.test(part) ? "Temperature"
      : /^(?:SpO2|oxygen saturation)\b/i.test(part) ? "Oxygen saturation" : "Observation";
    const detail = part.replace(/^(?:BP|blood pressure|HR|heart rate|temperature|temp|SpO2|oxygen saturation)\s*[:=]?\s*/i, "");
    return { label, value: label === "Observation" ? part : detail };
  });
  return <div className="grid gap-2 sm:grid-cols-2">
    {parts.map((part, i) => <div key={part.label + i} className="rounded-xl bg-theme-surface-tint p-3">
      <p className="flex items-center gap-1.5 text-xs text-theme-muted">
        {part.label === "Temperature" ? <Thermometer size={14} /> : part.label === "Heart rate" ? <HeartPulse size={14} /> : <Activity size={14} />}{part.label}
      </p>
      <p className="mt-1 break-words font-semibold">{part.value}</p>
    </div>)}
  </div>;
}
