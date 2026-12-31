import type { Metadata } from "next";
import { KeyRound } from "lucide-react";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password | CareerToolkit" };

export default function ResetPassword() {
  return (
    <main className="container auth-layout">
      <section className="auth-intro">
        <span className="eyebrow">Account recovery</span>
        <h1>Secure your account and continue.</h1>
        <p>Choose a new password to restore access to your CareerToolkit account.</p>
        <div className="auth-benefits">
          <div className="auth-benefit"><KeyRound size={19} aria-hidden="true" /> Use at least 8 characters</div>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="new-password-heading">
        <h2 id="new-password-heading">Choose a new password</h2>
        <p className="muted">After saving, you will go to your dashboard.</p>
        <ResetPasswordForm />
      </section>
    </main>
  );
}
