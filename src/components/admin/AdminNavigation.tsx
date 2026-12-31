import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/ebooks", label: "Ebooks" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/wiki-sync", label: "Wiki sync" },
  { href: "/admin/users", label: "Users" },
];

export function AdminNavigation({ email }: { email: string }) {
  return (
    <aside className="admin-sidebar">
      <Link className="brand" href="/">CareerToolkit</Link>
      <p className="admin-sidebar-label">Admin console</p>
      <nav aria-label="Admin navigation">
        {links.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
      </nav>
      <div className="admin-sidebar-bottom">
        <span className="muted">{email}</span>
        <LogoutButton />
      </div>
    </aside>
  );
}
