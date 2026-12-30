"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { signUp } from "@/lib/auth/actions";
import type { AuthFormState } from "@/lib/auth/validation";
import { FormField, FormStatus } from "@/components/auth/FormField";

const initialState: AuthFormState = {};

export function RegisterForm() {
  const [state, action, pending] = useActionState(signUp, initialState);
  const submissionInProgress = useRef(false);

  useEffect(() => {
    if (!pending) submissionInProgress.current = false;
  }, [pending]);

  return (
    <form
      className="form"
      action={action}
      aria-busy={pending}
      onSubmit={(event) => {
        if (submissionInProgress.current) {
          event.preventDefault();
          return;
        }
        submissionInProgress.current = true;
      }}
    >
      <FormStatus error={state.error} message={state.message} />
      <FormField label="Full name" name="name" type="text" autoComplete="name" error={state.fieldErrors?.name} />
      <FormField label="Email" name="email" type="email" autoComplete="email" error={state.fieldErrors?.email} />
      <FormField label="Password" name="password" type="password" autoComplete="new-password" error={state.fieldErrors?.password} />
      <FormField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" error={state.fieldErrors?.confirmPassword} />
      <button className="btn" type="submit" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Creating account..." : "Create account"}
      </button>
      <p className="muted" style={{ margin: 0 }}>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </form>
  );
}
