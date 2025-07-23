import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createHash } from "https://deno.land/std@0.168.0/node/crypto.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-paystack-signature',
};

interface PaystackWebhookEvent {
  event: string;
  data: {
    id: number;
    domain: string;
    status: string;
    reference: string;
    amount: number;
    message: string;
    gateway_response: string;
    paid_at: string;
    created_at: string;
    channel: string;
    currency: string;
    ip_address: string;
    metadata: {
      opportunity_id: string;
      brand_id: string;
    };
    fees_breakdown?: any;
    customer: {
      id: number;
      first_name: string;
      last_name: string;
      email: string;
      customer_code: string;
      phone: string;
      metadata: any;
    };
  };
}

interface TransferEvent {
  event: string;
  data: {
    amount: number;
    currency: string;
    domain: string;
    failures: any;
    id: number;
    integration: number;
    reason: string;
    reference: string;
    source: string;
    source_details: any;
    status: string;
    titan_code: any;
    transfer_code: string;
    transferred_at: any;
    recipient: {
      active: boolean;
      currency: string;
      description: string;
      domain: string;
      email: any;
      id: number;
      integration: number;
      metadata: any;
      name: string;
      recipient_code: string;
      type: string;
      details: {
        authorization_code: any;
        account_number: string;
        account_name: string;
        bank_code: string;
        bank_name: string;
      };
    };
    session: {
      provider: any;
      id: any;
    };
    created_at: string;
    updated_at: string;
  };
}

// Verify webhook signature
function verifySignature(payload: string, signature: string, secret: string): boolean {
  const hash = createHash('sha512');
  hash.update(payload + secret);
  const expectedSignature = hash.digest('hex');
  return expectedSignature === signature;
}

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

    const paystackSecret = Deno.env.get('PAYSTACK_SECRET_KEY');
    if (!paystackSecret) {
      console.error('PAYSTACK_SECRET_KEY is not configured');
      return new Response('Configuration error', { status: 500, headers: corsHeaders });
    }

    // Get the raw body for signature verification
    const body = await req.text();
    const signature = req.headers.get('x-paystack-signature');

    if (!signature) {
      console.error('Missing Paystack signature header');
      return new Response('Unauthorized', { status: 401, headers: corsHeaders });
    }

    // Verify webhook signature
    if (!verifySignature(body, signature, paystackSecret)) {
      console.error('Invalid webhook signature');
      return new Response('Unauthorized', { status: 401, headers: corsHeaders });
    }

    const event: PaystackWebhookEvent | TransferEvent = JSON.parse(body);
    console.log('Received webhook event:', event.event);

    // Handle idempotency - check if we've already processed this event
    const eventId = `${event.event}_${event.data.id}`;
    const { data: existingEvent } = await supabaseClient
      .from('webhook_events')
      .select('id')
      .eq('event_id', eventId)
      .single();

    if (existingEvent) {
      console.log('Event already processed:', eventId);
      return new Response('OK', { status: 200, headers: corsHeaders });
    }

    // Log the webhook event for idempotency
    await supabaseClient
      .from('webhook_events')
      .insert({
        event_id: eventId,
        event_type: event.event,
        processed_at: new Date().toISOString(),
        data: event.data
      });

    // Handle different event types
    switch (event.event) {
      case 'charge.success':
        await handleChargeSuccess(supabaseClient, event as PaystackWebhookEvent);
        break;
      
      case 'charge.failed':
        await handleChargeFailed(supabaseClient, event as PaystackWebhookEvent);
        break;
      
      case 'transfer.success':
        await handleTransferSuccess(supabaseClient, event as TransferEvent);
        break;
      
      case 'transfer.failed':
        await handleTransferFailed(supabaseClient, event as TransferEvent);
        break;
      
      default:
        console.log('Unhandled event type:', event.event);
    }

    return new Response('OK', { status: 200, headers: corsHeaders });

  } catch (error) {
    console.error('Webhook processing error:', error);
    return new Response('Internal server error', { status: 500, headers: corsHeaders });
  }
});

async function handleChargeSuccess(supabaseClient: any, event: PaystackWebhookEvent) {
  const { data, reference, amount, metadata } = event.data;
  
  if (!metadata?.opportunity_id) {
    console.error('Missing opportunity_id in metadata');
    return;
  }

  const fundingAmount = amount / 100; // Convert from kobo to main currency

  // Update funding record to success
  const { error: updateError } = await supabaseClient
    .from('campaign_fundings')
    .update({
      status: 'success',
      paystack_transaction_id: event.data.id.toString(),
      funded_at: new Date().toISOString(),
    })
    .eq('paystack_reference', reference);

  if (updateError) {
    console.error('Error updating funding record:', updateError);
    return;
  }

  // Update opportunity budget
  const { data: currentOpportunity } = await supabaseClient
    .from('opportunities')
    .select('current_budget, total_funded')
    .eq('id', metadata.opportunity_id)
    .single();

  if (currentOpportunity) {
    await supabaseClient
      .from('opportunities')
      .update({
        current_budget: (currentOpportunity.total_funded || 0) + fundingAmount,
        total_funded: (currentOpportunity.total_funded || 0) + fundingAmount,
      })
      .eq('id', metadata.opportunity_id);
  }

  console.log(`Payment successful: ${reference}, Amount: ${fundingAmount}`);
}

async function handleChargeFailed(supabaseClient: any, event: PaystackWebhookEvent) {
  const { reference } = event.data;

  // Update funding record to failed
  await supabaseClient
    .from('campaign_fundings')
    .update({
      status: 'failed',
      updated_at: new Date().toISOString(),
    })
    .eq('paystack_reference', reference);

  console.log(`Payment failed: ${reference}`);
}

async function handleTransferSuccess(supabaseClient: any, event: TransferEvent) {
  const { reference } = event.data;

  // Update payout record to success
  await supabaseClient
    .from('creator_payouts')
    .update({
      status: 'success',
      paid_at: new Date().toISOString(),
    })
    .eq('paystack_reference', reference);

  console.log(`Transfer successful: ${reference}`);
}

async function handleTransferFailed(supabaseClient: any, event: TransferEvent) {
  const { reference } = event.data;

  // Update payout record to failed
  await supabaseClient
    .from('creator_payouts')
    .update({
      status: 'failed',
      updated_at: new Date().toISOString(),
    })
    .eq('paystack_reference', reference);

  console.log(`Transfer failed: ${reference}`);
}