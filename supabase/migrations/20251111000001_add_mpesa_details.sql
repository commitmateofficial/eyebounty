-- Add M-Pesa details to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS mpesa_phone_number text,
ADD COLUMN IF NOT EXISTS mpesa_name text,
ADD COLUMN IF NOT EXISTS preferred_payout_method text CHECK (preferred_payout_method IN ('bank', 'mpesa')) DEFAULT 'mpesa';

-- Add comment for clarity
COMMENT ON COLUMN public.profiles.mpesa_phone_number IS 'Phone number for M-Pesa payouts (format: 254XXXXXXXXX)';
COMMENT ON COLUMN public.profiles.preferred_payout_method IS 'Preferred method for receiving payouts: bank or mpesa';

-- Add payout_method to creator_payouts table
ALTER TABLE public.creator_payouts
ADD COLUMN IF NOT EXISTS payout_method text CHECK (payout_method IN ('bank', 'mpesa'));

-- Create function to validate payout details before processing
CREATE OR REPLACE FUNCTION public.validate_payout_details(creator_id_param uuid, method text)
RETURNS boolean AS $$
DECLARE
  profile_record RECORD;
BEGIN
  SELECT * INTO profile_record FROM public.profiles WHERE id = creator_id_param;
  
  IF profile_record IS NULL THEN
    RETURN false;
  END IF;
  
  IF method = 'bank' THEN
    RETURN profile_record.bank_code IS NOT NULL 
      AND profile_record.account_number IS NOT NULL 
      AND profile_record.account_name IS NOT NULL
      AND LENGTH(profile_record.bank_code) > 0
      AND LENGTH(profile_record.account_number) > 0
      AND LENGTH(profile_record.account_name) > 0;
  ELSIF method = 'mpesa' THEN
    RETURN profile_record.mpesa_phone_number IS NOT NULL
      AND profile_record.mpesa_name IS NOT NULL
      AND LENGTH(profile_record.mpesa_phone_number) > 0
      AND LENGTH(profile_record.mpesa_name) > 0
      AND profile_record.mpesa_phone_number ~ '^254[0-9]{9}$'; -- Validate Kenya phone format
  ELSE
    RETURN false;
  END IF;
END;
$$ LANGUAGE plpgsql;
