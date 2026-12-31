import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, UserRoundPlus } from "lucide-react";
import { services } from "@/lib/services";

export default function ServicePage({ slug }: { slug: string }) {
  const service = services.find((item) => item.slug === slug);
  if (!service) {
    return (
      <main className="container section">
        <h1>Service not found</h1>
      </main>
    );
  }

  return (
    <main className="container section">
      <Link href="/" className="muted"><ArrowLeft size={16} aria-hidden="true" /> Back home</Link>
      <section className="service-hero">
        <div className="service-hero-content">
          <span className="service-icon"><BriefcaseBusiness size={26} aria-hidden="true" /></span>
          <p><span className="tag">{service.price}</span></p>
          <span className="eyebrow">Career service</span>
          <h1>{service.title}</h1>
          <p className="muted">{service.description}</p>
          <div className="notice">
            This module is included in the starter project. Connect your Supabase project and complete
            the setup in README to enable saved requests, consultant workflows and paid access.
          </div>
        </div>
      </section>
      <div className="grid service-grid">
        <article className="card service-card">
          <span className="icon-tile"><CheckCircle2 size={21} aria-hidden="true" /></span>
          <h3>How it works</h3>
          <p className="muted">Choose the service, provide the required details and track progress from your dashboard.</p>
        </article>
        <article className="card service-card">
          <span className="icon-tile"><BriefcaseBusiness size={21} aria-hidden="true" /></span>
          <h3>Secure workflow</h3>
          <p className="muted">Private records, controlled access and payment verification are designed into the platform foundation.</p>
        </article>
        <article className="card service-card">
          <span className="icon-tile"><UserRoundPlus size={21} aria-hidden="true" /></span>
          <h3>Need an account?</h3>
          <p className="muted">Sign in or create an account to continue.</p>
          <Link className="btn" href="/register">Create account</Link>
        </article>
      </div>
    </main>
  );
}
