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
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const { reference } = await req.json();

    if (!reference) {
      return new Response(
        JSON.stringify({ error: 'Payment reference is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify payment with Paystack
    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    
    if (!paystackSecretKey) {
      console.error('PAYSTACK_SECRET_KEY is not set');
      return new Response(
        JSON.stringify({ error: 'Payment service configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
    });

    const verifyData = await verifyResponse.json();

    if (!verifyData.status || verifyData.data.status !== 'success') {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Payment verification failed',
          details: verifyData.message 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const paymentData = verifyData.data;
    const opportunityId = paymentData.metadata.opportunity_id;
    const usdToKesRate = Number(Deno.env.get('USD_TO_KES') ?? '130');
    const currency: string = (paymentData.currency || '').toUpperCase();
    const amountBase = Number(paymentData.amount) / 100; // In currency's smallest unit

    // Prefer USD amount from metadata if provided during initialization
    const metadataUsd = Number(paymentData.metadata?.funding_amount_usd);
    const metadataKes = Number(paymentData.metadata?.funding_amount_kes);

    let fundingAmountUsd = Number.isFinite(metadataUsd) && metadataUsd > 0
      ? metadataUsd
      : (currency === 'KES' && Number.isFinite(amountBase))
        ? Number((amountBase / usdToKesRate).toFixed(2))
        : Number.isFinite(amountBase)
          ? amountBase
          : 0;

    // Update funding record to success
    const { error: updateError } = await supabaseClient
      .from('campaign_fundings')
      .update({
        status: 'success',
        paystack_transaction_id: paymentData.id,
        funded_at: new Date().toISOString(),
      })
      .eq('paystack_reference', reference);

    if (updateError) {
      console.error('Error updating funding record:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to update funding record' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update opportunity budget - funding sets the available budget, doesn't add to it
    const { data: currentOpportunity } = await supabaseClient
      .from('opportunities')
      .select('current_budget, total_funded')
      .eq('id', opportunityId)
      .single();

    if (currentOpportunity) {
      await supabaseClient
        .from('opportunities')
        .update({
          current_budget: (currentOpportunity.current_budget || 0) + fundingAmountUsd,
          total_funded: (currentOpportunity.total_funded || 0) + fundingAmountUsd,
        })
        .eq('id', opportunityId);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payment verified and campaign funded successfully',
        amount: fundingAmountUsd,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in verify-payment function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});