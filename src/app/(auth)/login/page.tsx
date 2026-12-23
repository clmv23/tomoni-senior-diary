import type { Metadata } from "next";
import Link from "next/link";
import { logIn } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { link } = await searchParams;
  return (
    <AuthPage title="Welcome back" description="Your diary is private. Other students can't read it.">
      <AuthForm
        action={logIn}
        fields={["email", "password"]}
        submitLabel="Log in"
        notice={
          link === "expired"
            ? "That email link didn't work. Try logging in, or ask for a new link."
            : undefined
        }
      />
      <div className="mt-5 flex flex-wrap justify-between gap-x-6">
        <Link className="py-2 underline" href="/signup">Create an account</Link>
        <Link className="py-2 underline" href="/forgot-password">Forgot password?</Link>
      </div>
    </AuthPage>
  );
}
