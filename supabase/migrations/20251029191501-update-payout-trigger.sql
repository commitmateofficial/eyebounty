-- Update the process_creator_payout function to remove the fixed earned_amount update
-- The new calculate_creator_earnings trigger will handle earnings dynamically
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
    
    -- Calculate initial payout amount based on payment rate
    -- This is just for the payout record; earned_amount will be calculated by the other trigger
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
      
      -- Note: We removed the UPDATE applications SET earned_amount here
      -- because the calculate_creator_earnings trigger now handles it dynamically
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- The trigger already exists, no need to recreate it
