"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Patient } from "@/lib/domain/types";
import { patientFullName, patientHref, patientInitials } from "./patient-utils";

export function PatientPageHeading({ patient, title, description, icon, action }: {
  patient: Patient; title: string; description: string; icon: ReactNode; action?: ReactNode;
}) {
  return <header className="rounded-[24px] border border-theme-border bg-theme-surface/90 p-5 sm:p-6">
    <Link href={patientHref(patient.id)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-theme-muted hover:text-theme-ink">
      <ArrowLeft size={14} /> Patient overview
    </Link>
    <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-theme-accent-soft text-theme-ink">{icon}</span>
        <div><h1 className="text-2xl font-bold tracking-tight text-theme-ink sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-theme-muted">{description}</p></div>
      </div>
      {action}
    </div>
    <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-theme-surface-tint py-1 pr-3 pl-1 text-xs">
      <span className="grid size-6 place-items-center rounded-full bg-theme-accent-soft font-bold">{patientInitials(patient)}</span>
      <strong>{patientFullName(patient)}</strong><span className="text-theme-muted">{patient.mrn}</span>
    </div>
  </header>;
}
