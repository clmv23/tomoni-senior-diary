"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Field = "displayName" | "email" | "password" | "newPassword";

const FIELDS = {
  displayName: { name: "displayName", label: "Name", type: "text", autoComplete: "nickname", maxLength: 40 },
  email: { name: "email", label: "Email", type: "email", autoComplete: "email", maxLength: 254 },
  password: { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
  newPassword: {
    name: "password",
    label: "Password (at least 8 characters)",
    type: "password",
    autoComplete: "new-password",
    minLength: 8,
    maxLength: 72,
  },
} as const;

export function AuthForm({
  action,
  fields,
  submitLabel,
  notice,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  submitLabel: string;
  notice?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: notice });

  return (
    <form action={formAction} className="grid gap-5">
      {fields.map((field) => {
        const { label, ...input } = FIELDS[field];
        return (
          <div key={field} className="grid gap-2">
            <Label htmlFor={field}>{label}</Label>
            <Input
              id={field}
              required
              defaultValue={
                field === "email" || field === "displayName" ? state.values?.[field] : undefined
              }
              {...input}
            />
          </div>
        );
      })}
      <div aria-live="polite" className="empty:hidden">
        {state.error && <p className="font-bold text-destructive">{state.error}</p>}
        {state.message && <p className="rounded-md bg-sticky p-4">{state.message}</p>}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Please wait…" : submitLabel}
      </Button>
    </form>
  );
}
