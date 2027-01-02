import { redirect } from "next/navigation";

export const instant = false;

export default async function DashboardNewAppointmentAlias({
  searchParams,
}: PageProps<"/dashboard/appointments/new">) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") qs.set(key, value);
  }
  const suffix = qs.toString();
  redirect(`/modules/patient/online-registration/new${suffix ? `?${suffix}` : ""}`);
}
