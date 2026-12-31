import Link from "next/link";
import { EbookAdminForm } from "@/components/admin/EbookAdminForm";
import { requireAdminPage } from "@/lib/auth/authorization";

export const metadata = { title: "Add ebook | CareerToolkit" };

export default async function NewEbook() {
  const { supabase } = await requireAdminPage();
  const { data: categories, error } = await supabase
    .from("ebook_categories")
    .select("id,name,parent_id")
    .order("name");
  if (error) throw new Error("Unable to load ebook categories.");

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Add ebook</h1>
          <p className="muted">PDFs and cover images are validated on the server before publishing.</p>
        </div>
        <Link className="btn secondary" href="/admin/ebooks">Back to ebooks</Link>
      </div>
      <div className="admin-panel admin-form-panel">
        <EbookAdminForm categories={categories ?? []} />
      </div>
    </section>
  );
}
