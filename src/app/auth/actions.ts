"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  error?: string;
  message?: string;
  values?: { email?: string; displayName?: string };
};

const email = z.email("Enter a valid email address.").max(254);
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters for your password.")
  .max(72, "Use 72 characters or fewer for your password.");

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

function authError(code: string | undefined) {
  switch (code) {
    case "invalid_credentials":
      return "Wrong email or password. Try again.";
    case "email_not_confirmed":
      return "Confirm your email first. Check your inbox for the link.";
    case "user_already_exists":
    case "email_exists":
      return "This email already has an account. Log in instead.";
    case "weak_password":
      return "That password is too easy to guess. Try a longer one.";
    case "same_password":
      return "Choose a password you haven't used here before.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many tries. Wait a few minutes, then try again.";
    default:
      return "Something went wrong. Check your connection and try again.";
  }
}

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email").trim() };
  const parsed = email.safeParse(values.email);
  const password = text(form, "password");
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  if (!password) return { error: "Enter your password.", values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data, password });
  if (error) return { error: authError(error.code), values };
  redirect("/dashboard");
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const values = {
    email: text(form, "email").trim(),
    displayName: text(form, "displayName").trim(),
  };
  const parsed = z
    .object({
      displayName: z.string().min(1, "Enter your name.").max(40, "Use 40 characters or fewer for your name."),
      email,
      password: newPassword,
    })
    .safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${env.siteUrl}/auth/callback`,
    },
  });
  if (error) return { error: authError(error.code), values };
  if (!data.session) {
    return { message: "Almost done! Open the link we sent to your email, using this same browser." };
  }
  redirect("/dashboard");
}

export async function sendResetLink(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email").trim() };
  const parsed = email.safeParse(values.email);
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${env.siteUrl}/auth/callback?next=reset-password`,
  });
  if (error) return { error: authError(error.code), values };
  return {
    message: "If that email has an account, a reset link is on its way. Open it in this same browser.",
  };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const parsed = newPassword.safeParse(text(form, "password"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) return { error: authError(error.code) };
  redirect("/dashboard");
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
