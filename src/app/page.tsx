import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  FileText,
  LayoutTemplate,
  MessageSquareText,
  ShieldCheck,
  Target,
} from "lucide-react";
import { services } from "@/lib/services";
import { getSessionUser } from "@/lib/auth/session";

const serviceIcons = {
  "resume-builder": FileText,
  "resume-templates": LayoutTemplate,
  "naukri-optimization": Target,
  "mock-interviews": MessageSquareText,
  "career-consulting": BriefcaseBusiness,
};

export default async function Home() {
  const session = await getSessionUser();
  const careerServices = services.filter((service) => service.slug !== "ebooks");

  return (
    <main>
      <section className="home-hero">
        <div className="container home-hero-grid">
          <div className="home-hero-copy">
            <span className="eyebrow">Practical tools. Confident next steps.</span>
            <h1>Move your career <span>forward.</span></h1>
            <p>
              Get practical support for your resume, profile, interviews, and career decisions.
              Choose the service that fits your next move.
            </p>
            <div className="home-hero-actions">
              <Link className="btn" href="#home-services-title">Explore services</Link>
              <Link className="btn secondary" href="/career-consulting">Talk to a consultant</Link>
            </div>
          </div>
          <div className="home-hero-visual" aria-hidden="true">
            <div className="learning-illustration">
              <div className="learning-illustration-core">
                <BriefcaseBusiness />
              </div>
              <div className="learning-float-card one"><FileText size={19} /> Stronger applications</div>
              <div className="learning-float-card two"><ShieldCheck size={19} /> Support for your next step</div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section home-section-alt" aria-labelledby="home-services-title">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Career services</span>
              <h2 id="home-services-title">Practical support for your next move</h2>
              <p className="muted">Explore the career tools and services available on CareerToolkit.</p>
            </div>
          </div>
          <div className="grid">
            {careerServices.map((service) => {
              const Icon = serviceIcons[service.slug as keyof typeof serviceIcons] ?? BriefcaseBusiness;
              return (
                <article className="card service-card" key={service.slug}>
                  <span className="icon-tile"><Icon size={22} aria-hidden="true" /></span>
                  <span className="tag">{service.price}</span>
                  <h3>{service.title}</h3>
                  <p className="muted">{service.description}</p>
                  <Link className="home-card-link" href={`/${service.slug}`}>
                    Explore service <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container home-section" aria-labelledby="home-why-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Why CareerToolkit</span>
            <h2 id="home-why-title">Career support, centered on you</h2>
          </div>
        </div>
        <div className="grid">
          <article className="card value-card">
            <span className="icon-tile"><FileText size={22} aria-hidden="true" /></span>
            <h3>Make a stronger first impression</h3>
            <p className="muted">Build a polished resume and present your experience with clarity.</p>
          </article>
          <article className="card value-card">
            <span className="icon-tile"><Target size={22} aria-hidden="true" /></span>
            <h3>Prepare for your next opportunity</h3>
            <p className="muted">Improve your profile and practice for the interviews ahead.</p>
          </article>
          <article className="card value-card">
            <span className="icon-tile"><ShieldCheck size={22} aria-hidden="true" /></span>
            <h3>Get practical, focused guidance</h3>
            <p className="muted">Choose support that matches your goals and where you are in your career.</p>
          </article>
        </div>
      </section>

      <section className="container home-section" id="about" aria-labelledby="home-about-title">
        <div className="home-cta">
          <div>
            <span className="eyebrow">Start your next step</span>
            <h2 id="home-about-title">Make your career move with confidence</h2>
            <p>Explore practical services for your resume, job search, interviews, and career plans.</p>
          </div>
          <Link className="btn" href={session.user ? "/dashboard" : "/register"}>
            {session.user ? "Open your dashboard" : "Create your account"}
          </Link>
        </div>
      </section>

      <section className="container home-section" id="contact" aria-labelledby="home-contact-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Get started</span>
            <h2 id="home-contact-title">Find the right support for your goals</h2>
            <p className="muted">Choose a service or talk with a career consultant about your next move.</p>
          </div>
          <Link className="btn secondary" href="/career-consulting">Explore career consulting</Link>
        </div>
      </section>
    </main>
  );
}
