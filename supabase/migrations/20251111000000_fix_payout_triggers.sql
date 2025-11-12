-- Drop the old conflicting trigger and function
DROP TRIGGER IF EXISTS process_creator_payout_trigger ON public.applications;
DROP FUNCTION IF EXISTS public.process_creator_payout();

-- Keep only the performance-based earnings calculation
-- The calculate_creator_earnings_trigger should already exist from migration 20251029191500
-- This migration just ensures the old one is removed

-- Add unpaid_amount column to applications to track what hasn't been paid out yet
ALTER TABLE public.applications 
ADD COLUMN IF NOT EXISTS unpaid_amount numeric DEFAULT 0 CHECK (unpaid_amount >= 0);

-- Update existing records to set unpaid_amount = earned_amount for approved applications
UPDATE public.applications 
SET unpaid_amount = COALESCE(earned_amount, 0)
WHERE status = 'approved' AND unpaid_amount = 0;

-- Create function to update unpaid amount when earnings change
CREATE OR REPLACE FUNCTION public.update_unpaid_amount()
RETURNS TRIGGER AS $$
BEGIN
  -- When earned_amount changes, update unpaid_amount
  IF NEW.earned_amount != OLD.earned_amount THEN
    NEW.unpaid_amount = NEW.earned_amount - COALESCE(
      (SELECT COALESCE(SUM(amount), 0) 
       FROM public.creator_payouts 
       WHERE application_id = NEW.id 
       AND status IN ('processing', 'success')),
      0
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update unpaid amount
DROP TRIGGER IF EXISTS update_unpaid_amount_trigger ON public.applications;
CREATE TRIGGER update_unpaid_amount_trigger
BEFORE UPDATE ON public.applications
FOR EACH ROW
WHEN (NEW.earned_amount IS DISTINCT FROM OLD.earned_amount)
EXECUTE FUNCTION public.update_unpaid_amount();

-- Update campaign stats only (no payout creation)
CREATE OR REPLACE FUNCTION public.update_campaign_stats_on_approval()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    UPDATE public.opportunities SET
      creators_worked_with = creators_worked_with + 1,
      total_views_generated = total_views_generated + COALESCE(NEW.view_count, 0)
    WHERE id = NEW.opportunity_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for campaign stats update
DROP TRIGGER IF EXISTS update_campaign_stats_trigger ON public.applications;
CREATE TRIGGER update_campaign_stats_trigger
AFTER UPDATE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.update_campaign_stats_on_approval();
