"use client";

import { useActionState } from "react";
import Link from "next/link";
import { adminSignIn } from "@/lib/auth/admin-actions";
import type { AuthFormState } from "@/lib/auth/validation";
import { FormField, FormStatus } from "@/components/auth/FormField";

const initialState: AuthFormState = {};

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminSignIn, initialState);
  return (
    <form className="form" action={action}>
      <FormStatus error={state.error} message={state.message} />
      <FormField label="Email" name="email" type="email" autoComplete="username" error={state.fieldErrors?.email} />
      <FormField label="Password" name="password" type="password" autoComplete="current-password" error={state.fieldErrors?.password} />
      <button className="btn" type="submit" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Verifying admin..." : "Admin log in"}
      </button>
      <p className="muted" style={{ margin: 0 }}>
        <Link href="/login">User login</Link>
      </p>
    </form>
  );
}
