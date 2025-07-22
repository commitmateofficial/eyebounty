-- Add budget and payout tracking to opportunities table
ALTER TABLE public.opportunities 
ADD COLUMN current_budget numeric DEFAULT 0 CHECK (current_budget >= 0),
ADD COLUMN total_funded numeric DEFAULT 0 CHECK (total_funded >= 0),
ADD COLUMN total_paid_out numeric DEFAULT 0 CHECK (total_paid_out >= 0),
ADD COLUMN creators_worked_with integer DEFAULT 0 CHECK (creators_worked_with >= 0),
ADD COLUMN total_views_generated integer DEFAULT 0 CHECK (total_views_generated >= 0);

-- Create campaign_fundings table to track brand payments
CREATE TABLE public.campaign_fundings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  paystack_reference text UNIQUE NOT NULL,
  paystack_transaction_id text,
  status text NOT NULL CHECK (status IN ('pending', 'success', 'failed')) DEFAULT 'pending',
  funded_at timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create creator_payouts table to track payments to creators
CREATE TABLE public.creator_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  view_count integer NOT NULL DEFAULT 0,
  paystack_reference text UNIQUE,
  paystack_recipient_code text,
  status text NOT NULL CHECK (status IN ('pending', 'processing', 'success', 'failed')) DEFAULT 'pending',
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE public.campaign_fundings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_payouts ENABLE ROW LEVEL SECURITY;

-- Policies for campaign_fundings
CREATE POLICY "Brands can create fundings for their campaigns"
ON public.campaign_fundings FOR INSERT
TO authenticated
WITH CHECK (
  brand_id = auth.uid() AND 
  opportunity_id IN (SELECT id FROM public.opportunities WHERE brand_id = auth.uid())
);

CREATE POLICY "Brands can view their campaign fundings"
ON public.campaign_fundings FOR SELECT
TO authenticated
USING (brand_id = auth.uid());

CREATE POLICY "Brands can update their campaign fundings"
ON public.campaign_fundings FOR UPDATE
TO authenticated
USING (brand_id = auth.uid());

-- Policies for creator_payouts
CREATE POLICY "Creators can view their payouts"
ON public.creator_payouts FOR SELECT
TO authenticated
USING (creator_id = auth.uid());

CREATE POLICY "Brands can view payouts for their campaigns"
ON public.creator_payouts FOR SELECT
TO authenticated
USING (
  opportunity_id IN (SELECT id FROM public.opportunities WHERE brand_id = auth.uid())
);

-- Add triggers for updated_at
CREATE TRIGGER update_campaign_fundings_updated_at
BEFORE UPDATE ON public.campaign_fundings
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_creator_payouts_updated_at
BEFORE UPDATE ON public.creator_payouts
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Function to automatically process creator payouts when application is approved
CREATE OR REPLACE FUNCTION public.process_creator_payout()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

-- Create trigger for automatic payout processing
CREATE TRIGGER process_creator_payout_trigger
AFTER UPDATE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.process_creator_payout();