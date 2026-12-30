import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Create account | CareerToolkit" };

export default function Register() {
  return (
    <main className="container section">
      <span className="eyebrow">Account</span>
      <h1>Create your account</h1>
      <p className="muted">Save your work, track requests, and manage purchases in one place.</p>
      <div className="card" style={{ maxWidth: 480 }}>
        <RegisterForm />
      </div>
    </main>
  );
}
