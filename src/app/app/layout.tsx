import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth";
import { WorkspaceProvider } from "@/components/shell/workspace-context";
import { AppShell } from "@/components/shell/app-shell";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login");
  }

  return (
    <WorkspaceProvider initialUser={auth.user} initialBusiness={auth.business}>
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  );
}
