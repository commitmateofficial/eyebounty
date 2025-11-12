import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MINIMUM_PAYOUT = 1; // $1 minimum payout

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get authenticated user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { applicationId, payoutMethod } = await req.json();

    if (!applicationId || !payoutMethod) {
      return new Response(
        JSON.stringify({ error: 'Application ID and payout method are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!['bank', 'mpesa'].includes(payoutMethod)) {
      return new Response(
        JSON.stringify({ error: 'Invalid payout method. Must be "bank" or "mpesa"' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Use service role for validation and payout creation
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get application with earnings
    const { data: application, error: appError } = await supabaseAdmin
      .from('applications')
      .select('*, opportunities(title, brand)')
      .eq('id', applicationId)
      .eq('creator_id', user.id)
      .eq('status', 'approved')
      .single();

    if (appError || !application) {
      return new Response(
        JSON.stringify({ error: 'Application not found or not approved' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check unpaid amount
    const unpaidAmount = application.unpaid_amount || 0;
    
    if (unpaidAmount < MINIMUM_PAYOUT) {
      return new Response(
        JSON.stringify({ 
          error: `Minimum payout is $${MINIMUM_PAYOUT}. You have $${unpaidAmount.toFixed(2)} available.` 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate payout details
    const { data: validationResult, error: validationError } = await supabaseAdmin
      .rpc('validate_payout_details', { 
        creator_id_param: user.id, 
        method: payoutMethod 
      });

    if (validationError || !validationResult) {
      const methodName = payoutMethod === 'bank' ? 'bank account' : 'M-Pesa';
      return new Response(
        JSON.stringify({ 
          error: `Please complete your ${methodName} details in your profile before requesting a payout.` 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if payout already exists for this application
    const { data: existingPayout } = await supabaseAdmin
      .from('creator_payouts')
      .select('id, status')
      .eq('application_id', applicationId)
      .in('status', ['pending', 'processing'])
      .single();

    if (existingPayout) {
      return new Response(
        JSON.stringify({ 
          error: 'A payout request is already pending for this application' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create payout record
    const { data: payout, error: payoutError } = await supabaseAdmin
      .from('creator_payouts')
      .insert({
        application_id: applicationId,
        opportunity_id: application.opportunity_id,
        creator_id: user.id,
        amount: unpaidAmount,
        view_count: application.view_count || 0,
        payout_method: payoutMethod,
        status: 'pending'
      })
      .select()
      .single();

    if (payoutError) {
      console.error('Error creating payout:', payoutError);
      return new Response(
        JSON.stringify({ error: 'Failed to create payout request' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update application unpaid amount to 0 (will be recalculated if earnings increase)
    await supabaseAdmin
      .from('applications')
      .update({ unpaid_amount: 0 })
      .eq('id', applicationId);

    // Automatically trigger payout processing
    try {
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      
      // Call auto-process-payouts function asynchronously (don't wait for response)
      fetch(`${supabaseUrl}/functions/v1/auto-process-payouts`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ payoutId: payout.id }),
      }).catch(err => {
        console.error('Error triggering auto-process:', err);
        // Don't fail the request if auto-process fails
      });
    } catch (error) {
      console.error('Error triggering payout processing:', error);
      // Continue - payout is created, processing will happen eventually
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payout request created and processing initiated. You will receive payment within a few minutes.',
        payout: {
          id: payout.id,
          amount: payout.amount,
          method: payout.payout_method,
          status: payout.status
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in request-payout function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
