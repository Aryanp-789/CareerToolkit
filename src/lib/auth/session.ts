import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig, getSupabaseConfigDiagnostic } from "@/lib/supabase/config";

export type SessionState = {
  configured: boolean;
  user: User | null;
  profileName: string | null;
};

export function isSupabaseConfigured() {
  return getSupabaseConfig() !== null;
}

export function logSupabaseConfigUnavailable(action: string) {
  console.error(`[auth:${action}] Supabase public configuration unavailable`, getSupabaseConfigDiagnostic());
}

export function displayName(profileName: string | null | undefined, metadataName: unknown, email: string | null | undefined) {
  const fromProfile = profileName?.trim();
  if (fromProfile) return fromProfile;
  if (typeof metadataName === "string" && metadataName.trim()) return metadataName.trim();
  if (email?.includes("@")) return email.split("@")[0];
  return "there";
}

export async function getSessionUser(): Promise<SessionState> {
  if (!isSupabaseConfigured()) {
    return { configured: false, user: null, profileName: null };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return { configured: true, user: null, profileName: null };
    }

    let fullName: string | null = null;
    try {
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
      fullName = profile && typeof profile.full_name === "string" ? profile.full_name : null;
    } catch {
      fullName = null;
    }
    return { configured: true, user: data.user, profileName: fullName };
  } catch {
    return { configured: true, user: null, profileName: null };
  }
}
