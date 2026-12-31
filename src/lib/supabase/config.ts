export type SupabaseConfigDiagnostic = {
  urlPresent: boolean;
  anonKeyPresent: boolean;
  urlValid: boolean;
  placeholderDetected: boolean;
  configured: boolean;
};

function isValidSupabaseUrl(url: string | undefined) {
  if (!url) return false;
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSupabaseConfigDiagnostic(): SupabaseConfigDiagnostic {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const urlPresent = Boolean(url);
  const anonKeyPresent = Boolean(key);
  const urlValid = isValidSupabaseUrl(url);
  const placeholderDetected = Boolean(
    (url || key) && /YOUR_|PLACEHOLDER|REPLACE_ME/i.test(`${url ?? ""} ${key ?? ""}`),
  );

  return {
    urlPresent,
    anonKeyPresent,
    urlValid,
    placeholderDetected,
    configured: urlPresent && anonKeyPresent && urlValid && !placeholderDetected,
  };
}

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!getSupabaseConfigDiagnostic().configured || !url || !key) return null;
  return { url, key };
}
