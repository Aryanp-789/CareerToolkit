import type { ReactNode } from "react";
import { AdminNavigation } from "@/components/admin/AdminNavigation";
import { requireAdminPage } from "@/lib/auth/authorization";

export default async function AdminConsoleLayout({ children }: { children: ReactNode }) {
  const { user } = await requireAdminPage();
  return (
    <div className="admin-shell">
      <AdminNavigation email={user.email ?? "Admin account"} />
      <main className="admin-main">{children}</main>
    </div>
  );
}
