-- Enable pg_net extension for making HTTP requests from database
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Function to automatically process payouts via Edge Function
CREATE OR REPLACE FUNCTION auto_process_payout()
RETURNS TRIGGER AS $$
DECLARE
  supabase_url text;
  service_role_key text;
  function_url text;
BEGIN
  -- Get Supabase URL and service role key from environment
  -- These should be set as database secrets
  supabase_url := current_setting('app.settings.supabase_url', true);
  service_role_key := current_setting('app.settings.service_role_key', true);
  
  -- If settings are not configured, log error and return
  IF supabase_url IS NULL OR service_role_key IS NULL THEN
    RAISE WARNING 'Supabase URL or Service Role Key not configured. Payout will remain pending.';
    RETURN NEW;
  END IF;
  
  -- Construct the Edge Function URL
  function_url := supabase_url || '/functions/v1/process-creator-payout';
  
  -- Make async HTTP POST request to process-creator-payout Edge Function
  PERFORM net.http_post(
    url := function_url,
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || service_role_key,
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object('payoutId', NEW.id::text)
  );
  
  RAISE NOTICE 'Payout processing initiated for payout ID: %', NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-process payouts when created
DROP TRIGGER IF EXISTS auto_process_payout_trigger ON creator_payouts;
CREATE TRIGGER auto_process_payout_trigger
AFTER INSERT ON creator_payouts
FOR EACH ROW
WHEN (NEW.status = 'pending')
EXECUTE FUNCTION auto_process_payout();

-- Add comment for documentation
COMMENT ON FUNCTION auto_process_payout() IS 'Automatically processes pending payouts by calling the process-creator-payout Edge Function';
COMMENT ON TRIGGER auto_process_payout_trigger ON creator_payouts IS 'Triggers automatic payout processing when a new payout is created with pending status';
