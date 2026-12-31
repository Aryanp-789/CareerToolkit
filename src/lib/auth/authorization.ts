import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type AdminContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: User;
};

export type UserContext = AdminContext;

export async function getUserContext(): Promise<
  | { authenticated: true; context: UserContext }
  | { authenticated: false }
> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { authenticated: false };
  return { authenticated: true, context: { supabase, user: data.user } };
}

export async function getAdminContext(): Promise<
  | { authorized: true; context: AdminContext }
  | { authorized: false; status: 401 | 403 }
> {
  const identity = await getUserContext();
  if (!identity.authenticated) return { authorized: false, status: 401 };
  const { supabase, user } = identity.context;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    console.error("[auth:admin] Failed to load the authenticated user's profile role", {
      code: profileError.code,
    });
    throw new Error("Unable to verify admin access.");
  }
  if (profile?.role !== "admin") return { authorized: false, status: 403 };

  return { authorized: true, context: { supabase, user } };
}

export async function requireAdminPage() {
  const result = await getAdminContext();
  if (!result.authorized) {
    if (result.status === 401) redirect("/admin/login");
    redirect("/dashboard");
  }
  return result.context;
}
