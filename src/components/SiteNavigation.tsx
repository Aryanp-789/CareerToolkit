"use client";

import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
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

function NavigationDropdown({
  className,
  triggerClassName,
  panelClassName,
  label,
  trigger,
  pathname,
  onNavigate,
  children,
}: {
  className: string;
  triggerClassName: string;
  panelClassName: string;
  label: string;
  trigger: ReactNode;
  pathname: string;
  onNavigate?: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousPathnameRef = useRef(pathname);

  const focusItem = (index: number) => {
    requestAnimationFrame(() => {
      const items = panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
      if (!items?.length) return;
      const itemIndex = (index + items.length) % items.length;
      items[itemIndex]?.focus();
    });
  };

  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideInteraction = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideInteraction);
    document.addEventListener("focusin", closeOnOutsideInteraction);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideInteraction);
      document.removeEventListener("focusin", closeOnOutsideInteraction);
    };
  }, [open]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
    const currentIndex = Array.from(items ?? []).indexOf(event.target as HTMLElement);
    const isTrigger = event.target === triggerRef.current;

    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();

    if (event.key === "Home") {
      setOpen(true);
      focusItem(0);
    } else if (event.key === "End") {
      setOpen(true);
      focusItem((items?.length ?? 1) - 1);
    } else if (isTrigger) {
      setOpen(true);
      focusItem(event.key === "ArrowDown" ? 0 : (items?.length ?? 1) - 1);
    } else {
      const nextIndex = event.key === "ArrowDown"
        ? currentIndex + 1
        : currentIndex - 1;
      focusItem(nextIndex < 0 ? (items?.length ?? 1) - 1 : nextIndex);
    }
  };

  return (
    <div ref={rootRef} className={className} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        className={triggerClassName}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);
          if (nextOpen) focusItem(0);
        }}
      >
        {trigger}
      </button>
      <div
        ref={panelRef}
        id={id}
        className={panelClassName}
        role="menu"
        aria-label={label}
        hidden={!open}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('[role="menuitem"]')) {
            setOpen(false);
            onNavigate?.();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function SiteNavigation({
  name,
  email,
  logoutButton,
  logoutMenuItem,
}: {
  name: string | null;
  email: string | null;
  logoutButton?: ReactNode;
  logoutMenuItem?: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentHash, setCurrentHash] = useState("");
  const navigationRef = useRef<HTMLDivElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const previousPathnameRef = useRef(pathname);

  useEffect(() => {
    const updateHash = () => setCurrentHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);

  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const closeOnOutsideInteraction = (event: Event) => {
      if (!navigationRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideInteraction);
    document.addEventListener("focusin", closeOnOutsideInteraction);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideInteraction);
      document.removeEventListener("focusin", closeOnOutsideInteraction);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if ((event.target as Element).closest?.(".nav-dropdown, .profile-menu")) return;
      setMenuOpen(false);
      menuToggleRef.current?.focus();
    };

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const navClass = menuOpen ? "primary-nav is-open" : "primary-nav";
  const closeMenu = () => setMenuOpen(false);
  const linkProps = (href: string) =>
    isActivePath(pathname, href, currentHash) ? { "aria-current": "page" as const } : {};

  return (
    <div ref={navigationRef} className="site-navigation">
      <button
        ref={menuToggleRef}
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
        <NavigationDropdown
          className="nav-dropdown"
          triggerClassName="nav-dropdown-trigger"
          panelClassName="nav-dropdown-menu"
          label="Career services"
          trigger={<>Career services <ChevronDown size={15} aria-hidden="true" /></>}
          pathname={pathname}
          onNavigate={closeMenu}
        >
          {serviceLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              role="menuitem"
              tabIndex={-1}
              {...linkProps(link.href)}
            >
              {link.label}
            </Link>
          ))}
        </NavigationDropdown>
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
          <NavigationDropdown
            className="profile-menu"
            triggerClassName="profile-menu-trigger"
            panelClassName="profile-menu-panel"
            label={`Account menu for ${name}`}
            trigger={
              <>
                <span className="profile-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
                <span>{name}</span>
                <ChevronDown size={15} aria-hidden="true" />
              </>
            }
            pathname={pathname}
          >
            <span className="profile-menu-email" role="presentation">{email}</span>
            <Link href="/dashboard" role="menuitem" tabIndex={-1}>Dashboard</Link>
            {logoutMenuItem}
          </NavigationDropdown>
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
