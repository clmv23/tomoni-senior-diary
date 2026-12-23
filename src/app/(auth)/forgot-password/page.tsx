import type { Metadata } from "next";
import Link from "next/link";
import { sendResetLink } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthPage title="Forgot your password?" description="We'll email you a link to make a new one.">
      <AuthForm action={sendResetLink} fields={["email"]} submitLabel="Send reset link" />
      <p className="mt-5"><Link className="inline-block py-2 underline" href="/login">Back to log in</Link></p>
    </AuthPage>
  );
}
