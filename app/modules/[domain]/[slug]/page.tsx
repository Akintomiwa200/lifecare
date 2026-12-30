import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ScopedShell } from "@/component/shared/scoped-shell";
import { ModuleWorkspace } from "@/component/modules/module-workspace";
import { getModule } from "@/lib/domain/domains";
import { requireViewer, viewerCanAccessModule } from "@/lib/auth/dal";

export const instant = false;

export default async function ModulePage({
  params,
}: PageProps<"/modules/[domain]/[slug]">) {
  await connection();
  const viewer = await requireViewer();
  const { domain, slug } = await params;
  const moduleDef = getModule(slug);
  if (!moduleDef || moduleDef.domain !== domain) notFound();

  if (!viewerCanAccessModule(viewer, slug)) {
    redirect("/dashboard");
  }

  return (
    <ScopedShell>
      <ModuleWorkspace module={moduleDef} />
    </ScopedShell>
  );
}
