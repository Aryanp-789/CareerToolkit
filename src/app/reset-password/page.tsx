import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password | CareerToolkit" };

export default function ResetPassword() {
  return (
    <main className="container section">
      <span className="eyebrow">Account</span>
      <h1>Choose a new password</h1>
      <p className="muted">Use at least 8 characters. After saving, you will go to your dashboard.</p>
      <div className="card" style={{ maxWidth: 480 }}>
        <ResetPasswordForm />
      </div>
    </main>
  );
}
