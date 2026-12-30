import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { displayName, getSessionUser } from "@/lib/auth/session";

export async function SiteHeader() {
  const session = await getSessionUser();
  const name = session.user
    ? displayName(session.profileName, session.user.user_metadata?.full_name, session.user.email)
    : null;

  return (
    <header className="container nav">
      <Link className="brand" href="/">CareerToolkit</Link>
      <nav className="navlinks">
        <Link href="/ebooks">E-books</Link>
        <Link href="/resume-builder">Resume Builder</Link>
        <Link href="/resume-templates">Templates</Link>
        <Link href="/naukri-optimization">Naukri Help</Link>
        <Link href="/mock-interviews">Mock Interviews</Link>
        <Link href="/career-consulting">Consulting</Link>
        <Link href="/dashboard">Dashboard</Link>
        {name ? (
          <>
            <span>{name}</span>
            <LogoutButton variant="link" />
          </>
        ) : (
          <Link href="/login">Log in</Link>
        )}
      </nav>
    </header>
  );
}
