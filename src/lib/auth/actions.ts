"use server";

import { redirect } from "next/navigation";
import { appOrigin } from "@/lib/auth/origin";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, logSupabaseConfigUnavailable } from "@/lib/auth/session";
import {
  forgotPasswordSchema,
  loginSchema,
  mapAuthError,
  registerSchema,
  RESET_EMAIL_MESSAGE,
  resetPasswordSchema,
  zodFieldErrors,
  type AuthFormState,
} from "@/lib/auth/validation";

function invalidFields(error: Parameters<typeof zodFieldErrors>[0]): AuthFormState {
  return { error: "Please fix the highlighted fields.", fieldErrors: zodFieldErrors(error) };
}

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function logAuthFailure(action: string, error: unknown) {
  if (!(error instanceof Error)) {
    console.error(`[auth:${action}] Unexpected non-error failure`, { type: typeof error });
    return;
  }

  const details = error as Error & { code?: string; status?: number };
  const message = details.message
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[redacted email]")
    .replace(/([?&](?:access_token|refresh_token|token|apikey|key)=)[^&\s]*/gi, "$1[redacted]");
  console.error(`[auth:${action}] Request failed`, {
    name: details.name,
    code: details.code,
    status: details.status,
    message,
  });
}

export async function signIn(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) return invalidFields(parsed.error);
  if (!isSupabaseConfigured()) {
    logSupabaseConfigUnavailable("sign-in");
    return { error: "Supabase is not configured yet. Add the public URL and anon key." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: mapAuthError(error.message) };
  redirect("/dashboard");
}

export async function signUp(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    name: text(formData, "name"),
    email: text(formData, "email"),
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) return invalidFields(parsed.error);
  if (!isSupabaseConfigured()) {
    logSupabaseConfigUnavailable("sign-up");
    return { error: "Supabase is not configured yet. Add the public URL and anon key." };
  }

  let signUpResult;
  try {
    const supabase = await createClient();
    signUpResult = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.name },
        emailRedirectTo: `${await appOrigin()}/auth/callback?next=/dashboard`,
      },
    });
  } catch (error) {
    logAuthFailure("sign-up", error);
    return { error: "We couldn't complete registration right now. Please try again." };
  }

  if (signUpResult.error) {
    logAuthFailure("sign-up", signUpResult.error);
    return { error: mapAuthError(signUpResult.error.message) };
  }
  if (signUpResult.data.session) redirect("/dashboard");
  return { message: "Check your email to confirm your account. Then you can log in." };
}

export async function requestPasswordReset(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: text(formData, "email") });
  if (!parsed.success) return invalidFields(parsed.error);
  if (!isSupabaseConfigured()) {
    logSupabaseConfigUnavailable("password-reset-request");
    return { error: "Supabase is not configured yet. Add the public URL and anon key." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await appOrigin()}/auth/callback?next=/reset-password`,
  });
  if (error) {
    const lower = error.message.toLowerCase();
    if (lower.includes("not found")) return { message: RESET_EMAIL_MESSAGE };
    return { error: mapAuthError(error.message) };
  }
  return { message: RESET_EMAIL_MESSAGE };
}

export async function updatePassword(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) return invalidFields(parsed.error);
  if (!isSupabaseConfigured()) {
    logSupabaseConfigUnavailable("password-update");
    return { error: "Supabase is not configured yet. Add the public URL and anon key." };
  }

  const supabase = await createClient();
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError || !data.user) {
    return { error: "This reset link is invalid or has expired. Request a new one." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: mapAuthError(error.message) };
  redirect("/dashboard");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
