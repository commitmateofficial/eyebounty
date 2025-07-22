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

    const { payoutId, recipientCode, creatorEmail } = await req.json();

    if (!payoutId) {
      return new Response(
        JSON.stringify({ error: 'Payout ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get payout details
    const { data: payout, error: payoutError } = await supabaseClient
      .from('creator_payouts')
      .select('*')
      .eq('id', payoutId)
      .single();

    if (payoutError || !payout) {
      return new Response(
        JSON.stringify({ error: 'Payout not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (payout.status !== 'pending') {
      return new Response(
        JSON.stringify({ error: 'Payout already processed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');
    let finalRecipientCode = recipientCode;

    // Create recipient if not provided
    if (!finalRecipientCode && creatorEmail) {
      const createRecipientResponse = await fetch('https://api.paystack.co/transferrecipient', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${paystackSecretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'nuban',
          name: `Creator ${payout.creator_id}`,
          email: creatorEmail,
          account_number: '0123456789', // This would come from creator profile
          bank_code: '044', // This would also come from creator profile
          currency: 'NGN',
        }),
      });

      const recipientData = await createRecipientResponse.json();
      if (recipientData.status) {
        finalRecipientCode = recipientData.data.recipient_code;
      } else {
        console.error('Failed to create recipient:', recipientData);
        return new Response(
          JSON.stringify({ error: 'Failed to create recipient', details: recipientData.message }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Initiate transfer
    const transferReference = `payout_${payoutId}_${Date.now()}`;
    const transferResponse = await fetch('https://api.paystack.co/transfer', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        source: 'balance',
        amount: Math.round(payout.amount * 100), // Convert to kobo
        recipient: finalRecipientCode,
        reference: transferReference,
        reason: `Creator payout for application ${payout.application_id}`,
      }),
    });

    const transferData = await transferResponse.json();

    if (!transferData.status) {
      console.error('Transfer failed:', transferData);
      
      // Update payout status to failed
      await supabaseClient
        .from('creator_payouts')
        .update({
          status: 'failed',
          updated_at: new Date().toISOString(),
        })
        .eq('id', payoutId);

      return new Response(
        JSON.stringify({ error: 'Transfer failed', details: transferData.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update payout record
    const { error: updateError } = await supabaseClient
      .from('creator_payouts')
      .update({
        status: 'processing',
        paystack_reference: transferReference,
        paystack_recipient_code: finalRecipientCode,
        updated_at: new Date().toISOString(),
      })
      .eq('id', payoutId);

    if (updateError) {
      console.error('Error updating payout record:', updateError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payout initiated successfully',
        transfer_code: transferData.data.transfer_code,
        reference: transferReference,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in process-creator-payout function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});