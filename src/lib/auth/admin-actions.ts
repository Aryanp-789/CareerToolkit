"use server";

import { redirect } from "next/navigation";
import { appOrigin } from "@/lib/auth/origin";
import { mapAuthError, loginSchema, type AuthFormState } from "@/lib/auth/validation";
import { isSupabaseConfigured, logSupabaseConfigUnavailable } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function adminSignIn(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return {
      error: "Please enter a valid email and password.",
      fieldErrors: {
        email: parsed.error.issues.find((issue) => issue.path[0] === "email")?.message,
        password: parsed.error.issues.find((issue) => issue.path[0] === "password")?.message,
      },
    };
  }
  if (!isSupabaseConfigured()) {
    logSupabaseConfigUnavailable("admin-sign-in");
    return { error: "Supabase is not configured yet. Add the public URL and anon key." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    return { error: error ? mapAuthError(error.message) : "Unable to verify your account." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[auth:admin-login] Failed to verify profile role", { code: profileError.code });
    await supabase.auth.signOut();
    return { error: "Unable to verify admin access right now. Please try again." };
  }
  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return { error: "This account does not have admin access." };
  }

  const origin = await appOrigin();
  redirect(new URL("/admin", origin).toString());
}
