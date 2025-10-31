# EyeBounty Codebase Overview

This document explains the architecture, stack, data model, and core flows of the EyeBounty project as implemented in this repository.

## Executive Summary

EyeBounty is a Vite + React (TypeScript) web app backed by Supabase for auth, database, storage, Realtime, and Edge Functions. It connects brands and creators via campaign opportunities. Creators submit content and social links; the system periodically scrapes view counts from TikTok/YouTube, automatically calculates earnings, and provides dashboards and analytics. Payments/funding use Paystack via Edge Functions. An optional headless Instagram scraper microservice exists but Instagram is currently disabled in the UI.

## Tech Stack

- Frontend: React 18, TypeScript, React Router v6, TanStack Query, TailwindCSS, shadcn/ui, recharts
- Build: Vite 5 with @vitejs/plugin-react-swc
- State/UX: Context for auth, custom hooks, toast/sonner, TooltipProvider
- Backend (BaaS): Supabase
  - Auth, Storage, Database (Postgres + RLS), Realtime
  - Edge Functions in Deno
  - SQL migrations and triggers
- Payments: Paystack (via Edge Functions)
- Optional: Instagram headless scraper (Node + Puppeteer) standalone service

## Repository Structure

- `index.html` — Vite entry, mounts `#root`; loads `gptengineer.js`; loads `/src/main.tsx`
- `vite.config.ts` — Dev server on port 8080; alias `@ -> ./src` ; dev-only `lovable-tagger`
- `tailwind.config.ts` and `postcss.config.js` — Tailwind setup with themed CSS variables and animations
- `tsconfig*.json` — Path aliasing to `@/*`, relaxed strictness
- `eslint.config.js` — TS/React rules, disables no-unused for DX
- `src/`
  - `main.tsx` — React root
  - `App.tsx` — Router and providers (QueryClient, TooltipProvider, AuthProvider, Toasters)
  - `components/` — UI and domain components (Navbar, OpportunityCard, AnalyticsDashboard, etc.)
  - `pages/` — Route pages (Dashboard, Opportunities, Create/Edit/Apply, Profile, Auth, etc.)
  - `context/AuthContext.tsx` — Auth/session/role management via Supabase
  - `services/opportunityService.ts` — Supabase queries, analytics aggregation, Edge Function invocations
  - `hooks/useRealtimeViewTracking.ts` — Schedules batch view scrapes + Realtime subscriptions
  - `integrations/supabase/` — `client.ts` (Supabase client) and generated `types.ts`
  - `lib/` — helpers (`supabase.ts` user helpers, `utils.ts` classnames)
  - `types/` — app-level database types (narrowed)
- `supabase/`
  - `config.toml` — project_id and function JWT configs
  - `migrations/` — SQL migrations including scrape metadata and earnings triggers
  - `functions/` — Edge Functions: `social-media-views`, `batch-track-views`, payments (`fund-campaign`, `verify-payment`, `paystack-webhook`, `process-creator-payout`)
- `instagram-scraper/` — Optional microservice (Express + Puppeteer + Dockerfile)
- Docs: `README.md`, `REALTIME_TRACKING_SETUP.md`, `EARNINGS_CALCULATION_EXPLANATION.md`, `FIXES_SUMMARY.md`, `INSTAGRAM_REMOVAL_SUMMARY.md`, `LATEST_FIXES.md`

## Frontend Architecture

- Entry: `index.html` mounts root; `src/main.tsx` renders `<App />`.
- Providers: `App.tsx`
  - `QueryClientProvider` (TanStack Query) for data fetching/caching
  - `TooltipProvider`, `Toaster` + `Sonner` for UI feedback
  - `AuthProvider` wraps Router to expose `session`, `user`, `userRole`
- Routing: React Router v6
  - Public: `/`, `/login`, `/register`, `/opportunities`, `/opportunities/:id`, `/how-it-works`
  - Protected with `AuthRoute`: `/dashboard`, `/profile`, role-gated routes like `/create-opportunity`, `/edit-opportunity/:id`, `/opportunities/:id/apply`, `/profile-settings` (creator only)
- Auth: `context/AuthContext.tsx`
  - Listens to `supabase.auth.onAuthStateChange`
  - Persists `session`, `user`, `userRole` (from `user_metadata.role`)
  - Exposes `signUp`, `signIn`, `signOut` with toast feedback
- Role Gate: `components/AuthRoute.tsx` checks auth + `allowedRoles`

## Core Pages and Flows

- Dashboard (`pages/Dashboard.tsx`)
  - Branches by role:
    - Brand: tabs for Campaigns, Applications (Pending/Approved subtabs), Analytics
    - Creator: tabs for Opportunities and My Applications (Pending/Approved subtabs)
  - Triggers `batchTrackViews` when brand Applications tab is active to refresh view counts
  - Uses TanStack Query to fetch opportunities/applications per user
- Create Opportunity (`pages/CreateOpportunity.tsx`)
  - Form validation with Zod
  - Optional uploads to Supabase Storage (`campaign-assets`) for video and images
  - Creates `opportunities` row with tags and media
  - Optional campaign funding (Paystack) via `initiateCampaignFunding` Edge Function
- Apply Opportunity (`pages/ApplyOpportunity.tsx`)
  - Creator uploads content video to Storage; submits application with platform and public social link
  - Platform options: `tiktok`, `youtube`, `other` (Instagram removed)
- Opportunity Detail (`pages/OpportunityDetail.tsx`)
  - Shows campaign details, media, and application lists by status (brand view)
  - Brand can approve/reject applications; approved apps get view tracking + earnings

## Services and Integrations

- Supabase Client `src/integrations/supabase/client.ts`
  - Creates typed client using generated `Database` types; uses project URL and publishable (anon) key
  - Note: Anon key is embedded for frontend usage; Edge Functions use service role keys from env
- Opportunity Service `src/services/opportunityService.ts`
  - CRUD for `opportunities`, `applications`
  - Brand analytics aggregation: sums views/applications and reads `view_history` snapshots to build 30-day series
  - Edge Function invocations:
    - `social-media-views` fetches views for a given URL/platform
    - `batch-track-views` schedules and updates views for approved applications
    - `fund-campaign`, `verify-payment`, `process-creator-payout`
- Realtime Tracking `src/hooks/useRealtimeViewTracking.ts`
  - Subscribes to `public.view_history` inserts and triggers `batchTrackViews` on interval (default 30s)

## UI and Analytics

- `components/AnalyticsDashboard.tsx`
  - Displays KPIs: total views, total applications, averages
  - Line chart of views over time (per campaign or all) using `recharts`
  - Hooks into realtime tracking to refresh when new data appears
- UI Library: shadcn/ui components in `components/ui/` integrated with Tailwind theme in `tailwind.config.ts`

## Database Schema and Migrations

- Baseline Schema `supabase-schema.sql`
  - Tables: `public.opportunities`, `public.applications`
  - Constraints: non-negative checks, enum-like text constraints (status, platform)
  - RLS Policies:
    - Brands can insert/update/delete their own opportunities
    - Authenticated users can read active opportunities
    - Creators can insert own applications; brands can read/update applications for their campaigns; creators can read own
  - Triggers: `handle_updated_at()` to set `updated_at`
- Migrations `supabase/migrations/`
  - `20251029133900-add-scrape-fields.sql` adds `last_scraped_at`, `next_scrape_after`, `scrape_error_count` to `applications` + indexes
  - `20251029191500-auto-calculate-earnings.sql` adds function + triggers to compute `earned_amount = min((view_count/1000)*payment_rate, cap_per_creator)` when status is approved and view_count changes (also on insert)
  - `20251029191501-update-payout-trigger.sql` updates payout trigger to avoid directly updating `earned_amount` (now handled by earnings trigger) while updating campaign stats/budget
- Additional tables implied in code:
  - `view_history` snapshot table for Realtime analytics
  - `creator_payouts`, `campaign_fundings` used by services and payment functions

## Edge Functions

- `social-media-views`
  - Accepts `{ url, platform }`; validates platform currently `tiktok` or `youtube`
  - Scrapes view count from public pages (multiple patterns, handles K/M/B abbreviations)
  - Returns `{ views, platform, method, timestamp }`
  - Instagram scraping helper exists but platform is intentionally restricted; see `INSTAGRAM_REMOVAL_SUMMARY.md`
- `batch-track-views`
  - Selects approved applications with social links that are due (based on `next_scrape_after` and ordering by `last_scraped_at`)
  - Invokes `social-media-views` per application
  - Updates `applications.view_count` only if changed; schedules next run with jitter (60–120s) or exponential backoff on errors, and updates scrape metadata
- Payments
  - `fund-campaign` initializes Paystack payment and inserts pending record into `campaign_fundings`
  - `verify-payment` confirms Paystack transaction and updates funding status (and likely campaign budget)
  - `paystack-webhook` processes asynchronous events from Paystack
  - `process-creator-payout` inserts payout records and updates campaign stats when applications are approved

## Payments and Funding Flow (Paystack)

- Brand can optionally fund a campaign during creation or later
- Frontend calls `fund-campaign` with `opportunityId`, `amount`, `email`
- Edge Function creates a Paystack transaction and returns `authorization_url` for redirect
- On success, `verify-payment` or webhook confirms and budget is adjusted; `campaign_fundings` records are updated

## Realtime View Tracking and Earnings

- `batch-track-views` runs on demand (from UI) and is designed to run via scheduler (pg_cron instructions in `REALTIME_TRACKING_SETUP.md`)
- Upon `applications.view_count` changes, earnings are recalculated by trigger using the pay-per-1K model and capped per creator
- Frontend subscribes to `view_history` to refresh analytics in near real time

## Instagram Support

- UI: Instagram removed from platform options; docs summarize removal and future steps
- Edge: Instagram scraping helpers retained but disabled by platform gate
- Microservice: `instagram-scraper/` (Express + Puppeteer + Chromium) prepared for future re-introduction; Dockerfile provided

## Configuration and Secrets

- Frontend uses Supabase anon key in `src/integrations/supabase/client.ts` (expected for public clients)
- Edge Functions use `SUPABASE_SERVICE_ROLE_KEY` and other secrets via environment
- Function-specific secrets (examples):
  - `PAYSTACK_SECRET_KEY`
  - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BATCH_TRACK_VIEWS_LIMIT`
  - Optional Instagram cookies/tokens if re-enabled

## Developer Experience

- Start dev: `npm i && npm run dev` (Vite dev server on 8080)
- Lint: `npm run lint`
- Build/Preview: `npm run build` / `npm run preview`
- Tailwind and shadcn configured via `components.json` and `tailwind.config.ts`

## Known Limitations and Notes

- Scraping is fragile and may require updates as platforms change HTML
- Scheduler setup is required for continuous tracking (`pg_cron` + SQL in `REALTIME_TRACKING_SETUP.md`)
- Earnings model is pay-per-1K views; a fixed-payment alternative is documented in `EARNINGS_CALCULATION_EXPLANATION.md`
- Role is stored in Supabase user `user_metadata.role` and enforced client-side + RLS on data
- The `gptengineer.js` script is loaded from CDN in `index.html` and should be retained

## Quick File Cross-Reference

- Entry and Providers: `src/main.tsx`, `src/App.tsx`
- Auth: `src/context/AuthContext.tsx`, `src/components/AuthRoute.tsx`, `src/lib/supabase.ts`
- Services: `src/services/opportunityService.ts`
- Hook: `src/hooks/useRealtimeViewTracking.ts`
- Pages: `src/pages/*.tsx` (Dashboard, CreateOpportunity, ApplyOpportunity, OpportunityDetail, etc.)
- Supabase: `supabase/functions/*`, `supabase/migrations/*`, `supabase-schema.sql`, `supabase/config.toml`
- Optional IG microservice: `instagram-scraper/`

## How Everything Connects (High-Level)

1. Brand creates a campaign (opportunity) and optionally funds it (Paystack)
2. Creator applies with a content upload and a public social link
3. Brand reviews and approves; approved apps become eligible for scraping
4. `batch-track-views` periodically fetches fresh view counts via `social-media-views`
5. DB trigger recalculates `earned_amount` based on views and campaign rates/caps
6. Analytics dashboard aggregates totals and time series from `applications` and `view_history`
7. Realtime events prompt the UI to refresh dashboards/metrics

---

For deployment and tracking schedules, follow `REALTIME_TRACKING_SETUP.md`. For earnings model alternatives and recent changes, see the documentation files in the repository root.
