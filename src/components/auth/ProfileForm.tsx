"use client";

import { useActionState } from "react";
import { FormStatus } from "@/components/auth/FormField";
import { updateProfileAction, type ProfileActionState } from "@/lib/auth/profile-actions";

const initialState: ProfileActionState = {};

export function ProfileForm({
  fullName,
  phone,
}: {
  fullName: string;
  phone: string;
}) {
  const [state, action, pending] = useActionState(updateProfileAction, initialState);
  return (
    <form className="form" action={action}>
      <label>
        <span style={{ fontWeight: 700, fontSize: 14 }}>Full name</span>
        <input name="fullName" defaultValue={fullName} required maxLength={80} autoComplete="name" />
      </label>
      <label>
        <span style={{ fontWeight: 700, fontSize: 14 }}>Phone</span>
        <input name="phone" defaultValue={phone} maxLength={30} autoComplete="tel" />
      </label>
      <FormStatus error={state.error} message={state.message} />
      {state.fieldError ? <small className="form-error">{state.fieldError}</small> : null}
      <button className="btn secondary" type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}
