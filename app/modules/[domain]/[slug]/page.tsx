import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/component/shared/app-shell";
import { ModuleWorkspace } from "@/component/modules/module-workspace";
import { getModule } from "@/lib/domain/domains";
import { getSnapshot } from "@/service";

export const instant = false;

export default async function ModulePage({
  params,
}: PageProps<"/modules/[domain]/[slug]">) {
  await connection();
  const { domain, slug } = await params;
  const moduleDef = getModule(slug);
  if (!moduleDef || moduleDef.domain !== domain) notFound();

  const snapshot = await getSnapshot();

  return (
    <AppShell initialSnapshot={snapshot}>
      <ModuleWorkspace module={moduleDef} />
    </AppShell>
  );
}
