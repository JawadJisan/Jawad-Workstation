import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthPanel } from "@/components/dashboard/auth-panel";
import { SetupFlow } from "@/components/dashboard/setup-flow";
import { getOwner } from "@/server/auth/owner";

export const metadata: Metadata = { title: "Setup" };
export const instant = false;

export default async function SetupPage() {
  const owner = await getOwner();
  if (!owner) redirect("/login");
  if (owner.totpReady) redirect("/dashboard");

  return (
    <AuthPanel
      name="Auth.setup"
      command="auth --setup"
      title="Finish the setup"
      text="Link an authenticator app and save your backup codes. The dashboard opens after that."
    >
      <SetupFlow />
    </AuthPanel>
  );
}
