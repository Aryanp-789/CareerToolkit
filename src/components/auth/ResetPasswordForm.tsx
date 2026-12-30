"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updatePassword } from "@/lib/auth/actions";
import type { AuthFormState } from "@/lib/auth/validation";
import { FormField, FormStatus } from "@/components/auth/FormField";

const initialState: AuthFormState = {};

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, initialState);
  return (
    <form className="form" action={action}>
      <FormStatus error={state.error} message={state.message} />
      <FormField label="New password" name="password" type="password" autoComplete="new-password" error={state.fieldErrors?.password} />
      <FormField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" error={state.fieldErrors?.confirmPassword} />
      <button className="btn" type="submit" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Saving..." : "Save new password"}
      </button>
      <p className="muted" style={{ margin: 0 }}>
        <Link href="/forgot-password">Request a new link</Link>
      </p>
    </form>
  );
}
