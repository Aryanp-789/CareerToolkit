import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, BookOpenCheck, BriefcaseBusiness, UserRound } from "lucide-react";
import { EbookLibrary } from "@/components/ebooks/EbookLibrary";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { displayName } from "@/lib/auth/session";
import { getUserContext } from "@/lib/auth/authorization";
import { loadPublishedEbookCatalog } from "@/lib/ebooks/catalog";

export const metadata: Metadata = { title: "Dashboard | CareerToolkit" };

export default async function Dashboard() {
  const identity = await getUserContext();
  if (!identity.authenticated) redirect("/login");
  const { supabase, user } = identity.context;

  const [profileResult, catalog, ordersResult] = await Promise.all([
    supabase.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle(),
    loadPublishedEbookCatalog(supabase),
    supabase.from("ebook_orders").select("ebook_id").eq("status", "paid"),
  ]);
  const queryErrors = [
    { query: "profiles", error: profileResult.error },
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
  const paidEbookIds = new Set((ordersResult.data ?? []).map((order) => order.ebook_id));
  const purchasedEbooks = catalog.ebooks.filter((ebook) => paidEbookIds.has(ebook.id));
  const freeEbooks = catalog.ebooks.filter((ebook) => ebook.accessLevel === "free").slice(0, 3);
  const ebooks = catalog.ebooks.map((ebook) => ({
    ...ebook,
    hasAccess: ebook.accessLevel === "free" || paidEbookIds.has(ebook.id),
  }));

  return (
    <main className="container dashboard-layout">
      <section className="dashboard-welcome">
        <div>
          <span className="eyebrow">Your CareerToolkit workspace</span>
          <h1>Welcome, {name}</h1>
          <p>Pick up your learning or manage your account and purchases.</p>
        </div>
        <LogoutButton />
      </section>

      <section className="dashboard-stat-grid" aria-label="Your library summary">
        <div className="dashboard-stat-card">
          <BookOpen size={20} aria-hidden="true" />
          <strong>{catalog.ebooks.length}</strong>
          <span className="muted">Published ebooks</span>
        </div>
        <div className="dashboard-stat-card">
          <BookOpenCheck size={20} aria-hidden="true" />
          <strong>{purchasedEbooks.length}</strong>
          <span className="muted">Purchased ebooks</span>
        </div>
        <div className="dashboard-stat-card">
          <UserRound size={20} aria-hidden="true" />
          <strong>{catalog.categories.filter((category) => !category.parentId).length}</strong>
          <span className="muted">Learning categories</span>
        </div>
      </section>

      <section className="dashboard-action-grid" aria-label="Quick links">
        <Link className="dashboard-action-card" href="/ebooks">
          <span className="icon-tile"><BookOpen size={21} aria-hidden="true" /></span>
          <span><strong>Explore learning</strong><br /><span className="muted">Browse ebooks and Wiki resources</span></span>
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
        <Link className="dashboard-action-card" href="/resume-builder">
          <span className="icon-tile"><BriefcaseBusiness size={21} aria-hidden="true" /></span>
          <span><strong>Career services</strong><br /><span className="muted">Open tools for your next move</span></span>
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <section className="dashboard-profile-grid">
        <div className="card">
          <h2>Account details</h2>
          <p className="muted">{email}</p>
          <ProfileForm
            fullName={profileResult.data?.full_name ?? (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "")}
            phone={profileResult.data?.phone ?? ""}
          />
        </div>
        <div className="card">
          <h2>Purchased ebooks</h2>
          {purchasedEbooks.length ? (
            <ul className="dashboard-resource-list">
              {purchasedEbooks.map((ebook) => (
                <li key={ebook.id}>
                  <Link href={`/ebooks/${ebook.id}`}>{ebook.title}</Link>
                  {ebook.categoryName ? <span className="muted">{ebook.categoryName}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="ebook-empty-state">
              <p className="muted">No purchased ebooks are available in your account yet.</p>
              <Link className="home-card-link" href="/ebooks">Explore ebooks <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          )}
        </div>
      </section>

      <section className="card dashboard-free-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Start learning</span>
            <h2>Free learning resources</h2>
          </div>
          <Link className="home-card-link" href="/ebooks">View library <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {freeEbooks.length ? (
          <div className="dashboard-free-list">
            {freeEbooks.map((ebook) => (
              <Link className="dashboard-free-item" href={`/ebooks/${ebook.id}`} key={ebook.id}>
                <span className="icon-tile"><BookOpenCheck size={19} aria-hidden="true" /></span>
                <span><strong>{ebook.title}</strong><span className="muted">{ebook.categoryName ?? "Learning resource"}</span></span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="muted">Free ebooks will appear here when available. Browse the library for public Wiki resources.</p>
        )}
      </section>

      <EbookLibrary
        ebooks={ebooks}
        categories={catalog.categories}
        isAuthenticated
        title="Your learning library"
        headingLevel="h2"
      />
    </main>
  );
}
