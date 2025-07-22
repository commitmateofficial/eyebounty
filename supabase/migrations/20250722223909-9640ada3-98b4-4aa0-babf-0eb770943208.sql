-- Fix function search path security warnings
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.process_creator_payout()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  campaign_record RECORD;
  payout_amount numeric;
BEGIN
  -- Only process if status changed to 'approved'
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    -- Get campaign details
    SELECT * INTO campaign_record 
    FROM public.opportunities 
    WHERE id = NEW.opportunity_id;
    
    -- Calculate payout amount based on payment rate
    payout_amount := campaign_record.payment_rate;
    
    -- Check if campaign has sufficient budget
    IF campaign_record.current_budget >= payout_amount THEN
      -- Create payout record
      INSERT INTO public.creator_payouts (
        application_id,
        opportunity_id,
        creator_id,
        amount,
        view_count,
        status
      ) VALUES (
        NEW.id,
        NEW.opportunity_id,
        NEW.creator_id,
        payout_amount,
        NEW.view_count,
        'pending'
      );
      
      -- Update campaign budget and stats
      UPDATE public.opportunities SET
        current_budget = current_budget - payout_amount,
        total_paid_out = total_paid_out + payout_amount,
        creators_worked_with = creators_worked_with + 1,
        total_views_generated = total_views_generated + COALESCE(NEW.view_count, 0),
        status = CASE 
          WHEN (current_budget - payout_amount) <= 0 THEN 'ended'
          ELSE status
        END
      WHERE id = NEW.opportunity_id;
      
      -- Update application with earned amount
      UPDATE public.applications SET
        earned_amount = payout_amount
      WHERE id = NEW.id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;