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

    const { payoutId } = await req.json();

    if (!payoutId) {
      return new Response(
        JSON.stringify({ error: 'Payout ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get payout details with creator profile
    const { data: payout, error: payoutError } = await supabaseClient
      .from('creator_payouts')
      .select(`
        *,
        profiles!creator_payouts_creator_id_fkey (
          full_name,
          email,
          bank_name,
          bank_code,
          account_number,
          account_name,
          mpesa_phone_number,
          mpesa_name
        )
      `)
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

    const creatorProfile = payout.profiles;
    const payoutMethod = payout.payout_method || 'bank';

    // Validate payout details based on method
    if (payoutMethod === 'bank') {
      if (!creatorProfile || !creatorProfile.bank_code || !creatorProfile.account_number || !creatorProfile.account_name) {
        return new Response(
          JSON.stringify({ 
            error: 'Creator bank details not complete. Please update your profile with valid bank information.' 
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else if (payoutMethod === 'mpesa') {
      if (!creatorProfile || !creatorProfile.mpesa_phone_number || !creatorProfile.mpesa_name) {
        return new Response(
          JSON.stringify({ 
            error: 'Creator M-Pesa details not complete. Please update your profile with valid M-Pesa information.' 
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');

    // Convert payout amount (assumed USD) to KES using env or default 130
    const usdToKesRate = Number(Deno.env.get('USD_TO_KES') ?? '130');
    const amountKes = Math.max(0, Math.round(Number(payout.amount) * usdToKesRate));

    // Create recipient with creator's details based on payout method
    const recipientPayload = payoutMethod === 'mpesa' 
      ? {
          type: 'mobile_money',
          name: creatorProfile.mpesa_name,
          email: creatorProfile.email,
          account_number: creatorProfile.mpesa_phone_number,
          bank_code: 'mpesa', // Paystack's code for M-Pesa
          currency: 'KES',
        }
      : {
          type: 'nuban',
          name: creatorProfile.account_name,
          email: creatorProfile.email,
          account_number: creatorProfile.account_number,
          bank_code: creatorProfile.bank_code,
          currency: 'KES',
        };

    const createRecipientResponse = await fetch('https://api.paystack.co/transferrecipient', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(recipientPayload),
    });

    const recipientData = await createRecipientResponse.json();
    if (!recipientData.status) {
      console.error('Failed to create recipient:', recipientData);
      return new Response(
        JSON.stringify({ error: 'Failed to create recipient', details: recipientData.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const recipientCode = recipientData.data.recipient_code;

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
        amount: Math.round(amountKes * 100), // Convert KES to cents
        recipient: recipientCode,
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
        paystack_recipient_code: recipientCode,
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