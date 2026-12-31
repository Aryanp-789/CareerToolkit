import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy | CareerToolkit",
  description: "Draft privacy information for CareerToolkit, pending owner and legal review.",
};

export default function PrivacyPage() {
  return (
    <main className="container section">
      <article className="wiki-detail">
        <span className="eyebrow">CareerToolkit legal information</span>
        <h1>Privacy policy</h1>
        <p><strong>DRAFT — PENDING OWNER/LEGAL REVIEW</strong></p>
        <div className="notice" role="note">
          This draft describes information the platform code may handle. Confirm every data practice,
          provider, retention period, and legal requirement before treating this page as the published policy.
        </div>

        <h2>Information that may be handled</h2>
        <p>
          Depending on which features are enabled, CareerToolkit may handle information that visitors
          provide or create, including:
        </p>
        <ul>
          <li>Account details such as an email address, name, and profile information.</li>
          <li>Resume content and career details such as profile links, target roles, experience, and service-request notes.</li>
          <li>Learning and ebook records, including selected resources, order status, amounts, and payment-provider identifiers.</li>
          <li>Service information such as interview topics, consultation requests, or scheduling details.</li>
          <li>
            <strong>Owner confirmation required:</strong> whether the live site collects IP addresses, device or browser
            details, cookies beyond authentication, analytics, or other usage and diagnostic data.
          </li>
        </ul>
        <p>
          These categories reflect data structures and integrations present in the project; they do not
          confirm that every feature or collection practice is enabled in production.
        </p>

        <h2>How information may be used</h2>
        <p>
          Information may be used to operate accounts, provide learning resources, verify access to
          restricted ebooks, process orders, and administer career-service requests. Confirm the actual
          purposes, lawful bases, and any additional uses before publication.
        </p>

        <h2>Service providers and sharing</h2>
        <p>
          The project includes integrations for Supabase, Razorpay, and Resend. <strong>Owner confirmation
          required:</strong> identify which providers are active, what information each receives, applicable
          locations and subprocessors, and whether information is shared with consultants or other parties.
          Do not rely on this draft as a complete list of recipients.
        </p>

        <h2>Storage, security, and retention</h2>
        <p>
          The project includes access controls for account records and private ebook files. The owner must
          verify the production database policies, storage configuration, backups, incident procedures, and
          retention or deletion periods.
        </p>
        <p><strong>[OWNER TO COMPLETE:</strong> retention periods, deletion process, backup handling, and security contact.]</p>

        <h2>Your choices and privacy requests</h2>
        <p>
          <strong>[OWNER/LEGAL TO COMPLETE:</strong> applicable privacy rights, how to make a request, response
          timelines, account deletion steps, and any region-specific disclosures.]
        </p>

        <h2>Contact and policy details</h2>
        <ul>
          <li><strong>[OWNER TO COMPLETE:</strong> legal business or controller name]</li>
          <li><strong>[OWNER TO COMPLETE:</strong> postal address and privacy contact email]</li>
          <li><strong>[OWNER TO COMPLETE:</strong> effective date and applicable jurisdictions]</li>
        </ul>
      </article>
    </main>
  );
}
