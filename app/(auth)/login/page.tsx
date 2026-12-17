import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthPanel } from "@/components/dashboard/auth-panel";
import { SignIn } from "@/components/dashboard/sign-in";
import { getOwner } from "@/server/auth/owner";

export const metadata: Metadata = { title: "Login" };
export const instant = false;

export default async function LoginPage() {
  if (await getOwner()) redirect("/dashboard");

  return (
    <AuthPanel
      name="Auth.passkey"
      command="auth --method webauthn"
      title="Passkey Command Gate"
      text="The private dashboard opens with a passkey only. There are no passwords and no sign-up."
    >
      <SignIn />
      <Link
        href="/login/recovery"
        className="self-start font-mono text-label-md text-neuron hover:text-signal"
      >
        Lost your passkey? Use a backup code
      </Link>
    </AuthPanel>
  );
}
