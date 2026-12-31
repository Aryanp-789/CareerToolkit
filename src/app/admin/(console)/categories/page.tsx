import {
  CategoryDeleteForm,
  CategoryEditForm,
  type CategoryRecord,
} from "@/components/admin/CategoryAdminForms";
import { requireAdminPage } from "@/lib/auth/authorization";

export const metadata = { title: "Ebook categories | CareerToolkit" };

export default async function AdminCategories() {
  const { supabase } = await requireAdminPage();
  const { data: categories, error } = await supabase
    .from("ebook_categories")
    .select("id,name,slug,description,parent_id")
    .order("name");
  if (error) throw new Error("Unable to load ebook categories.");
  const categoryRows: CategoryRecord[] = (categories ?? []).map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    parent_id: category.parent_id,
  }));
  const categoryById = new Map(categoryRows.map((category) => [category.id, category]));
  const mainCategories = categoryRows.filter((category) => !category.parent_id);
  const orderedCategories = mainCategories.flatMap((mainCategory) => [
    mainCategory,
    ...categoryRows.filter((category) => category.parent_id === mainCategory.id),
  ]);
  const uncategorizedChildren = categoryRows.filter(
    (category) => category.parent_id && !categoryById.has(category.parent_id),
  );
  orderedCategories.push(...uncategorizedChildren);

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">Website content</span>
          <h1>Ebook categories</h1>
          <p className="muted">Manage main topics and subcategories shown in the learning library.</p>
        </div>
      </div>
      <div className="admin-panel admin-form-panel">
        <h2>Create a category</h2>
        <CategoryEditForm categories={categoryRows} />
      </div>
      <div className="admin-panel admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Category</th><th>Description</th><th>Edit</th><th>Action</th></tr></thead>
          <tbody>
            {orderedCategories.map((category) => (
              <tr key={category.id}>
                <td>
                  {category.parent_id ? (
                    <span>Subcategory: {category.name}</span>
                  ) : (
                    <strong>{category.name}</strong>
                  )}
                  <small>{category.slug}</small>
                  {category.parent_id
                    ? <small>Under {categoryById.get(category.parent_id)?.name ?? "missing parent"}</small>
                    : null}
                </td>
                <td>{category.description || "No description"}</td>
                <td>
                  <details className="category-edit-details">
                    <summary className="btn secondary">Edit category</summary>
                    <CategoryEditForm categories={categoryRows} category={category} />
                  </details>
                </td>
                <td><CategoryDeleteForm id={category.id} name={category.name} /></td>
              </tr>
            ))}
            {!categoryRows.length ? <tr><td colSpan={4}>No categories yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
