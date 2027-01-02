import ServicePage from "@/components/ServicePage";
import { ResumeTemplateLibrary } from "@/components/resume-templates/ResumeTemplateLibrary";

export default function Page() {
  return (
    <>
      <ServicePage slug="resume-templates" />
      <section className="container section resume-template-section" aria-labelledby="resume-template-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Live template library</span>
            <h2 id="resume-template-title">Choose a resume template</h2>
            <p className="muted">New templates uploaded to our secure storage appear here automatically.</p>
          </div>
        </div>
        <ResumeTemplateLibrary />
      </section>
    </>
  );
}