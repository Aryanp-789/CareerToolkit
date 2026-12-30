import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "CareerToolkit | Switch smarter. Grow faster.",
  description: "Career tools, resume resources, interview preparation and career consulting.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
        <footer className="container footer">
          © {new Date().getFullYear()} CareerToolkit. Practical resources for your next career move. <span> | </span>
          <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
        </footer>
      </body>
    </html>
  );
}
