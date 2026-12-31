import { CategoryCreateForm, CategoryDeleteForm } from "@/components/admin/CategoryAdminForms";
import { requireAdminPage } from "@/lib/auth/authorization";

export const metadata = { title: "Ebook categories | CareerToolkit" };

export default async function AdminCategories() {
  const { supabase } = await requireAdminPage();
  const { data: categories, error } = await supabase
    .from("ebook_categories")
    .select("id,name,slug")
    .order("name");
  if (error) throw new Error("Unable to load ebook categories.");

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">Website content</span>
          <h1>Ebook categories</h1>
          <p className="muted">Categories are visible in the user library when assigned to published ebooks.</p>
        </div>
      </div>
      <div className="admin-panel admin-form-panel">
        <h2>Create a category</h2>
        <CategoryCreateForm />
      </div>
      <div className="admin-panel admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Category</th><th>Slug</th><th>Action</th></tr></thead>
          <tbody>
            {(categories ?? []).map((category) => (
              <tr key={category.id}>
                <td>{category.name}</td>
                <td>{category.slug}</td>
                <td><CategoryDeleteForm id={category.id} name={category.name} /></td>
              </tr>
            ))}
            {!categories?.length ? <tr><td colSpan={3}>No categories yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
