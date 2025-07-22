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
    const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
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
    const fundingAmount = paymentData.amount / 100; // Convert from kobo to naira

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

    // Update opportunity budget
    const { error: budgetError } = await supabaseClient
      .from('opportunities')
      .update({
        current_budget: supabaseClient.rpc('increment_budget', { 
          opportunity_id: opportunityId, 
          amount: fundingAmount 
        }),
        total_funded: supabaseClient.rpc('increment_funded', { 
          opportunity_id: opportunityId, 
          amount: fundingAmount 
        }),
      })
      .eq('id', opportunityId);

    if (budgetError) {
      console.error('Error updating opportunity budget:', budgetError);
    }

    // Actually, let's use a simpler approach with raw increment
    const { data: currentOpportunity } = await supabaseClient
      .from('opportunities')
      .select('current_budget, total_funded')
      .eq('id', opportunityId)
      .single();

    if (currentOpportunity) {
      await supabaseClient
        .from('opportunities')
        .update({
          current_budget: (currentOpportunity.current_budget || 0) + fundingAmount,
          total_funded: (currentOpportunity.total_funded || 0) + fundingAmount,
        })
        .eq('id', opportunityId);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payment verified and campaign funded successfully',
        amount: fundingAmount,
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