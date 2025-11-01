import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    const { opportunityId, amount, email } = await req.json();

    if (!opportunityId || !amount || !email) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: opportunityId, amount, email' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the authenticated user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the opportunity belongs to the user
    const { data: opportunity, error: opportunityError } = await supabaseClient
      .from('opportunities')
      .select('*')
      .eq('id', opportunityId)
      .eq('brand_id', user.id)
      .single();

    if (opportunityError || !opportunity) {
      return new Response(
        JSON.stringify({ error: 'Opportunity not found or unauthorized' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize payment with Paystack
    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    
    if (!paystackSecretKey) {
      console.error('PAYSTACK_SECRET_KEY is not set');
      return new Response(
        JSON.stringify({ error: 'Payment service configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const reference = `campaign_${opportunityId}_${Date.now()}`;
    const usdToKesRate = Number(Deno.env.get('USD_TO_KES') ?? '130');
    const amountKes = Math.round(Number(amount) * usdToKesRate);

    const paystackResponse = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: Math.round(amountKes * 100), // Convert KES to smallest unit
        reference,
        callback_url: `${req.headers.get('origin')}/dashboard?payment=success`,
        currency: 'KES', // Kenyan Shilling
        metadata: {
          opportunity_id: opportunityId,
          brand_id: user.id,
          funding_amount_usd: amount,
          funding_amount_kes: amountKes,
        },
      }),
    });

    const paystackData = await paystackResponse.json();

    if (!paystackData.status) {
      console.error('Paystack initialization failed:', paystackData);
      return new Response(
        JSON.stringify({ error: 'Payment initialization failed', details: paystackData.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Store funding record in pending status
    const { error: fundingError } = await supabaseClient
      .from('campaign_fundings')
      .insert({
        opportunity_id: opportunityId,
        brand_id: user.id,
        amount,
        paystack_reference: reference,
        status: 'pending',
      });

    if (fundingError) {
      console.error('Error creating funding record:', fundingError);
      return new Response(
        JSON.stringify({ error: 'Failed to create funding record' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        payment_url: paystackData.data.authorization_url,
        reference,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in fund-campaign function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});