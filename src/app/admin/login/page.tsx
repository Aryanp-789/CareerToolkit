import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/auth/AdminLoginForm";
import { getAdminContext } from "@/lib/auth/authorization";

export const metadata: Metadata = { title: "Admin login | CareerToolkit" };

export default async function AdminLogin() {
  const access = await getAdminContext();
  if (access.authorized) redirect("/admin");

  return (
    <main className="container section">
      <span className="eyebrow">CareerToolkit administration</span>
      <h1>Admin sign in</h1>
      <p className="muted">Admin access is assigned by the database owner.</p>
      <div className="card" style={{ maxWidth: 480 }}>
        <AdminLoginForm />
      </div>
    </main>
  );
}
