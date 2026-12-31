import Link from "next/link";
import { notFound } from "next/navigation";
import { EbookAdminForm } from "@/components/admin/EbookAdminForm";
import { requireAdminPage } from "@/lib/auth/authorization";

export const metadata = { title: "Edit ebook | CareerToolkit" };

export default async function EditEbook({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdminPage();
  const [ebookResult, categoriesResult] = await Promise.all([
    supabase
      .from("ebooks")
      .select("id,title,author,description,learning_outcomes,category_id,access_level,price_paise,published,cover_path")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("ebook_categories").select("id,name,parent_id").order("name"),
  ]);
  if (ebookResult.error || categoriesResult.error) throw new Error("Unable to load ebook details.");
  if (!ebookResult.data) notFound();

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Edit ebook</h1>
          <p className="muted">Changes to publishing and access are enforced by the database.</p>
        </div>
        <Link className="btn secondary" href="/admin/ebooks">Back to ebooks</Link>
      </div>
      <div className="admin-panel admin-form-panel">
        <EbookAdminForm categories={categoriesResult.data ?? []} ebook={ebookResult.data} />
      </div>
    </section>
  );
}
