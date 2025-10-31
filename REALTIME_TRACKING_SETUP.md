# Real-time View Tracking & Earnings Setup

This document explains the complete setup for continuous view tracking and automatic earnings calculation.

## Overview

The system now:
- **Scrapes Instagram, TikTok, and YouTube** views every 1-2 minutes continuously
- **Automatically calculates earnings** based on: `(view_count / 1000) * payment_rate`
- **Respects caps**: earnings never exceed `cap_per_creator`
- **Works 24/7** via scheduled jobs, even when no users are logged in

## Architecture

### 1. Scraping Functions

**`social-media-views`** (Edge Function)
- Scrapes view counts from Instagram, TikTok, YouTube post URLs
- Uses HTML parsing with multiple regex patterns per platform
- Returns `{ views: number }` or error if scraping fails
- No fake/fallback numbers; real scraping only

**`batch-track-views`** (Edge Function)
- Runs every minute via `pg_cron` schedule
- Fetches up to 20 approved applications due for scraping
- Calls `social-media-views` for each
- Updates `applications.view_count` when changed
- Implements per-app throttling and exponential backoff on errors

### 2. Database Schema

**New columns in `applications`:**
```sql
last_scraped_at       timestamptz  -- Last time this app was scraped
next_scrape_after     timestamptz  -- Don't scrape again until this time
scrape_error_count    integer      -- Consecutive errors (for backoff)
```

**Existing columns:**
- `view_count`: Updated by scraper
- `earned_amount`: Auto-calculated by trigger based on views

### 3. Earnings Calculation

**Trigger: `calculate_creator_earnings_trigger`**
- Runs BEFORE UPDATE/INSERT on `applications`
- Only for `status = 'approved'`
- Formula: `earned_amount = min((view_count / 1000) * payment_rate, cap_per_creator)`
- Updates automatically whenever `view_count` changes

### 4. Realtime UI Updates

**Existing infrastructure:**
- `view_history` table logs snapshots when `view_count` changes (via trigger)
- Frontend subscribes to `view_history` inserts via Supabase Realtime
- `useRealtimeViewTracking` hook refreshes analytics when updates arrive

## Deployment Steps

### 1. Apply Database Migrations

Run these migrations in order:

```bash
# Add scraping metadata fields
supabase migration up 20251029133900-add-scrape-fields.sql

# Add automatic earnings calculation
supabase migration up 20251029191500-auto-calculate-earnings.sql

# Update payout trigger to work with dynamic earnings
supabase migration up 20251029191501-update-payout-trigger.sql
```

Or via SQL Editor in Supabase Dashboard.

### 2. Deploy Edge Functions

```bash
# Deploy both functions
supabase functions deploy social-media-views
supabase functions deploy batch-track-views
```

### 3. Set Environment Variables/Secrets

In Supabase Dashboard → Edge Functions → Secrets:

```
SUPABASE_URL=https://iuwbciclauithdyeujuv.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
BATCH_TRACK_VIEWS_LIMIT=20  # Optional: batch size per run
```

**Redeploy functions after adding secrets.**

### 4. Schedule the Batch Job

Since you have `pg_cron` enabled, run this SQL in Supabase SQL Editor:

```sql
-- Schedule batch-track-views to run every minute
SELECT cron.schedule(
  'batch-track-views-every-minute',
  '* * * * *',  -- Every minute
  $$
  SELECT
    net.http_post(
      url := 'https://iuwbciclauithdyeujuv.supabase.co/functions/v1/batch-track-views',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', 'YOUR_ANON_KEY_HERE'
      ),
      body := '{}'::jsonb
    ) AS request_id;
  $$
);
```

**Replace:**
- `https://iuwbciclauithdyeujuv.supabase.co` with your project URL
- `YOUR_ANON_KEY_HERE` with your anon/public key from Project Settings → API

### 5. Verify Schedule

```sql
-- List all cron jobs
SELECT * FROM cron.job;

-- View recent runs
SELECT * FROM cron.job_run_details 
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'batch-track-views-every-minute')
ORDER BY start_time DESC 
LIMIT 10;
```

## How It Works

### Scraping Flow

1. **Every minute**, `pg_cron` triggers `batch-track-views`
2. Function queries up to 20 approved applications where:
   - `next_scrape_after IS NULL OR next_scrape_after <= now()`
   - Ordered by `last_scraped_at` (oldest first)
3. For each app:
   - Call `social-media-views` with `{ url, platform }`
   - If successful and views changed:
     - Update `applications.view_count`
     - Trigger writes to `view_history`
     - **Earnings trigger auto-calculates `earned_amount`**
   - Update scraping metadata:
     - `last_scraped_at = now()`
     - `next_scrape_after = now() + 60-120s` (jittered)
     - `scrape_error_count = 0` (or increment on error)

### Earnings Flow

1. When `view_count` updates, `calculate_creator_earnings_trigger` fires
2. Fetches `payment_rate` and `cap_per_creator` from opportunity
3. Calculates: `(view_count / 1000) * payment_rate`
4. Caps at `cap_per_creator`
5. Updates `earned_amount` in same transaction

### UI Flow

1. `view_history` insert triggers Supabase Realtime event
2. Frontend `useRealtimeViewTracking` hook receives event
3. Refetches analytics data
4. Dashboard/Profile shows updated views and earnings

## Configuration

### Batch Size

Control how many apps are scraped per minute:

```sql
-- Set via secret (default: 20)
BATCH_TRACK_VIEWS_LIMIT=20
```

### Scraping Intervals

Per-application intervals are dynamic:
- **Success**: 60-120 seconds (jittered)
- **Error**: Exponential backoff (2, 4, 8, 15 minutes max)

### Platform Support

Currently supports:
- Instagram (posts/reels)
- TikTok (videos)
- YouTube (videos/shorts)

## Monitoring

### Check Scraper Logs

Supabase Dashboard → Edge Functions → Logs → `batch-track-views`

Look for:
- "Starting batch view tracking..."
- "Successfully updated application X with Y views"
- Errors (will show platform/URL)

### Check Earnings

```sql
-- View applications with earnings
SELECT 
  a.id,
  a.creator_name,
  a.platform,
  a.view_count,
  a.earned_amount,
  o.payment_rate,
  o.cap_per_creator,
  (a.view_count::numeric / 1000.0) * o.payment_rate as calculated,
  a.last_scraped_at
FROM applications a
JOIN opportunities o ON a.opportunity_id = o.id
WHERE a.status = 'approved'
ORDER BY a.last_scraped_at DESC;
```

### Check Scraping Status

```sql
-- Apps due for scraping
SELECT 
  id,
  platform,
  view_count,
  last_scraped_at,
  next_scrape_after,
  scrape_error_count
FROM applications
WHERE status = 'approved'
  AND social_media_link IS NOT NULL
  AND (next_scrape_after IS NULL OR next_scrape_after <= now())
ORDER BY last_scraped_at ASC NULLS FIRST;
```

## Troubleshooting

### Scraping not running

1. Check cron job exists: `SELECT * FROM cron.job;`
2. Check recent runs: `SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 5;`
3. Verify Edge Function is deployed
4. Check secrets are set and functions redeployed

### Views not updating

1. Check Edge Function logs for errors
2. Verify `social_media_link` is valid and public
3. Platform may have changed HTML structure (update regex patterns)
4. Check `scrape_error_count` - may be in backoff

### Earnings not calculating

1. Verify migration `20251029191500-auto-calculate-earnings.sql` applied
2. Check trigger exists: `\df calculate_creator_earnings`
3. Manually test:
   ```sql
   UPDATE applications 
   SET view_count = view_count + 1 
   WHERE id = '<some-approved-app-id>';
   
   -- Check earned_amount updated
   SELECT view_count, earned_amount FROM applications WHERE id = '<id>';
   ```

### Rate limiting / scraping blocked

- Reduce `BATCH_TRACK_VIEWS_LIMIT`
- Increase jitter in `scheduleNext()` function
- Consider adding proxy support to `social-media-views`

## Future Enhancements

- **Proxy rotation**: Add proxy support for more resilient scraping
- **Headless browser**: Use Playwright for JS-rendered content
- **Platform API fallback**: If available (YouTube Data API with key)
- **Webhook notifications**: Alert creators when earnings update
- **Historical charts**: Track earnings growth over time

## Summary

The system is now fully automated:
- ✅ Continuous scraping every 1-2 minutes
- ✅ Real view counts from Instagram, TikTok, YouTube
- ✅ Automatic earnings calculation based on views
- ✅ Respects payment rates and caps
- ✅ Realtime UI updates
- ✅ Works 24/7 without user interaction
