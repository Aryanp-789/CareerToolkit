import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { AdminNavLinks } from "@/components/admin/AdminNavLinks";

export function AdminNavigation({ email }: { email: string }) {
  return (
    <aside className="admin-sidebar">
      <Link className="brand" href="/">
        <span className="brand-mark"><GraduationCap size={20} aria-hidden="true" /></span>
        <span>CareerToolkit</span>
      </Link>
      <p className="admin-sidebar-label">Admin console</p>
      <nav aria-label="Admin navigation">
        <AdminNavLinks />
      </nav>
      <div className="admin-sidebar-bottom">
        <span className="muted">{email}</span>
        <LogoutButton />
      </div>
    </aside>
  );
}
