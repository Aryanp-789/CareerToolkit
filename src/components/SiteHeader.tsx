import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { displayName, getSessionUser } from "@/lib/auth/session";
import { SiteNavigation } from "@/components/SiteNavigation";
import { GraduationCap } from "lucide-react";

export async function SiteHeader() {
  const session = await getSessionUser();
  const name = session.user
    ? displayName(session.profileName, session.user.user_metadata?.full_name, session.user.email)
    : null;

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link className="brand desktop-brand" href="/">
          <span className="brand-mark"><GraduationCap size={20} aria-hidden="true" /></span>
          <span>CareerToolkit</span>
        </Link>
        <SiteNavigation
          name={name}
          email={session.user?.email ?? null}
          logoutButton={session.user ? <LogoutButton variant="link" /> : undefined}
          logoutMenuItem={session.user ? <LogoutButton variant="link" menuItem /> : undefined}
        />
      </div>
    </header>
  );
}
