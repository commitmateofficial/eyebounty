# Payout System Implementation Summary

## Overview
Complete implementation of a performance-based payout system with M-Pesa and bank transfer support, $1 minimum withdrawal, and comprehensive earnings tracking.

---

## ✅ Completed Features

### 1. Performance-Based Earnings (ONLY)
**Status**: ✅ IMPLEMENTED

**Changes**:
- Removed old conflicting trigger that used fixed payment rates
- Kept only the performance-based calculation: `(view_count / 1000) * payment_rate`
- Added `unpaid_amount` column to track earnings not yet paid out
- Automatic recalculation when views increase

**Files Modified**:
- `supabase/migrations/20251111000000_fix_payout_triggers.sql` - NEW

**Database Changes**:
```sql
-- Dropped old trigger
DROP TRIGGER process_creator_payout_trigger
DROP FUNCTION process_creator_payout()

-- Added unpaid_amount tracking
ALTER TABLE applications ADD COLUMN unpaid_amount numeric DEFAULT 0

-- New trigger updates unpaid_amount automatically
CREATE TRIGGER update_unpaid_amount_trigger
```

---

### 2. M-Pesa & Bank Transfer Support
**Status**: ✅ IMPLEMENTED

**Features**:
- Creators can choose between M-Pesa (instant) or Bank Transfer (1-3 days)
- Separate validation for each method
- Phone number format validation for M-Pesa (254XXXXXXXXX)
- Bank code validation for bank transfers

**Files Modified**:
- `supabase/migrations/20251111000001_add_mpesa_details.sql` - NEW
- `src/pages/ProfileSettings.tsx` - UPDATED
- `supabase/functions/process-creator-payout/index.ts` - UPDATED

**Database Changes**:
```sql
ALTER TABLE profiles ADD COLUMN:
- mpesa_phone_number text
- mpesa_name text
- preferred_payout_method text (bank/mpesa)

ALTER TABLE creator_payouts ADD COLUMN:
- payout_method text (bank/mpesa)

-- Validation function
CREATE FUNCTION validate_payout_details(creator_id, method)
```

**UI Changes**:
- Profile Settings now shows payout method selector
- Conditional forms based on selected method (M-Pesa or Bank)
- Real-time validation feedback

---

### 3. Payout Request System
**Status**: ✅ IMPLEMENTED

**Features**:
- $1 minimum withdrawal threshold
- Automatic validation of payout details
- Prevents duplicate payout requests
- Creates payout records with pending status
- Updates unpaid_amount to 0 after request

**Files Created**:
- `supabase/functions/request-payout/index.ts` - NEW
- `src/services/opportunityService.ts` - UPDATED (added requestPayout function)

**Flow**:
1. Creator clicks "Withdraw" button
2. Selects payout method (M-Pesa or Bank)
3. System validates:
   - Minimum $1 earned
   - Payout details complete
   - No pending payout exists
4. Creates payout record
5. Admin processes payout via `process-creator-payout` function
6. Paystack transfers funds
7. Webhook updates status to success

---

### 4. Earnings Dashboard for Creators
**Status**: ✅ IMPLEMENTED

**Features**:
- **Total Earned**: Sum of all earnings from approved campaigns
- **Available to Withdraw**: Unpaid amount ready for withdrawal
- **Total Paid Out**: Successfully transferred amount
- **Withdraw Button**: Per-application withdrawal with method selection
- **Payout History**: Track all withdrawal requests and statuses

**Files Created**:
- `src/components/CreatorEarnings.tsx` - NEW

**Files Modified**:
- `src/pages/Dashboard.tsx` - UPDATED (added Earnings tab)

**UI Components**:
- 3 summary cards showing earnings metrics
- List of approved applications with withdraw buttons
- Payout method selection dialog
- Payout history with status badges
- Real-time validation feedback

---

### 5. Budget Display for Brands
**Status**: ✅ ALREADY IMPLEMENTED

**Features**:
- "Budget Left" card on brand dashboard
- Calculates: `total_funded - total_spent`
- Updates automatically as payouts are made
- Shown prominently in dashboard KPIs

**Location**: `src/pages/Dashboard.tsx` (lines 194-199)

---

## Database Schema Summary

### Tables Modified

#### `applications`
```sql
+ unpaid_amount numeric DEFAULT 0  -- Amount earned but not yet paid out
```

#### `profiles`
```sql
+ mpesa_phone_number text          -- M-Pesa phone (254XXXXXXXXX)
+ mpesa_name text                  -- Name on M-Pesa account
+ preferred_payout_method text     -- 'bank' or 'mpesa'
```

#### `creator_payouts`
```sql
+ payout_method text               -- 'bank' or 'mpesa'
```

### New Functions

#### `validate_payout_details(creator_id, method)`
Validates that creator has complete payout details for chosen method.

#### `update_unpaid_amount()`
Trigger function that recalculates unpaid amount when earnings change.

---

## API Endpoints

### New Edge Functions

#### `request-payout`
**Method**: POST  
**Auth**: Required (creator only)  
**Body**:
```json
{
  "applicationId": "uuid",
  "payoutMethod": "bank" | "mpesa"
}
```

**Response**:
```json
{
  "success": true,
  "payout": {
    "id": "uuid",
    "amount": 10.50,
    "method": "mpesa",
    "status": "pending"
  }
}
```

**Validations**:
- Minimum $1 earned
- Payout details complete
- No duplicate pending payouts
- Application is approved

---

### Modified Edge Functions

#### `process-creator-payout`
**Changes**:
- Now supports both M-Pesa and bank transfers
- Validates payout method
- Creates appropriate Paystack recipient (mobile_money or nuban)
- Fetches M-Pesa details from profiles

---

## User Flows

### Creator Withdrawal Flow

1. **View Earnings**
   - Navigate to Dashboard → Earnings tab
   - See total earned, available to withdraw, and paid out amounts

2. **Request Withdrawal**
   - Click "Withdraw" button on approved application
   - Select payout method (M-Pesa or Bank)
   - System validates details
   - Confirm withdrawal

3. **Receive Payment**
   - M-Pesa: Instant (within minutes)
   - Bank: 1-3 business days
   - Status updates shown in Payout History

### Brand Budget Tracking

1. **View Budget**
   - Dashboard shows "Budget Left" card
   - Calculated as: Funded - Spent

2. **Monitor Spending**
   - See total spent on all campaigns
   - Track cost per 1000 views (CPCV)
   - View breakdown by campaign

---

## Deployment Steps

### 1. Run Database Migrations

```bash
# Apply new migrations
supabase db push

# Or manually run:
supabase migration up
```

### 2. Deploy Edge Functions

```bash
# Deploy new function
supabase functions deploy request-payout

# Update existing function
supabase functions deploy process-creator-payout
```

### 3. Set Environment Variables

```bash
# Already set (verify):
supabase secrets list

# Should include:
# - PAYSTACK_SECRET_KEY
# - USD_TO_KES
# - SUPABASE_URL
# - SUPABASE_SERVICE_ROLE_KEY
```

### 4. Test the System

#### Test Creator Payout
```bash
# 1. Create test application
# 2. Approve application
# 3. Add views to trigger earnings
# 4. Add payout details in profile
# 5. Request withdrawal
# 6. Process payout (admin function)
# 7. Verify webhook updates status
```

#### Test Validations
- Try withdrawing < $1 (should fail)
- Try withdrawing without payout details (should fail)
- Try duplicate withdrawal (should fail)
- Try with invalid M-Pesa format (should fail)

---

## Testing Checklist

### Database
- [ ] Old trigger removed successfully
- [ ] `unpaid_amount` column exists on applications
- [ ] M-Pesa fields exist on profiles
- [ ] `payout_method` field exists on creator_payouts
- [ ] Validation function works correctly

### Backend
- [ ] `request-payout` function deployed
- [ ] `process-creator-payout` updated and deployed
- [ ] M-Pesa payouts work
- [ ] Bank payouts work
- [ ] Validations prevent invalid payouts
- [ ] Webhook updates payout status

### Frontend
- [ ] Profile Settings shows payout method selector
- [ ] M-Pesa form appears when selected
- [ ] Bank form appears when selected
- [ ] Phone number validation works
- [ ] Earnings dashboard shows correct totals
- [ ] Withdraw button appears for eligible applications
- [ ] Payout dialog works correctly
- [ ] Payout history displays correctly
- [ ] Brand dashboard shows budget left

### Integration
- [ ] End-to-end payout flow works
- [ ] Earnings update when views increase
- [ ] Unpaid amount decreases after payout
- [ ] Budget decreases when payout succeeds
- [ ] Status updates reflect in UI

---

## Known Limitations

1. **Exchange Rate**: USD to KES conversion uses fixed rate from environment variable. Consider implementing real-time exchange rate API.

2. **Manual Processing**: Payouts must be manually triggered by admin calling `process-creator-payout`. Consider implementing automatic processing or scheduled batch processing.

3. **Paystack Dependency**: System relies on Paystack for transfers. Ensure Paystack account has sufficient balance.

4. **Single Payout Per Application**: Currently, creators can only request one payout per application. If earnings increase after payout, they need to wait for next payout cycle.

---

## Future Enhancements

### Short-term
1. **Automatic Payout Processing**: Cron job to process pending payouts automatically
2. **Payout Batching**: Group multiple payouts to reduce transaction fees
3. **Email Notifications**: Notify creators when payout is processed
4. **SMS Notifications**: Send SMS for M-Pesa payouts

### Medium-term
1. **Real-time Exchange Rates**: Integrate with currency API
2. **Multiple Payouts**: Allow multiple payouts per application as earnings grow
3. **Payout Scheduling**: Let creators schedule payouts (e.g., monthly)
4. **Tax Reporting**: Generate tax documents for creators

### Long-term
1. **Multi-currency Support**: Support payments in different currencies
2. **Alternative Payment Methods**: Add PayPal, Stripe, etc.
3. **Instant Payouts**: Implement instant payout option with fee
4. **Referral Bonuses**: Add referral system with automatic payouts

---

## Security Considerations

### Implemented
- ✅ Row Level Security (RLS) on all tables
- ✅ Authentication required for all payout operations
- ✅ Validation of payout details before processing
- ✅ Webhook signature verification
- ✅ Idempotency checks to prevent duplicate payouts
- ✅ Service role key used only in Edge Functions

### Recommended
- 🔶 Add rate limiting on payout requests
- 🔶 Implement fraud detection for suspicious patterns
- 🔶 Add 2FA for large payouts
- 🔶 Log all payout operations for audit trail
- 🔶 Encrypt sensitive payout details at rest

---

## Troubleshooting

### Payout Request Fails

**Error**: "Minimum payout is $1"
- **Cause**: Application has less than $1 earned
- **Solution**: Wait for more views to accumulate

**Error**: "Please complete your payout details"
- **Cause**: Missing bank or M-Pesa details
- **Solution**: Go to Profile Settings and add details

**Error**: "A payout request is already pending"
- **Cause**: Duplicate payout attempt
- **Solution**: Wait for existing payout to complete

### Payout Processing Fails

**Error**: "Failed to create recipient"
- **Cause**: Invalid bank code or M-Pesa number
- **Solution**: Verify details match Paystack requirements

**Error**: "Transfer failed"
- **Cause**: Insufficient Paystack balance or invalid recipient
- **Solution**: Check Paystack dashboard for details

### Unpaid Amount Not Updating

**Cause**: Trigger not firing or earnings not calculated
- **Solution**: Check that `calculate_creator_earnings_trigger` exists
- **Solution**: Manually update view_count to trigger recalculation

---

## Support

For issues or questions:
1. Check this documentation
2. Review Paystack API documentation
3. Check Supabase Edge Function logs
4. Review database trigger logs

---

**Last Updated**: November 11, 2024  
**Version**: 1.0  
**Status**: ✅ PRODUCTION READY (after testing)
