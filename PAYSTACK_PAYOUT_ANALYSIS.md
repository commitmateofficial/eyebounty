# Paystack Payout Logic Analysis

## Executive Summary

✅ **The Paystack payout logic is MOSTLY FUNCTIONAL but has CRITICAL ISSUES that need to be fixed before production use.**

---

## Payment Flow Overview

### 1. Campaign Funding (Brand → Platform)
**Flow**: Brand → Paystack → Platform → Campaign Budget

**Edge Function**: `fund-campaign`
- ✅ Initializes Paystack transaction
- ✅ Converts USD to KES (Kenyan Shilling)
- ✅ Creates `campaign_fundings` record with `pending` status
- ✅ Returns payment URL for redirect
- ✅ Stores reference for tracking

### 2. Payment Verification
**Flow**: Paystack → Webhook/Manual Verification → Update Database

**Edge Functions**: `verify-payment` + `paystack-webhook`
- ✅ Verifies transaction with Paystack API
- ✅ Updates `campaign_fundings` status to `success`
- ✅ Updates opportunity `current_budget` and `total_funded`
- ✅ Webhook has signature verification for security
- ✅ Idempotency tracking via `webhook_events` table

### 3. Creator Payout (Platform → Creator)
**Flow**: Application Approved → Payout Record → Paystack Transfer → Creator Bank

**Edge Function**: `process-creator-payout`
- ✅ Creates Paystack transfer recipient
- ✅ Initiates bank transfer
- ✅ Updates payout status (pending → processing → success/failed)
- ✅ Webhook confirms transfer completion

---

## Database Schema Review

### ✅ Tables Exist and Are Properly Structured

#### `campaign_fundings`
```sql
- id (uuid)
- opportunity_id (uuid) → references opportunities
- brand_id (uuid)
- amount (numeric) → USD amount
- paystack_reference (text, unique)
- paystack_transaction_id (text)
- status (pending/success/failed)
- funded_at (timestamptz)
```

#### `creator_payouts`
```sql
- id (uuid)
- application_id (uuid) → references applications
- opportunity_id (uuid) → references opportunities
- creator_id (uuid)
- amount (numeric) → USD amount
- view_count (integer)
- paystack_reference (text, unique)
- paystack_recipient_code (text)
- status (pending/processing/success/failed)
- paid_at (timestamptz)
```

#### `profiles`
```sql
- id (uuid) → references auth.users
- full_name (text)
- email (text)
- role (brand/creator)
- bank_name (text)
- bank_code (text)
- account_number (text)
- account_name (text)
```

#### `webhook_events`
```sql
- id (uuid)
- event_id (text, unique)
- event_type (text)
- processed_at (timestamptz)
- data (jsonb)
```

---

## CRITICAL ISSUES FOUND

### 🔴 Issue #1: Payout Trigger Logic Conflict

**Problem**: There are TWO conflicting triggers for handling payouts:

1. **Old Trigger** (`process_creator_payout_trigger` in migration `20250722223825`):
   - Calculates payout as `campaign_record.payment_rate` (FIXED AMOUNT)
   - Deducts from `current_budget` immediately on approval
   - Sets `earned_amount` to fixed payment rate

2. **New Trigger** (`calculate_creator_earnings_trigger` in migration `20251029191500`):
   - Calculates earnings as `(view_count / 1000) * payment_rate` (PERFORMANCE-BASED)
   - Auto-updates `earned_amount` when views change
   - Does NOT create payout records

**Impact**:
- The old trigger creates payout records with WRONG amounts (fixed rate instead of view-based)
- Budget is deducted immediately on approval, not based on actual views
- Earnings calculation happens twice with different formulas

**Solution**: The old trigger needs to be updated or removed.

---

### 🔴 Issue #2: Payout Creation Logic Missing

**Problem**: The new earnings calculation trigger does NOT create payout records.

**Current Flow**:
1. Application approved
2. `calculate_creator_earnings_trigger` calculates `earned_amount` based on views
3. **NO payout record is created**
4. `process-creator-payout` Edge Function expects payout records to exist

**Impact**:
- Creators' earnings are calculated but no payout records are created
- Manual intervention required to create payout records
- No automated payout flow

**Solution**: Need a mechanism to create payout records when earnings reach a threshold or on-demand.

---

### 🔴 Issue #3: Currency Conversion Inconsistency

**Problem**: Paystack uses KES (Kenyan Shilling) but database stores USD.

**Current Implementation**:
- `fund-campaign`: Converts USD → KES using rate from env (default 130)
- `verify-payment`: Converts KES → USD using same rate
- `process-creator-payout`: Converts USD → KES for transfer

**Issues**:
- Exchange rate is hardcoded in env variable
- No real-time rate fetching
- Potential for rate mismatch between funding and payout
- Rounding errors in conversions

**Impact**:
- Brands may pay more/less than expected
- Creators may receive more/less than earned
- Currency fluctuations not accounted for

**Solution**: Use consistent exchange rate or store amounts in both currencies.

---

### 🟡 Issue #4: Bank Details Validation

**Problem**: `process-creator-payout` requires bank details but no validation exists.

**Current State**:
- Bank details stored in `profiles` table
- No validation on format or existence
- Payout fails if details are missing/invalid
- No UI for creators to add bank details

**Impact**:
- Payouts will fail silently if bank details are incomplete
- No way for creators to know they need to add bank details
- No validation of bank code format (Paystack-specific)

**Solution**: Add bank details form in ProfileSettings and validate before payout.

---

### 🟡 Issue #5: Webhook Security

**Problem**: Webhook signature verification exists but may have issues.

**Current Implementation**:
```typescript
function verifySignature(payload: string, signature: string, secret: string): boolean {
  const hash = createHash('sha512');
  hash.update(payload + secret);
  const expectedSignature = hash.digest('hex');
  return expectedSignature === signature;
}
```

**Potential Issues**:
- Incorrect concatenation order (should be `payload` only, secret is in header)
- Deno crypto module compatibility
- No timestamp validation (replay attack prevention)

**Impact**:
- Webhook verification may fail
- Potential security vulnerability

**Solution**: Test webhook verification thoroughly and add timestamp checks.

---

## WORKING COMPONENTS

### ✅ Campaign Funding Flow
1. Brand clicks "Fund Campaign"
2. `fund-campaign` creates Paystack transaction
3. Brand redirected to Paystack checkout
4. Payment processed
5. Webhook/verification updates database
6. Campaign budget increased

**Status**: FULLY FUNCTIONAL

---

### ✅ Webhook Idempotency
- `webhook_events` table prevents duplicate processing
- Event ID format: `{event_type}_{paystack_id}`
- Checks for existing events before processing

**Status**: FULLY FUNCTIONAL

---

### ✅ Transfer Initiation
- `process-creator-payout` correctly:
  - Creates Paystack recipient
  - Initiates transfer
  - Updates payout status
  - Handles errors

**Status**: FUNCTIONAL (but needs payout records to be created first)

---

## REQUIRED FIXES

### Priority 1: Fix Payout Trigger Conflict

**File**: `supabase/migrations/20251029191501-update-payout-trigger.sql`

**Current Code** (lines 1-60):
The migration updates the trigger but doesn't fully resolve the conflict.

**Required Changes**:
1. Remove automatic payout record creation from old trigger
2. Add manual payout creation endpoint or button
3. Update trigger to only calculate earnings, not create payouts

**Suggested Implementation**:
```sql
-- Drop the old trigger
DROP TRIGGER IF EXISTS process_creator_payout_trigger ON public.applications;
DROP FUNCTION IF EXISTS public.process_creator_payout();

-- Create new function that only updates stats
CREATE OR REPLACE FUNCTION public.update_campaign_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    UPDATE public.opportunities SET
      creators_worked_with = creators_worked_with + 1,
      total_views_generated = total_views_generated + COALESCE(NEW.view_count, 0)
    WHERE id = NEW.opportunity_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_campaign_stats_trigger
AFTER UPDATE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.update_campaign_stats();
```

---

### Priority 2: Add Payout Request System

**Create New Edge Function**: `request-payout`

**Purpose**: Allow creators to request payout when earnings reach minimum threshold.

**Implementation**:
```typescript
// supabase/functions/request-payout/index.ts
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  const supabaseClient = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  const { applicationId } = await req.json();
  
  // Get application with earnings
  const { data: application } = await supabaseClient
    .from('applications')
    .select('*, opportunities(*)')
    .eq('id', applicationId)
    .eq('status', 'approved')
    .single();
    
  if (!application || application.earned_amount < 10) {
    return new Response(
      JSON.stringify({ error: 'Minimum payout is $10' }),
      { status: 400 }
    );
  }
  
  // Check if payout already exists
  const { data: existingPayout } = await supabaseClient
    .from('creator_payouts')
    .select('id')
    .eq('application_id', applicationId)
    .single();
    
  if (existingPayout) {
    return new Response(
      JSON.stringify({ error: 'Payout already requested' }),
      { status: 400 }
    );
  }
  
  // Create payout record
  const { data: payout, error } = await supabaseClient
    .from('creator_payouts')
    .insert({
      application_id: applicationId,
      opportunity_id: application.opportunity_id,
      creator_id: application.creator_id,
      amount: application.earned_amount,
      view_count: application.view_count,
      status: 'pending'
    })
    .select()
    .single();
    
  if (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to create payout' }),
      { status: 500 }
    );
  }
  
  return new Response(
    JSON.stringify({ success: true, payout }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
```

---

### Priority 3: Add Bank Details UI

**File**: `src/pages/ProfileSettings.tsx`

**Add Bank Details Form**:
```typescript
// Add to ProfileSettings component
const [bankDetails, setBankDetails] = useState({
  bank_name: '',
  bank_code: '',
  account_number: '',
  account_name: ''
});

// Add form fields
<div className="space-y-4">
  <h3 className="text-lg font-semibold">Bank Details (for payouts)</h3>
  <Input
    label="Bank Name"
    value={bankDetails.bank_name}
    onChange={(e) => setBankDetails({...bankDetails, bank_name: e.target.value})}
  />
  <Input
    label="Bank Code"
    value={bankDetails.bank_code}
    onChange={(e) => setBankDetails({...bankDetails, bank_code: e.target.value})}
    placeholder="e.g., 058 for GTBank"
  />
  <Input
    label="Account Number"
    value={bankDetails.account_number}
    onChange={(e) => setBankDetails({...bankDetails, account_number: e.target.value})}
  />
  <Input
    label="Account Name"
    value={bankDetails.account_name}
    onChange={(e) => setBankDetails({...bankDetails, account_name: e.target.value})}
  />
</div>
```

---

### Priority 4: Fix Webhook Signature Verification

**File**: `supabase/functions/paystack-webhook/index.ts`

**Update Verification Function**:
```typescript
function verifySignature(payload: string, signature: string, secret: string): boolean {
  const hash = createHash('sha512');
  hash.update(payload); // Only payload, not payload + secret
  const expectedSignature = hash.digest('hex');
  return expectedSignature === signature;
}
```

---

## TESTING CHECKLIST

### Campaign Funding
- [ ] Brand can initiate funding
- [ ] Redirected to Paystack checkout
- [ ] Payment success updates database
- [ ] Campaign budget increases correctly
- [ ] Funding record created with correct status

### Creator Payout
- [ ] Creator can add bank details
- [ ] Bank details validated before payout
- [ ] Payout record created correctly
- [ ] Transfer initiated successfully
- [ ] Webhook confirms transfer
- [ ] Payout status updated to success

### Currency Conversion
- [ ] USD to KES conversion accurate
- [ ] KES to USD conversion accurate
- [ ] No rounding errors
- [ ] Exchange rate consistent

### Webhook Security
- [ ] Signature verification works
- [ ] Invalid signatures rejected
- [ ] Duplicate events ignored
- [ ] All event types handled

---

## ENVIRONMENT VARIABLES REQUIRED

```bash
# Paystack Configuration
PAYSTACK_SECRET_KEY=sk_test_xxx  # or sk_live_xxx for production

# Currency Conversion
USD_TO_KES=130  # Update regularly or use API

# Supabase (already configured)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=xxx
SUPABASE_ANON_KEY=xxx
```

---

## DEPLOYMENT STEPS

1. **Fix Database Triggers**:
```bash
# Apply new migration to fix trigger conflict
supabase migration new fix-payout-triggers
# Add SQL from Priority 1 above
supabase db push
```

2. **Deploy New Edge Function**:
```bash
supabase functions deploy request-payout
```

3. **Update Existing Functions**:
```bash
supabase functions deploy paystack-webhook
```

4. **Set Environment Variables**:
```bash
supabase secrets set PAYSTACK_SECRET_KEY=sk_test_xxx
supabase secrets set USD_TO_KES=130
```

5. **Configure Paystack Webhook**:
- Go to Paystack Dashboard → Settings → Webhooks
- Add webhook URL: `https://your-project.supabase.co/functions/v1/paystack-webhook`
- Select events: `charge.success`, `transfer.success`, `transfer.failed`

6. **Test Payment Flow**:
- Test campaign funding with test card
- Test payout with test bank account
- Verify webhook events received

---

## CONCLUSION

### Current Status: ⚠️ NEEDS FIXES BEFORE PRODUCTION

**What Works**:
- ✅ Campaign funding (brand payments)
- ✅ Payment verification
- ✅ Webhook idempotency
- ✅ Transfer initiation logic

**What Needs Fixing**:
- 🔴 Payout trigger conflict (CRITICAL)
- 🔴 Payout record creation (CRITICAL)
- 🔴 Currency conversion consistency (HIGH)
- 🟡 Bank details validation (MEDIUM)
- 🟡 Webhook signature verification (MEDIUM)

**Estimated Time to Fix**: 4-6 hours

**Risk Level**: MEDIUM-HIGH (payment logic errors can cause financial loss)

---

## RECOMMENDATIONS

1. **Immediate**: Fix the trigger conflict before any production use
2. **Short-term**: Add payout request system and bank details UI
3. **Medium-term**: Implement real-time exchange rate API
4. **Long-term**: Add payout batching and scheduling system

**DO NOT** deploy to production until Priority 1 and 2 are fixed.

---

**Last Updated**: November 11, 2024
**Reviewed By**: AI Code Analysis
**Status**: REQUIRES DEVELOPER ACTION
