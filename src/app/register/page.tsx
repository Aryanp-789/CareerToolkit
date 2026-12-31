import type { Metadata } from "next";
import { BookOpenCheck, BriefcaseBusiness, UserRoundPlus } from "lucide-react";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = { title: "Create account | CareerToolkit" };

export default function Register() {
  return (
    <main className="container auth-layout">
      <section className="auth-intro">
        <span className="eyebrow">Get started</span>
        <h1>Make room for your next opportunity.</h1>
        <p>Create an account to save your work and manage your CareerToolkit activity.</p>
        <div className="auth-benefits">
          <div className="auth-benefit"><BookOpenCheck size={19} aria-hidden="true" /> Explore learning resources</div>
          <div className="auth-benefit"><BriefcaseBusiness size={19} aria-hidden="true" /> Keep career tools within reach</div>
          <div className="auth-benefit"><UserRoundPlus size={19} aria-hidden="true" /> Manage your profile and purchases</div>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="register-heading">
        <h2 id="register-heading">Create your account</h2>
        <p className="muted">A few details to get started.</p>
        <RegisterForm />
      </section>
    </main>
  );
}
