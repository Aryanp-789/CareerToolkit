import Link from "next/link";
import { getAdminUsers } from "@/lib/admin/users";

export const metadata = { title: "Registered users | CareerToolkit" };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const query = await searchParams;
  const requestedPage = Number(query.page ?? "1");
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const result = await getAdminUsers(page);

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">Accounts</span>
          <h1>Registered users</h1>
          <p className="muted">Names, emails, account creation dates, and current database roles.</p>
        </div>
      </div>
      {result.error ? <p className="notice" role="status">{result.error}</p> : null}
      <div className="admin-panel admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Created</th></tr></thead>
          <tbody>
            {result.users.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}</td>
                <td>{user.email}</td>
                <td><span className="tag">{user.role}</span></td>
                <td>{new Date(user.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
            {!result.error && !result.users.length ? <tr><td colSpan={4}>No users found.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <nav className="admin-pagination" aria-label="User table pages">
        {page > 1 ? <Link className="btn secondary" href={`/admin/users?page=${page - 1}`}>Previous</Link> : <span />}
        {result.hasNextPage ? <Link className="btn secondary" href={`/admin/users?page=${page + 1}`}>Next</Link> : null}
      </nav>
    </section>
  );
}
