import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password | CareerToolkit" };

export default function ForgotPassword() {
  return (
    <main className="container section">
      <span className="eyebrow">Account</span>
      <h1>Reset your password</h1>
      <p className="muted">Enter the email on your account. We will send a link to choose a new password.</p>
      <div className="card" style={{ maxWidth: 480 }}>
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
