import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <AuthPage title="Start your senior diary" description="One page a day, just for you.">
      <AuthForm
        action={signUp}
        fields={["displayName", "email", "newPassword"]}
        submitLabel="Create account"
      />
      <p className="mt-5 py-2">
        Already have an account? <Link className="underline" href="/login">Log in</Link>
      </p>
    </AuthPage>
  );
}
