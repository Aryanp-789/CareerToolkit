"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, GraduationCap, Menu, X } from "lucide-react";

const serviceLinks = [
  { href: "/resume-builder", label: "Resume builder" },
  { href: "/resume-templates", label: "Resume templates" },
  { href: "/naukri-optimization", label: "Naukri optimization" },
  { href: "/mock-interviews", label: "Mock interviews" },
  { href: "/career-consulting", label: "Career consulting" },
];

function isActivePath(pathname: string, href: string, currentHash: string) {
  const [path, hash] = href.split("#");
  if (hash) return pathname === path && currentHash === `#${hash}`;
  if (pathname === path && currentHash) return false;
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function SiteNavigation({
  name,
  email,
  logoutButton,
}: {
  name: string | null;
  email: string | null;
  logoutButton?: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentHash, setCurrentHash] = useState("");

  useEffect(() => {
    const updateHash = () => setCurrentHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  const navClass = menuOpen ? "primary-nav is-open" : "primary-nav";
  const closeMenu = () => setMenuOpen(false);
  const linkProps = (href: string) =>
    isActivePath(pathname, href, currentHash) ? { "aria-current": "page" as const } : {};

  return (
    <div className="site-navigation">
      <button
        className="mobile-menu-toggle"
        type="button"
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
      </button>
      <nav className={navClass} id="primary-navigation" aria-label="Main navigation">
        <Link href="/" onClick={closeMenu} {...linkProps("/")}>Home</Link>
        <Link href="/ebooks" onClick={closeMenu} {...linkProps("/ebooks")}>Explore learning</Link>
        <Link href="/ebooks#ebook-library-title" onClick={closeMenu} {...linkProps("/ebooks#ebook-library-title")}>E-books</Link>
        <Link href="/ebooks#wiki-resource-title" onClick={closeMenu} {...linkProps("/ebooks#wiki-resource-title")}>Wiki resources</Link>
        <details className="nav-dropdown">
          <summary>
            Career services <ChevronDown size={15} aria-hidden="true" />
          </summary>
          <div className="nav-dropdown-menu">
            {serviceLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={closeMenu} {...linkProps(link.href)}>
                {link.label}
              </Link>
            ))}
          </div>
        </details>
        <Link href="/#about" onClick={closeMenu} {...linkProps("/#about")}>About us</Link>
        <Link href="/#contact" onClick={closeMenu} {...linkProps("/#contact")}>Contact</Link>
        <div className="mobile-account-links">
          {name ? (
            <>
              <Link href="/dashboard" onClick={closeMenu}>Dashboard</Link>
              {logoutButton}
            </>
          ) : (
            <>
              <Link href="/login" onClick={closeMenu}>Log in</Link>
              <Link className="mobile-register-link" href="/register" onClick={closeMenu}>Create account</Link>
            </>
          )}
        </div>
      </nav>
      <div className="desktop-account-links">
        {name ? (
          <details className="profile-menu">
            <summary aria-label={`Open account menu for ${name}`}>
              <span className="profile-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
              <span>{name}</span>
              <ChevronDown size={15} aria-hidden="true" />
            </summary>
            <div className="profile-menu-panel">
              <span className="profile-menu-email">{email}</span>
              <Link href="/dashboard">Dashboard</Link>
              {logoutButton}
            </div>
          </details>
        ) : (
          <>
            <Link className="login-link" href="/login">Log in</Link>
            <Link className="btn nav-register" href="/register">Create account</Link>
          </>
        )}
      </div>
      <Link className="mobile-brand" href="/" aria-label="CareerToolkit home">
        <span className="brand-mark"><GraduationCap size={20} aria-hidden="true" /></span>
        <span>CareerToolkit</span>
      </Link>
    </div>
  );
}
