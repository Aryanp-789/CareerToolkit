import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and conditions | CareerToolkit",
  description: "Draft terms for CareerToolkit, pending owner and legal review.",
};

export default function TermsPage() {
  return (
    <main className="container section">
      <article className="wiki-detail">
        <span className="eyebrow">CareerToolkit legal information</span>
        <h1>Terms and conditions</h1>
        <p><strong>DRAFT — PENDING OWNER/LEGAL REVIEW</strong></p>
        <div className="notice" role="note">
          This draft contains placeholders for business and legal decisions. Confirm and approve those
          details before treating these terms as effective or relying on them for a transaction.
        </div>

        <h2>Using CareerToolkit</h2>
        <p>
          CareerToolkit provides public learning materials, ebook listings, and information about career
          tools and services. Some account, purchase, or saved-information features may require sign-in.
          <strong> [OWNER/LEGAL TO CONFIRM:</strong> eligibility, acceptable-use rules, and any account
          suspension or termination process.]
        </p>

        <h2>Ebooks, purchases, and downloads</h2>
        <p>
          The platform distinguishes public or free resources from restricted ebooks. The current
          implementation is designed to require an authenticated account and verified access before
          providing a restricted ebook download. Confirm that this accurately describes the production
          purchase and fulfillment flow.
        </p>
        <p>
          <strong>[OWNER TO COMPLETE:</strong> prices, applicable taxes or fees, payment confirmation,
          failed or pending payments, cancellation rules, refund policy, and how customers can request help.
          No refund promise or guarantee is made by this draft.]
        </p>

        <h2>Career services and limitations</h2>
        <p>
          CareerToolkit pages describe services such as resume support, profile optimization, mock
          interviews, and consulting. <strong>[OWNER/LEGAL TO DEFINE:</strong> what each service includes,
          delivery timelines, any required customer information, and limitations or outcome disclaimers.
          Do not assume a particular career, interview, or hiring outcome.]
        </p>

        <h2>Content and intellectual property</h2>
        <p>
          The site may contain CareerToolkit materials, user-submitted information, and third-party or
          community learning content. <strong>[OWNER/LEGAL TO COMPLETE:</strong> ownership and license terms,
          permitted personal or professional use, attribution requirements, copying or redistribution
          rules, and the process for reporting rights concerns.]
        </p>

        <h2>User-submitted information</h2>
        <p>
          Some features may accept resume details, profile links, or career-service request information.
          <strong> [OWNER/LEGAL TO COMPLETE:</strong> any user-content permissions, responsibilities, and
          deletion or retention terms. See the draft <a href="/privacy">Privacy policy</a> for data-practice
          items that also require confirmation.]
        </p>

        <h2>Availability, warranties, and liability</h2>
        <p>
          <strong>[OWNER/LEGAL TO DEFINE:</strong> availability commitments, content accuracy or update
          limitations, warranties, liability limitations, and any exclusions required by applicable law.
          This placeholder is not an operative warranty disclaimer or liability limitation.]
        </p>

        <h2>Governing law, disputes, and changes</h2>
        <p>
          <strong>[OWNER/LEGAL TO COMPLETE:</strong> governing law, venue or dispute process, how term
          changes are communicated, and the effective date.]
        </p>

        <h2>Business and contact details</h2>
        <ul>
          <li><strong>[OWNER TO COMPLETE:</strong> legal business name and address]</li>
          <li><strong>[OWNER TO COMPLETE:</strong> customer support contact]</li>
          <li><strong>[OWNER TO COMPLETE:</strong> effective date and applicable jurisdictions]</li>
        </ul>
      </article>
    </main>
  );
}
