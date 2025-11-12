-- Setup script for automatic payout processing
-- Run this after deploying the migration

-- Set the Supabase URL (replace with your actual project URL)
-- Example: https://abcdefghijklmnop.supabase.co
ALTER DATABASE postgres SET app.settings.supabase_url = 'YOUR_SUPABASE_URL';

-- Set the Service Role Key (replace with your actual service role key)
-- Get this from: Supabase Dashboard > Project Settings > API > service_role key
ALTER DATABASE postgres SET app.settings.service_role_key = 'YOUR_SERVICE_ROLE_KEY';

-- Reload configuration
SELECT pg_reload_conf();

-- Verify settings are configured
SELECT 
  current_setting('app.settings.supabase_url', true) as supabase_url,
  CASE 
    WHEN current_setting('app.settings.service_role_key', true) IS NOT NULL 
    THEN 'Configured (hidden for security)' 
    ELSE 'NOT CONFIGURED' 
  END as service_role_key_status;

-- Test the trigger by checking if it exists
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'auto_process_payout_trigger';

-- Check if pg_net extension is enabled
SELECT * FROM pg_extension WHERE extname = 'pg_net';
