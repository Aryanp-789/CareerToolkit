import Link from "next/link";
import { EbookRowActions } from "@/components/admin/EbookRowActions";
import { requireAdminPage } from "@/lib/auth/authorization";

export const metadata = { title: "Ebook management | CareerToolkit" };

export default async function AdminEbooks() {
  const { supabase } = await requireAdminPage();
  const { data: ebooks, error } = await supabase
    .from("ebooks")
    .select("id,title,author,description,price_paise,access_level,published,updated_at,category_id")
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("[admin:ebooks] Failed to load ebook list", { code: error.code });
    throw new Error("Unable to load ebook management.");
  }

  const categoryIds = [...new Set((ebooks ?? []).map((ebook) => ebook.category_id).filter(Boolean))];
  const categoriesResult = categoryIds.length
    ? await supabase.from("ebook_categories").select("id,name,parent_id").in("id", categoryIds)
    : { data: [], error: null };
  if (categoriesResult.error) throw new Error("Unable to load ebook categories.");
  const categories = new Map((categoriesResult.data ?? []).map((category) => [category.id, category]));
  const parentIds = [...new Set((categoriesResult.data ?? []).map((category) => category.parent_id).filter(Boolean))];
  const parentsResult = parentIds.length
    ? await supabase.from("ebook_categories").select("id,name").in("id", parentIds)
    : { data: [], error: null };
  if (parentsResult.error) throw new Error("Unable to load main ebook categories.");
  const parentNames = new Map((parentsResult.data ?? []).map((category) => [category.id, category.name]));

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Ebook management</h1>
          <p className="muted">Upload, edit, publish, and remove ebook files.</p>
        </div>
        <Link className="btn" href="/admin/ebooks/new">Add ebook</Link>
      </div>
      <div className="admin-panel admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Title</th><th>Category</th><th>Access</th><th>Price</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {(ebooks ?? []).map((ebook) => (
              <tr key={ebook.id}>
                <td>
                  <Link className="admin-table-link" href={`/admin/ebooks/${ebook.id}/edit`}>{ebook.title}</Link>
                  {ebook.author ? <small>By {ebook.author}</small> : null}
                  <small>{ebook.description?.slice(0, 100) || "No description"}</small>
                </td>
                <td>
                  {ebook.category_id
                    ? (() => {
                      const category = categories.get(ebook.category_id);
                      return category
                        ? category.parent_id
                          ? `${parentNames.get(category.parent_id) ?? "Category"} / ${category.name}`
                          : category.name
                        : "Uncategorized";
                    })()
                    : "Uncategorized"}
                </td>
                <td><span className="tag">{ebook.access_level === "free" ? "Free" : "Restricted"}</span></td>
                <td>{ebook.access_level === "free" ? "Free" : `₹${(ebook.price_paise / 100).toFixed(0)}`}</td>
                <td>{ebook.published ? "Published" : "Draft"}</td>
                <td>
                  <EbookRowActions id={ebook.id} title={ebook.title} published={ebook.published} />
                </td>
              </tr>
            ))}
            {!ebooks?.length ? <tr><td colSpan={6}>No ebooks yet. Add your first ebook to begin.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
