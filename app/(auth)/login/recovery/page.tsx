import type { Metadata } from "next";

import { AuthPanel } from "@/components/dashboard/auth-panel";
import { RecoveryFlow } from "@/components/dashboard/enrol-flow";

export const metadata: Metadata = { title: "Recovery" };
export const instant = false;

export default function RecoveryPage() {
  return (
    <AuthPanel
      name="Auth.recovery"
      command="auth --recover"
      title="Recover access"
      text="A backup code and a code from your authenticator app let you register a new passkey. All other sessions end."
    >
      <RecoveryFlow />
    </AuthPanel>
  );
}
