"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn } from "@/lib/auth/actions";
import type { AuthFormState } from "@/lib/auth/validation";
import { FormField, FormStatus } from "@/components/auth/FormField";

const initialState: AuthFormState = {};

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState(signIn, initialState);
  return (
    <form className="form" action={action}>
      <FormStatus error={state.error ?? initialError} message={state.message} />
      <FormField label="Email" name="email" type="email" autoComplete="email" error={state.fieldErrors?.email} />
      <FormField label="Password" name="password" type="password" autoComplete="current-password" error={state.fieldErrors?.password} />
      <button className="btn" type="submit" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Signing in..." : "Log in"}
      </button>
      <p className="muted" style={{ margin: 0 }}>
        <Link href="/forgot-password">Forgot password?</Link>
      </p>
      <p className="muted" style={{ margin: 0 }}>
        New to CareerToolkit? <Link href="/register">Create an account</Link>
      </p>
    </form>
  );
}
