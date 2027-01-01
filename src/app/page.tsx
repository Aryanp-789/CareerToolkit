import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  BriefcaseBusiness,
  FileText,
  GraduationCap,
  LayoutTemplate,
  MessageSquareText,
  Search,
  ShieldCheck,
  Target,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadPublishedEbookCatalog } from "@/lib/ebooks/catalog";
import { loadWikiLearningLibrary } from "@/lib/ebooks/wiki-catalog";
import { formatWikiSummary, formatWikiTitle } from "@/lib/ebooks/wiki-presentation";
import { wikiDetailHref } from "@/lib/ebooks/wiki-routes";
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
  const supabase = await createClient();
  const [catalog, wikiLibrary, session] = await Promise.all([
    loadPublishedEbookCatalog(supabase),
    loadWikiLearningLibrary(supabase),
    getSessionUser(),
  ]);
  const featuredEbooks = catalog.ebooks.slice(0, 3);
  const featuredWiki = wikiLibrary.resources.slice(0, 3);
  const categories = catalog.categories.filter((category) => !category.parentId).slice(0, 6);
  const careerServices = services.filter((service) => service.slug !== "ebooks");

  return (
    <main>
      <section className="home-hero">
        <div className="container home-hero-grid">
          <div className="home-hero-copy">
            <span className="eyebrow">Practical learning. Real career tools.</span>
            <h1>Build skills for <span>what comes next.</span></h1>
            <p>
              Explore technology learning resources and practical career services, all in one place.
              Start with a topic or find the support that fits your next move.
            </p>
            <form className="home-search" action="/ebooks">
              <Search size={20} aria-hidden="true" />
              <input
                type="search"
                name="search"
                aria-label="Search learning resources"
                placeholder="Search technologies, methods, or authors"
              />
              <button className="btn" type="submit">Search</button>
            </form>
            <div className="home-hero-actions">
              <Link className="btn" href="/ebooks">Explore learning</Link>
              <Link className="btn secondary" href="/ebooks#ebook-library-title">Browse ebooks</Link>
            </div>
            {(catalog.ebooks.length > 0 || wikiLibrary.resources.length > 0) ? (
              <div className="home-stat-row" aria-label="Available learning content">
                {catalog.ebooks.length > 0 ? (
                  <div className="home-stat">
                    <strong>{catalog.ebooks.length}</strong>
                    <span>published ebooks</span>
                  </div>
                ) : null}
                {wikiLibrary.resources.length > 0 ? (
                  <div className="home-stat">
                    <strong>{wikiLibrary.resources.length}</strong>
                    <span>Wiki learning resources</span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="home-hero-visual" aria-hidden="true">
            <div className="learning-illustration">
              <div className="learning-illustration-core">
                <GraduationCap />
              </div>
              <div className="learning-float-card one"><BookOpen size={19} /> Learn by doing</div>
              <div className="learning-float-card two"><ShieldCheck size={19} /> Your next step, clearer</div>
            </div>
          </div>
        </div>
      </section>

      <section className="container home-section" aria-labelledby="home-categories-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Explore learning</span>
            <h2 id="home-categories-title">Find a topic to get started</h2>
            <p className="muted">Browse categories from the live ebook catalog.</p>
          </div>
          <Link className="home-card-link" href="/ebooks#ebook-library-title">
            View learning library <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        {categories.length ? (
          <div className="grid">
            {categories.map((category) => {
              const subcategoryCount = catalog.categories.filter((item) => item.parentId === category.id).length;
              return (
                <article className="card category-card" key={category.id}>
                  <span className="icon-tile"><BookOpen size={21} aria-hidden="true" /></span>
                  <h3>{category.name}</h3>
                  <p className="muted">
                    {subcategoryCount
                      ? `${subcategoryCount} ${subcategoryCount === 1 ? "subcategory" : "subcategories"}`
                      : "Explore available learning material"}
                  </p>
                  <Link className="home-card-link" href="/ebooks#ebook-library-title">
                    Browse resources <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="ebook-empty-state">
            <h3>Categories are being prepared</h3>
            <p className="muted">Visit the library to see published learning resources.</p>
            <Link className="btn secondary" href="/ebooks">Browse the library</Link>
          </div>
        )}
      </section>

      <section className="home-section home-section-alt" aria-labelledby="home-ebooks-title">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Ebook library</span>
              <h2 id="home-ebooks-title">Recently published guides</h2>
              <p className="muted">A selection from the latest published content in the library.</p>
            </div>
            <Link className="home-card-link" href="/ebooks#ebook-library-title">
              Browse all ebooks <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          {featuredEbooks.length ? (
            <div className="grid">
              {featuredEbooks.map((ebook) => (
                <article className="card ebook-card" key={ebook.id}>
                  <Link className="ebook-cover-link" href={`/ebooks/${ebook.id}`} aria-label={`View ${ebook.title}`}>
                    {ebook.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ebook.coverUrl} alt={`${ebook.title} cover`} className="ebook-cover" />
                    ) : (
                      <div className="ebook-cover ebook-cover-placeholder" aria-hidden="true">CareerToolkit</div>
                    )}
                  </Link>
                  <div className="ebook-card-meta">
                    <span className="tag">{ebook.categoryName ?? "Learning resource"}</span>
                    <span className={`tag ${ebook.accessLevel === "free" ? "tag-free" : "tag-restricted"}`}>
                      {ebook.accessLevel === "free" ? "Free" : "Restricted"}
                    </span>
                  </div>
                  <h3><Link href={`/ebooks/${ebook.id}`}>{ebook.title}</Link></h3>
                  <p className="muted">{ebook.author ? `By ${ebook.author}` : "Author not listed"}</p>
                  <Link className="btn secondary" href={`/ebooks/${ebook.id}`}>View details</Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="ebook-empty-state">
              <h3>No ebooks published yet</h3>
              <p className="muted">Published resources will appear here when available.</p>
            </div>
          )}
        </div>
      </section>

      <section className="container home-section" aria-labelledby="home-wiki-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Wiki resources</span>
            <h2 id="home-wiki-title">Learn from community material</h2>
            <p className="muted">Public Markdown learning resources synchronized from the CareerToolkit Wiki.</p>
          </div>
          <Link className="home-card-link" href="/ebooks#wiki-resource-title">
            Explore Wiki resources <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        {featuredWiki.length ? (
          <div className="grid">
            {featuredWiki.map((resource) => {
              const summary = formatWikiSummary(resource.summary);
              return (
                <article className="card wiki-resource-card" key={resource.wikiPath}>
                  <div className="ebook-card-meta">
                    <span className="tag tag-free">Free Wiki material</span>
                    {resource.categoryName ? <span className="tag">{resource.categoryName}</span> : null}
                  </div>
                  <h3>{formatWikiTitle(resource.title)}</h3>
                  {summary ? <p>{summary}</p> : null}
                  <Link className="btn secondary" href={wikiDetailHref(resource.wikiPath)}>
                    Read learning material
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="ebook-empty-state">
            <h3>No Wiki resources available yet</h3>
            <p className="muted">
              {wikiLibrary.migrationRequired
                ? "The Wiki library setup is required before synchronized resources can appear."
                : "Synchronized public learning material will appear here when available."}
            </p>
          </div>
        )}
      </section>

      <section className="home-section home-section-alt" aria-labelledby="home-services-title">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Career services</span>
              <h2 id="home-services-title">Practical support for your next move</h2>
              <p className="muted">Explore the career tools and services already available on CareerToolkit.</p>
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
            <h2 id="home-why-title">Learning and career tools, connected</h2>
          </div>
        </div>
        <div className="grid">
          <article className="card value-card">
            <span className="icon-tile"><BookOpenCheck size={22} aria-hidden="true" /></span>
            <h3>Resources from the live library</h3>
            <p className="muted">Browse published ebooks and synchronized public Wiki material, not placeholder listings.</p>
          </article>
          <article className="card value-card">
            <span className="icon-tile"><BriefcaseBusiness size={22} aria-hidden="true" /></span>
            <h3>Practical career services</h3>
            <p className="muted">Find resume, interview, profile, and consulting tools alongside technical learning.</p>
          </article>
          <article className="card value-card">
            <span className="icon-tile"><ShieldCheck size={22} aria-hidden="true" /></span>
            <h3>Access that respects your account</h3>
            <p className="muted">Manage your profile and purchases while restricted ebook files remain protected.</p>
          </article>
        </div>
      </section>

      <section className="container home-section" id="about" aria-labelledby="home-about-title">
        <div className="home-cta">
          <div>
            <span className="eyebrow">About CareerToolkit</span>
            <h2 id="home-about-title">One place to learn and move forward</h2>
            <p>
              CareerToolkit brings together technology learning resources and career tools so you can
              build skills and prepare for the next step at your own pace.
            </p>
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
            <h2 id="home-contact-title">Find the right next step</h2>
            <p className="muted">Browse the learning library or explore the career service that fits your goals.</p>
          </div>
          <Link className="btn secondary" href="/career-consulting">Explore career consulting</Link>
        </div>
      </section>
    </main>
  );
}
