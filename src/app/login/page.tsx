import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in | CareerToolkit" };

const callbackErrors: Record<string, string> = {
  link: "That link is invalid or has expired. Request a new password reset email.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const query = await searchParams;
  const initialError = query.error ? callbackErrors[query.error] : undefined;

  return (
    <main className="container section">
      <span className="eyebrow">Account</span>
      <h1>Welcome back</h1>
      <p className="muted">Log in with the email and password for your CareerToolkit account.</p>
      <div className="card" style={{ maxWidth: 480 }}>
        <LoginForm initialError={initialError} />
      </div>
    </main>
  );
}
