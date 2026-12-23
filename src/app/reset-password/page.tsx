import type { Metadata } from "next";
import { changePassword } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";
import { requireUser } from "@/lib/user";

export const metadata: Metadata = { title: "New password" };

export default async function ResetPasswordPage() {
  await requireUser();
  return (
    <AuthPage title="Make a new password" description="You'll use this the next time you log in.">
      <AuthForm action={changePassword} fields={["newPassword"]} submitLabel="Save password" />
    </AuthPage>
  );
}
