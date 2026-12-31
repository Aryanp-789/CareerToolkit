import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/authorization";

export const metadata = { title: "Admin console | CareerToolkit" };

export default async function AdminOverview() {
  const { supabase } = await requireAdminPage();
  const [users, ebooks, published, unpublished] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("ebooks").select("id", { count: "exact", head: true }),
    supabase.from("ebooks").select("id", { count: "exact", head: true }).eq("published", true),
    supabase.from("ebooks").select("id", { count: "exact", head: true }).eq("published", false),
  ]);
  const result = [users, ebooks, published, unpublished].find((item) => item.error);
  if (result?.error) {
    console.error("[admin:overview] Failed to load dashboard statistics", { code: result.error.code });
    throw new Error("Unable to load admin dashboard statistics.");
  }

  const stats = [
    { label: "Registered users", value: users.count ?? 0 },
    { label: "Total ebooks", value: ebooks.count ?? 0 },
    { label: "Published ebooks", value: published.count ?? 0 },
    { label: "Unpublished ebooks", value: unpublished.count ?? 0 },
  ];

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">CareerToolkit</span>
          <h1>Overview</h1>
          <p className="muted">Manage your ebook catalog and registered accounts.</p>
        </div>
        <Link className="btn" href="/admin/ebooks/new">Add ebook</Link>
      </div>
      <div className="admin-stat-grid">
        {stats.map((stat) => (
          <article className="admin-stat-card" key={stat.label}>
            <span className="muted">{stat.label}</span>
            <strong>{stat.value.toLocaleString()}</strong>
          </article>
        ))}
      </div>
      <div className="admin-panel">
        <h2>Quick actions</h2>
        <div className="admin-quick-links">
          <Link className="btn secondary" href="/admin/ebooks">Manage ebooks</Link>
          <Link className="btn secondary" href="/admin/categories">Manage categories</Link>
          <Link className="btn secondary" href="/admin/users">View users</Link>
        </div>
      </div>
    </section>
  );
}
