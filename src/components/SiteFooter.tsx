import Link from "next/link";
import { GraduationCap } from "lucide-react";

const exploreLinks = [
  { href: "/ebooks", label: "Learning library" },
  { href: "/ebooks#ebook-library-title", label: "E-books" },
  { href: "/ebooks#wiki-resource-title", label: "Wiki resources" },
];

const careerLinks = [
  { href: "/resume-builder", label: "Resume builder" },
  { href: "/resume-templates", label: "Resume templates" },
  { href: "/naukri-optimization", label: "Naukri optimization" },
  { href: "/mock-interviews", label: "Mock interviews" },
  { href: "/career-consulting", label: "Career consulting" },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container site-footer-grid">
        <div className="site-footer-brand">
          <Link className="brand" href="/">
            <span className="brand-mark"><GraduationCap size={20} aria-hidden="true" /></span>
            <span>CareerToolkit</span>
          </Link>
          <p>Practical learning and career tools to help you take your next step with confidence.</p>
        </div>
        <div className="site-footer-column">
          <h2>Explore</h2>
          {exploreLinks.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
        </div>
        <div className="site-footer-column">
          <h2>Career services</h2>
          {careerLinks.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
        </div>
        <div className="site-footer-column">
          <h2>CareerToolkit</h2>
          <Link href="/#about">About us</Link>
          <Link href="/#contact">Contact</Link>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms and conditions</Link>
        </div>
      </div>
      <div className="container site-footer-bottom">
        <span>© {year} CareerToolkit. All rights reserved.</span>
        <span>Built for your next career move.</span>
      </div>
    </footer>
  );
}
