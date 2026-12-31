import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EbookLibrary } from "@/components/ebooks/EbookLibrary";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { displayName } from "@/lib/auth/session";
import { getUserContext } from "@/lib/auth/authorization";

export const metadata: Metadata = { title: "Dashboard | CareerToolkit" };

export default async function Dashboard() {
  const identity = await getUserContext();
  if (!identity.authenticated) redirect("/login");
  const { supabase, user } = identity.context;

  const [profileResult, ebookResult, categoryResult, ordersResult] = await Promise.all([
    supabase.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle(),
    supabase
      .from("ebooks")
      .select("id,title,description,price_paise,access_level,cover_path,category_id")
      .eq("published", true)
      .order("title"),
    supabase.from("ebook_categories").select("id,name").order("name"),
    supabase.from("ebook_orders").select("ebook_id").eq("status", "paid"),
  ]);
  const queryErrors = [
    { query: "profiles", error: profileResult.error },
    { query: "ebooks", error: ebookResult.error },
    { query: "ebook_categories", error: categoryResult.error },
    { query: "ebook_orders", error: ordersResult.error },
  ].filter((result) => result.error);
  if (queryErrors.length) {
    for (const { query, error } of queryErrors) {
      if (!error) continue;
      console.error(
        `[dashboard] User dashboard query failed: query=${query} code=${error.code} message=${error.message} details=${error.details} hint=${error.hint}`,
      );
    }
    throw new Error("Unable to load the user dashboard.");
  }

  const profileName = profileResult.data?.full_name ?? null;
  const name = displayName(profileName, user.user_metadata?.full_name, user.email);
  const email = user.email ?? "Email unavailable";
  const categoryById = new Map((categoryResult.data ?? []).map((item) => [item.id, item.name]));
  const paidEbookIds = new Set((ordersResult.data ?? []).map((order) => order.ebook_id));
  const ebooks = (ebookResult.data ?? []).map((ebook) => ({
    id: ebook.id,
    title: ebook.title,
    description: ebook.description ?? "",
    pricePaise: ebook.price_paise,
    accessLevel: ebook.access_level as "free" | "restricted",
    category: ebook.category_id ? categoryById.get(ebook.category_id) ?? "Uncategorized" : "Uncategorized",
    coverUrl: ebook.cover_path
      ? supabase.storage.from("ebook-covers").getPublicUrl(ebook.cover_path).data.publicUrl
      : null,
    hasAccess: ebook.access_level === "free" || paidEbookIds.has(ebook.id),
  }));
  const categoryNames = [...new Set(ebooks.map((ebook) => ebook.category))].sort();

  return (
    <main className="container section">
      <span className="eyebrow">Your workspace</span>
      <h1>Your dashboard</h1>
      <div className="dashboard-profile-grid">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Welcome, {name}</h2>
          <p className="muted" style={{ marginTop: 0 }}>{email}</p>
          <LogoutButton />
        </div>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Profile</h2>
          <ProfileForm
            fullName={profileResult.data?.full_name ?? (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "")}
            phone={profileResult.data?.phone ?? ""}
          />
        </div>
      </div>
      <EbookLibrary ebooks={ebooks} categories={categoryNames} />
      <p className="muted">Resume tools, service requests, and bookings remain available from the existing service pages.</p>
      <Link href="/" className="btn secondary">Back home</Link>
    </main>
  );
}
