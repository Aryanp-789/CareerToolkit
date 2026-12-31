import type { Metadata } from "next";
import { KeyRound } from "lucide-react";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password | CareerToolkit" };

export default function ForgotPassword() {
  return (
    <main className="container auth-layout">
      <section className="auth-intro">
        <span className="eyebrow">Account recovery</span>
        <h1>Get back to learning.</h1>
        <p>Request a secure password reset link for the email address on your account.</p>
        <div className="auth-benefits">
          <div className="auth-benefit"><KeyRound size={19} aria-hidden="true" /> Reset access without changing your account</div>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="reset-heading">
        <h2 id="reset-heading">Reset your password</h2>
        <p className="muted">Enter your account email and we will send a reset link.</p>
        <ForgotPasswordForm />
      </section>
    </main>
  );
}
