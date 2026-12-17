import type { Metadata } from "next";

import { AuthPanel } from "@/components/dashboard/auth-panel";
import { EnrolFlow } from "@/components/dashboard/enrol-flow";

export const metadata: Metadata = { title: "Enrol" };
export const instant = false;

export default function EnrolPage() {
  return (
    <AuthPanel
      name="Auth.enrol"
      command="pnpm owner:enrol"
      title="Register the first passkey"
      text="Run pnpm owner:enrol on your own machine and enter the code it prints. It works once, for 15 minutes."
    >
      <EnrolFlow />
    </AuthPanel>
  );
}
