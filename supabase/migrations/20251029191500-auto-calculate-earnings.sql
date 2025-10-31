-- Function to automatically calculate and update earned_amount based on view_count
CREATE OR REPLACE FUNCTION public.calculate_creator_earnings()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  campaign_record RECORD;
  calculated_earnings numeric;
  capped_earnings numeric;
BEGIN
  -- Only calculate for approved applications
  IF NEW.status = 'approved' THEN
    -- Get campaign details
    SELECT payment_rate, cap_per_creator 
    INTO campaign_record 
    FROM public.opportunities 
    WHERE id = NEW.opportunity_id;
    
    -- Calculate earnings: (view_count / 1000) * payment_rate
    calculated_earnings := (NEW.view_count::numeric / 1000.0) * campaign_record.payment_rate;
    
    -- Apply cap per creator
    capped_earnings := LEAST(calculated_earnings, campaign_record.cap_per_creator);
    
    -- Ensure non-negative
    capped_earnings := GREATEST(0, capped_earnings);
    
    -- Update earned_amount if it changed
    IF NEW.earned_amount IS DISTINCT FROM capped_earnings THEN
      NEW.earned_amount := capped_earnings;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS calculate_creator_earnings_trigger ON public.applications;

-- Create trigger that runs BEFORE UPDATE to recalculate earnings when view_count changes
CREATE TRIGGER calculate_creator_earnings_trigger
BEFORE UPDATE OF view_count, status ON public.applications
FOR EACH ROW
WHEN (NEW.status = 'approved')
EXECUTE FUNCTION public.calculate_creator_earnings();

-- Also trigger on INSERT for newly approved applications
DROP TRIGGER IF EXISTS calculate_creator_earnings_on_insert_trigger ON public.applications;

CREATE TRIGGER calculate_creator_earnings_on_insert_trigger
BEFORE INSERT ON public.applications
FOR EACH ROW
WHEN (NEW.status = 'approved')
EXECUTE FUNCTION public.calculate_creator_earnings();

-- Backfill existing approved applications with correct earnings
UPDATE public.applications a
SET earned_amount = LEAST(
  GREATEST(0, (a.view_count::numeric / 1000.0) * o.payment_rate),
  o.cap_per_creator
)
FROM public.opportunities o
WHERE a.opportunity_id = o.id
  AND a.status = 'approved'
  AND a.earned_amount != LEAST(
    GREATEST(0, (a.view_count::numeric / 1000.0) * o.payment_rate),
    o.cap_per_creator
  );
