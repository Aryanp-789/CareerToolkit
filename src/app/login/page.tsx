import type { Metadata } from "next";
import { BookOpenCheck, BriefcaseBusiness, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in | CareerToolkit" };

const callbackErrors: Record<string, string> = {
  link: "That link is invalid or has expired. Request a new password reset email.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const query = await searchParams;
  const initialError = query.error ? callbackErrors[query.error] : undefined;

  return (
    <main className="container auth-layout">
      <section className="auth-intro">
        <span className="eyebrow">Welcome back</span>
        <h1>Pick up where your next step begins.</h1>
        <p>Sign in to manage your learning resources, profile, and purchases.</p>
        <div className="auth-benefits">
          <div className="auth-benefit"><BookOpenCheck size={19} aria-hidden="true" /> Your learning library in one place</div>
          <div className="auth-benefit"><BriefcaseBusiness size={19} aria-hidden="true" /> Career tools and service requests</div>
          <div className="auth-benefit"><ShieldCheck size={19} aria-hidden="true" /> Secure access to your account</div>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="login-heading">
        <h2 id="login-heading">Log in to CareerToolkit</h2>
        <p className="muted">Use the email and password for your account.</p>
        <LoginForm initialError={initialError} />
      </section>
    </main>
  );
}
