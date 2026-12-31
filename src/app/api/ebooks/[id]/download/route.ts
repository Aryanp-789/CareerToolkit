import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getUserContext } from "@/lib/auth/authorization";

const paramsSchema = z.object({ id: z.string().uuid() });

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = await getUserContext();
  if (!identity.authenticated) return NextResponse.json({ error: "Sign in to download this ebook." }, { status: 401 });

  const parsedParams = paramsSchema.safeParse(await params);
  if (!parsedParams.success) return NextResponse.json({ error: "Ebook not found." }, { status: 404 });

  const { supabase, user } = identity.context;
  const { data: ebook, error: ebookError } = await supabase
    .from("ebooks")
    .select("id,file_path,access_level,published,title")
    .eq("id", parsedParams.data.id)
    .eq("published", true)
    .maybeSingle();
  if (ebookError) {
    console.error("[ebooks:download] Ebook lookup failed", { code: ebookError.code });
    return NextResponse.json({ error: "Unable to check ebook access." }, { status: 500 });
  }
  if (!ebook?.file_path) return NextResponse.json({ error: "Ebook is not available." }, { status: 404 });

  if (ebook.access_level === "restricted") {
    const { data: orders, error: orderError } = await supabase
      .from("ebook_orders")
      .select("id")
      .eq("ebook_id", ebook.id)
      .eq("user_id", user.id)
      .eq("status", "paid")
      .limit(1);
    if (orderError) {
      console.error("[ebooks:download] Entitlement lookup failed", { code: orderError.code });
      return NextResponse.json({ error: "Unable to verify ebook access." }, { status: 500 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) {
      console.error("[ebooks:download] Profile lookup failed", { code: profileError.code });
      return NextResponse.json({ error: "Unable to verify ebook access." }, { status: 500 });
    }
    if (profile?.role !== "admin" && !orders?.length) {
      return NextResponse.json({ error: "Purchase this ebook to download it." }, { status: 403 });
    }
  }

  const { data: signedUrl, error: signedUrlError } = await supabase.storage
    .from("ebook-files")
    .createSignedUrl(ebook.file_path, 60, { download: `${ebook.title}.pdf` });
  if (signedUrlError || !signedUrl?.signedUrl) {
    console.error("[ebooks:download] Signed URL creation failed", { message: signedUrlError?.message });
    return NextResponse.json({ error: "Unable to create a secure download link." }, { status: 500 });
  }

  return NextResponse.redirect(signedUrl.signedUrl, { status: 302 });
}
