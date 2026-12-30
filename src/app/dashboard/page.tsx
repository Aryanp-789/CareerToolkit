import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { displayName, getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard | CareerToolkit" };

const cards = ["My resumes", "My purchases", "Naukri requests", "Mock interviews", "Consulting bookings", "Profile settings"];

export default async function Dashboard() {
  const session = await getSessionUser();

  if (!session.configured) {
    return (
      <main className="container section">
        <span className="eyebrow">Your workspace</span>
        <h1>Candidate dashboard</h1>
        <p className="notice">Add your Supabase URL and anon key, then run the database migrations, before this page can recognize a signed-in user.</p>
        <Link href="/" className="btn secondary">Back home</Link>
      </main>
    );
  }

  if (!session.user) redirect("/login");

  const name = displayName(session.profileName, session.user.user_metadata?.full_name, session.user.email);
  const email = session.user.email ?? "Email unavailable";

  return (
    <main className="container section">
      <span className="eyebrow">Your workspace</span>
      <h1>Candidate dashboard</h1>
      <div className="card" style={{ marginBottom: 17 }}>
        <h2 style={{ marginTop: 0 }}>{name}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{email}</p>
        <LogoutButton />
      </div>
      <p className="muted">Your resumes, purchases, requests, and bookings will appear here as those features are added.</p>
      <div className="grid">
        {cards.map((item) => (
          <div className="card" key={item}>
            <h3>{item}</h3>
            <p className="muted">Manage your {item.toLowerCase()}.</p>
          </div>
        ))}
      </div>
      <Link href="/" className="btn secondary">Back home</Link>
    </main>
  );
}
