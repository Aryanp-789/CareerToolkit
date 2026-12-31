import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "@/lib/supabase/config";

export function createClient() {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Missing or invalid Supabase public environment variables");
  return createBrowserClient(config.url, config.key);
}
