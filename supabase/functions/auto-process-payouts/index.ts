import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Auto-process pending payouts
 * This function can be called:
 * 1. Via database webhook when payout is created
 * 2. Via cron job (scheduled)
 * 3. Manually by admin
 */
serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { payoutId } = await req.json().catch(() => ({}));

    let payoutsToProcess = [];

    if (payoutId) {
      // Process specific payout
      const { data, error } = await supabaseClient
        .from('creator_payouts')
        .select('id')
        .eq('id', payoutId)
        .eq('status', 'pending')
        .single();

      if (error || !data) {
        return new Response(
          JSON.stringify({ error: 'Payout not found or already processed' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      payoutsToProcess = [data];
    } else {
      // Process all pending payouts (batch mode)
      const { data, error } = await supabaseClient
        .from('creator_payouts')
        .select('id')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(20); // Process up to 20 at a time

      if (error) {
        console.error('Error fetching pending payouts:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to fetch pending payouts' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      payoutsToProcess = data || [];
    }

    if (payoutsToProcess.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No pending payouts to process',
          processed: 0 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Process each payout
    const results = [];
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    for (const payout of payoutsToProcess) {
      try {
        // Call process-creator-payout function
        const response = await fetch(`${supabaseUrl}/functions/v1/process-creator-payout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ payoutId: payout.id }),
        });

        const result = await response.json();

        if (response.ok) {
          results.push({
            payoutId: payout.id,
            status: 'success',
            message: result.message || 'Payout processed successfully',
          });
        } else {
          results.push({
            payoutId: payout.id,
            status: 'failed',
            error: result.error || 'Unknown error',
          });
        }
      } catch (error) {
        console.error(`Error processing payout ${payout.id}:`, error);
        results.push({
          payoutId: payout.id,
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }

      // Add small delay between payouts to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    const successCount = results.filter(r => r.status === 'success').length;
    const failedCount = results.filter(r => r.status === 'failed').length;

    return new Response(
      JSON.stringify({
        success: true,
        processed: results.length,
        successful: successCount,
        failed: failedCount,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in auto-process-payouts function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
