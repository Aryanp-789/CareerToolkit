# CareerToolkit – deployable modular starter

CareerToolkit is a single Next.js application organized into six independently maintained business modules: E-books, Resume Builder, Resume Templates, Naukri Profile Optimization, Mock Interviews and Career Consulting.

> **Scope and production note:** This ZIP is a working application foundation and deployment starter, not a finished commercial platform. The public pages, module routing, health endpoint, Supabase schema/RLS baseline, Razorpay order/signature endpoints, Resend helper and CI workflow are included. User-facing signup/login forms, complete CRUD workflows, PDF design/export, consultant scheduling, admin authorization, payment-to-product entitlement persistence and production webhook processing still require implementation and testing. Do not accept real customer payments until those workflows and policies are completed and independently tested.

## Stack
- Next.js App Router + React + TypeScript
- Tailwind CSS v4
- Supabase PostgreSQL, Auth and Storage
- Razorpay payment integration foundation
- Resend email integration foundation
- GitHub Actions CI and Vercel hosting

## 1. Prerequisites
Install Node.js 22 LTS (or a supported current LTS), Git and VS Code. Create accounts at GitHub, Supabase, Vercel, Razorpay and Resend.

## 2. Run locally

```powershell
cd careertoolkit
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000. The site can render without provider credentials. Provider-backed endpoints require valid environment variables.

## 3. Configure Supabase
1. Create a Supabase project and copy its Project URL and publishable/anon key.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
3. Open Supabase SQL Editor and run `supabase/migrations/001_initial_schema.sql`.
4. Create private Storage buckets named `ebooks`, `resume-files`, `resume-templates`, and `naukri-reports`.
5. Add storage policies that authorize only the owner/admin/assigned consultant. Do not make candidate files public.
6. Review and extend RLS for consultant and admin operations. The migration intentionally does not grant broad admin access by default.

## 4. Configure Razorpay
Set test credentials in `.env.local`:
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

Create a webhook pointing to `https://YOUR_DOMAIN/api/webhooks/razorpay` and subscribe to relevant payment/order events. The included webhook verifies the signature but has a TODO for idempotent database persistence and entitlement updates. Implement that before production.

Create an order with `POST /api/payments/create-order` and JSON such as:

```json
{"amountPaise":29900,"receipt":"ct-order-1001"}
```

Verify checkout response with `POST /api/payments/verify`. The endpoint verifies signature only; your server must also persist the payment and grant the purchased entitlement after verification/webhook reconciliation.

## 5. Configure Resend
Verify a sending domain in Resend, then set `RESEND_API_KEY` and `EMAIL_FROM`. A test endpoint is available at `POST /api/email/test` with `{"to":"your-email@example.com"}`. Protect or remove this test endpoint before public launch and add rate limiting.

## 6. Deploy to Vercel
1. Push this project to a private or public GitHub repository.
2. In Vercel, import the GitHub repository.
3. Add all required environment variables under Project Settings → Environment Variables.
4. Deploy. Vercel automatically builds on pushes to the configured production branch.
5. Add your custom domain in Vercel and configure the DNS records shown there.
6. Update `NEXT_PUBLIC_APP_URL`, Razorpay webhook URL and Resend domain configuration.

## 7. GitHub CI
The workflow in `.github/workflows/ci.yml` installs dependencies, runs TypeScript checks and builds on pushes/PRs. Vercel's Git integration performs deployment. `npm install` will create `package-lock.json`; commit it for reproducible CI installs (then you can change the workflow to `npm ci`).

## 8. Module map
- `src/modules/` – place domain logic for each service.
- `src/app/<module>/` – public service pages.
- `src/app/api/<module>/` – server-side API routes.
- `src/lib/` – shared Supabase, payment and email integrations.
- `supabase/migrations/` – versioned database schema.

## 9. Before accepting real users/payments
- Implement Supabase Auth signup/login and server-side session checks.
- Add role-aware server authorization for candidate, consultant and admin.
- Add admin/consultant RLS policies or secure server-only service-role operations.
- Implement complete CRUD, input validation, upload scanning/limits and private signed downloads.
- Persist Razorpay orders, payment IDs, webhook events and product entitlements idempotently.
- Add refund, cancellation, booking conflict and rescheduling workflows.
- Add rate limiting, CAPTCHA/abuse controls, audit logs, backups and monitoring.
- Add privacy policy, terms, refund policy, consent and applicable Indian tax/business compliance review.
- Test with Razorpay test mode and non-production users before switching to live mode.

## 10. Useful commands

```powershell
npm run dev
npm run typecheck
npm run build
npm start
```

Health check: `GET /api/health`.
