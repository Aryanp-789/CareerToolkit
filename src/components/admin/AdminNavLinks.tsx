"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/ebooks", label: "Ebooks" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/wiki-sync", label: "Wiki sync" },
  { href: "/admin/users", label: "Users" },
];

export function AdminNavLinks() {
  const pathname = usePathname();
  return (
    <>
      {links.map((link) => {
        const active = link.href === "/admin"
          ? pathname === link.href
          : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined}>
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
