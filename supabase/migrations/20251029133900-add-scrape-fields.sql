-- Add fields to support scraping throttling/backoff
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS last_scraped_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS next_scrape_after TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS scrape_error_count INTEGER NOT NULL DEFAULT 0;

-- Helpful indexes for scheduler selection
CREATE INDEX IF NOT EXISTS idx_applications_next_scrape_after ON public.applications(next_scrape_after);
CREATE INDEX IF NOT EXISTS idx_applications_last_scraped_at ON public.applications(last_scraped_at);
