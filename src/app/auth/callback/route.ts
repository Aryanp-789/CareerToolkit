import { NextResponse, type NextRequest } from "next/server";
import { appOrigin } from "@/lib/auth/origin";
import { createClient } from "@/lib/supabase/server";

const NEXT_PATHS = new Set(["/dashboard", "/reset-password"]);

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requestedNext = url.searchParams.get("next");
  const nextPath = requestedNext && NEXT_PATHS.has(requestedNext) ? requestedNext : "/dashboard";

  const origin = await appOrigin();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !code) {
    return NextResponse.redirect(new URL("/login?error=link", origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login?error=link", origin));
  return NextResponse.redirect(new URL(nextPath, origin));
}
