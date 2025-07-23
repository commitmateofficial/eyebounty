-- Create webhook_events table for idempotency tracking
CREATE TABLE public.webhook_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  processed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  data JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX idx_webhook_events_event_id ON public.webhook_events (event_id);

-- Enable RLS (only system should access this table)
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- No public policies needed - this is an internal table