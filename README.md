# CareerToolkit

CareerToolkit is a Next.js application organized into six business modules: E-books, Resume Builder, Resume Templates, Naukri Profile Optimization, Mock Interviews and Career Consulting. It includes Supabase authentication, a role-protected admin console, profile management, and an ebook library with access-controlled downloads.

> **Production note:** Run all migrations in a non-production project first and complete the manual Auth, Storage, Razorpay and deployment checks below. The ebook checkout uses server-verified payment state; do not treat the legacy generic Razorpay endpoints as ebook entitlements.

## Stack
- Next.js App Router + React + TypeScript
- Tailwind CSS v4
- Supabase PostgreSQL, Auth and Storage
- Private Cloudflare R2 ebook notes with short-lived signed downloads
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

Open http://localhost:3001. The development server uses port 3001 and a separate `.next-dev` build directory to avoid collisions with production builds. The site can render without provider credentials; provider-backed endpoints require valid environment variables.

## 3. Configure Supabase
1. Create a Supabase project. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
2. Run migrations `001_initial_schema.sql` through `005_ebook_learning_metadata.sql` in order using the Supabase SQL Editor (or your normal migration workflow). Migration 004 safely restores the ebook catalog columns and category table if they are missing. Then run `006_seed_ebook_learning_categories.sql` to insert the learning-library taxonomy; it is safe to rerun and does not create ebook records. For the Wiki library, review and manually run `007_github_wiki_learning_content.sql`.
3. Configure `SUPABASE_SERVICE_ROLE_KEY` as a server-only secret. Never prefix it with `NEXT_PUBLIC_` or use it in browser code. It is required for the admin user list and trusted payment processing.
4. Migration 003 creates the private `ebook-files` bucket and public-read `ebook-covers` bucket with upload/download policies. It also creates the ebook tables and RLS policies; do not replace them with broad access policies.
5. To create the first administrator, register a normal account, find its ID in Supabase Authentication → Users, then have the database owner promote that specific profile in the SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = 'AUTH_USER_UUID';
   ```

   Do not expose an admin registration flow or allow users to update their own role. Existing `candidate` and `consultant` roles remain non-admin.
6. After applying migrations 005 and 006, manage main categories and subcategories from `/admin/categories`, and manage ebook metadata and validated uploads from `/admin/ebooks`. Users browse and search published resources at `/ebooks`; free downloads and paid restricted downloads still use the existing authenticated download and checkout flows.

## 3a. GitHub Wiki learning library
Set `GITHUB_WIKI_REPOSITORY=owner/repository` to the repository whose Wiki should be synchronized. The approved public source is `devopspracticeonly/devops-interview-preparation`; `.env.example` contains that repository name. Public Wiki synchronization does not require a GitHub token. If a private Wiki is used later, provide `GITHUB_WIKI_TOKEN` as a server-only secret; never prefix it with `NEXT_PUBLIC_`.

Only public learning material is synchronized. A public Wiki is readable outside CareerToolkit, so do not put paid or restricted chapters there. Apply migration 007 manually before using `/admin/wiki-sync`. Synchronization is a manual admin action: it stages and validates a complete snapshot before making it active. The admin result reports discovered, imported, skipped, failed, duplicate, and invalid page-type counts with per-page reasons. Parse failures or duplicate normalized slugs stop publication and leave the previous snapshot active; intentionally private or inaccessible ebook-linked pages are listed as skipped. Wiki category and topic pages upsert the existing `ebook_categories` rows by their stable `slug`; existing category IDs and ebook references are preserved, and missing Wiki categories are never deleted. An `Ebook--...` page updates only the matching existing published free ebook's Wiki-owned metadata (title, author, description, outcomes, and category); access level, price, publication status, file paths, payments, and orders are not changed. `/ebooks` reads the cached Supabase snapshot and does not contact GitHub for each visitor. Failed or incomplete syncs leave the previous snapshot active.

Current flat Wiki pages without metadata are imported as free Wiki resources; titles come from the first Markdown H1 or page name, and a short description is derived from the first paragraph. For richer metadata, add YAML frontmatter at the top of a Wiki Markdown page:

```yaml
---
kind: article
title: Kubernetes deployment strategies
author: Optional author
description: A concise public learning summary.
category_slug: cloud-computing-devops-kubernetes
category_name: Kubernetes
parent_category_slug: cloud-computing-devops
parent_category_name: Cloud Computing and DevOps
visibility: public
learning_outcomes:
  - Compare deployment strategies
  - Identify rollout and rollback risks
---
```

Use page names `Category--<slug>.md`, `Topic--<parent-slug>--<subcategory-slug>.md`, `Ebook--<slug>.md`, and `Chapter--<ebook-slug>--<number>--<slug>.md` for structured pages. Category and topic pages require a globally unique `category_slug`; topic pages also require `parent_category_slug` for an existing main category. Ebook and chapter pages must include `ebook_id` for an existing published free Supabase ebook. Pages referencing missing, unpublished, or restricted ebooks are skipped; no ebook or order is created or deleted. Set `draft: true`, `published: false`, or `visibility: restricted` to exclude a page from the public snapshot.

Wiki Markdown is rendered with HTML disabled and sanitization enabled. Actual ebook PDFs remain in the private Supabase Storage bucket and continue using the existing authenticated download flow.

## 3b. Cloudflare R2 study notes
Set the server-only `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME=my-career-website-data` variables in `.env.local`. For Vercel, the `Sync R2 environment to Vercel` GitHub Actions workflow upserts these values into Production and Preview; configure its GitHub secrets and variables as described below. Never expose the access credentials through a `NEXT_PUBLIC_` variable. The private bucket must contain the exact `ebooks/{CATEGORY}/{TECHNOLOGY}/{TECHNOLOGY}_notes.txt` keys from the library catalog.

The existing `/ebooks` page combines published Supabase ebooks and TXT notes discovered dynamically from the R2 `ebooks/` prefix in one library interface. The server lists and caches TXT object metadata for 60 seconds; new files in the documented category/technology/filename layout appear after the cache expires and the page refreshes. `GET /api/ebooks/search` returns catalog metadata only. Viewing a note requires a signed-in user and fetches only the selected object through `GET /api/ebooks/document`; `GET /api/ebooks/download` checks the discovered object and redirects to a 60-second presigned URL. Both document routes validate that the exact object key is present in the discovered catalog. The two sources remain separate internally; R2 notes do not need Supabase ebook rows. There is no chatbot in the current app to connect to the notes endpoint.

## 4. Configure Razorpay
Set test credentials in `.env.local`:
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

Create a webhook pointing to `https://YOUR_DOMAIN/api/webhooks/razorpay` and configure the same webhook secret in `RAZORPAY_WEBHOOK_SECRET`. The ebook checkout creates orders from the server-stored ebook price and confirms payment with Razorpay before granting access. Test checkout and webhook delivery in Razorpay test mode before production.

For the ebook dashboard, users can purchase restricted ebooks in the app; the API creates the order at `POST /api/ebooks/{id}/orders`, and confirmation is handled by `POST /api/ebooks/orders/verify`. The existing generic endpoint `POST /api/payments/create-order` is not an ebook entitlement flow. Its example request is retained for other integrations only:

```json
{"amountPaise":29900,"receipt":"ct-order-1001"}
```

The generic `POST /api/payments/verify` endpoint does not grant ebook access. Do not use it to validate ebook purchases.

## 5. Configure Resend
Verify a sending domain in Resend, then set `RESEND_API_KEY` and `EMAIL_FROM`. A test endpoint is available at `POST /api/email/test` with `{"to":"your-email@example.com"}`. Protect or remove this test endpoint before public launch and add rate limiting.

## 6. Deploy to Vercel
1. In Vercel, add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and the Razorpay variables. Keep service-role and Razorpay secrets server-only.
2. Set `NEXT_PUBLIC_APP_URL` to the production origin and add the production callback URL to Supabase Auth's allowed redirect URLs.
3. Configure the Razorpay webhook to use the production `/api/webhooks/razorpay` URL and the matching webhook secret.
4. To sync R2 settings without entering them in Vercel, add these GitHub Actions repository secrets: `VERCEL_TOKEN`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY`. Add `VERCEL_PROJECT_ID` under repository variables; add `VERCEL_TEAM_ID` too if the project belongs to a Vercel team. Run **Actions → Sync R2 environment to Vercel → Run workflow** once, then redeploy the current commit (or push a new commit). The workflow upserts the R2 variables for Production and Preview. Afterward, normal Vercel Git deployments use the stored values; rerun the workflow after rotating R2 credentials.
5. Deploy using your usual approved workflow, then test login, admin authorization, ebook upload, free download, restricted purchase and webhook reconciliation with non-production accounts.

## 7. GitHub CI
The workflow in `.github/workflows/ci.yml` installs dependencies, runs TypeScript checks and builds on pushes/PRs. Vercel's Git integration performs deployment. `npm install` will create `package-lock.json`; commit it for reproducible CI installs (then you can change the workflow to `npm ci`).

## 8. Module map
- `src/modules/` – place domain logic for each service.
- `src/app/<module>/` – public service pages.
- `src/app/api/<module>/` – server-side API routes.
- `src/lib/` – shared Supabase, payment and email integrations.
- `supabase/migrations/` – versioned database schema.

## 9. Operational checks
- Apply migrations only after reviewing them and confirming a database backup.
- Verify that ordinary users cannot access `/admin`, change roles, upload/delete files, or download restricted ebooks without a paid entitlement.
- Verify that admins can manage ebooks/categories and that ebook file downloads are served through authorized signed URLs.
- Test signup, login, password recovery, email confirmation settings, and checkout in a non-production Supabase/Razorpay environment.
- Add operational requirements such as refunds, rate limiting, audit logs, monitoring, privacy/terms pages and applicable compliance review before launch.

## 10. Useful commands

```powershell
npm run dev
npm run typecheck
npm run test
npm run build
npm start
```

Health check: `GET /api/health`.
