# Payout System Deployment Checklist

## Quick Start Guide

### Prerequisites
- [ ] Supabase CLI installed
- [ ] Paystack account with API keys
- [ ] Database access
- [ ] Edge Functions deployment access

---

## Step 1: Database Migrations (5 minutes)

```bash
# Navigate to project directory
cd c:\Users\zurie\Documents\Work\eye-bounty-boost

# Apply migrations
supabase db push

# Verify migrations applied
supabase migration list
```

**Expected Migrations**:
- `20251111000000_fix_payout_triggers.sql` ✅
- `20251111000001_add_mpesa_details.sql` ✅

---

## Step 2: Deploy Edge Functions (3 minutes)

```bash
# Deploy new request-payout function
supabase functions deploy request-payout

# Update process-creator-payout function
supabase functions deploy process-creator-payout

# Verify deployment
supabase functions list
```

**Expected Functions**:
- `request-payout` ✅
- `process-creator-payout` ✅ (updated)
- `fund-campaign` ✅ (existing)
- `verify-payment` ✅ (existing)
- `paystack-webhook` ✅ (existing)

---

## Step 3: Environment Variables (2 minutes)

```bash
# Check existing secrets
supabase secrets list

# Set if missing
supabase secrets set PAYSTACK_SECRET_KEY=sk_test_xxx
supabase secrets set USD_TO_KES=130
```

**Required Secrets**:
- `PAYSTACK_SECRET_KEY` ✅
- `USD_TO_KES` ✅
- `SUPABASE_URL` ✅
- `SUPABASE_SERVICE_ROLE_KEY` ✅
- `SUPABASE_ANON_KEY` ✅

---

## Step 4: Frontend Build (2 minutes)

```bash
# Install dependencies (if needed)
npm install

# Build frontend
npm run build

# Or start dev server for testing
npm run dev
```

---

## Step 5: Test the System (15 minutes)

### Test 1: Profile Setup
1. [ ] Log in as creator
2. [ ] Go to Profile Settings
3. [ ] Select M-Pesa as payout method
4. [ ] Enter phone: `254712345678`
5. [ ] Enter name: `Test Creator`
6. [ ] Save profile
7. [ ] Verify saved successfully

### Test 2: Earnings Display
1. [ ] Go to Dashboard → Earnings tab
2. [ ] Verify "Total Earned" shows correct amount
3. [ ] Verify "Available to Withdraw" shows unpaid amount
4. [ ] Verify "Total Paid Out" shows 0 (or previous payouts)

### Test 3: Withdrawal Request
1. [ ] Find application with >= $1 unpaid
2. [ ] Click "Withdraw" button
3. [ ] Select M-Pesa method
4. [ ] Click "Confirm Withdrawal"
5. [ ] Verify success message
6. [ ] Check unpaid amount updated to 0

### Test 4: Payout Processing (Admin)
```bash
# Call process-creator-payout function
curl -X POST https://your-project.supabase.co/functions/v1/process-creator-payout \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"payoutId": "PAYOUT_UUID"}'
```

1. [ ] Get payout ID from database
2. [ ] Call process-creator-payout
3. [ ] Verify Paystack transfer initiated
4. [ ] Check payout status updated to "processing"

### Test 5: Webhook Confirmation
1. [ ] Wait for Paystack webhook (or simulate)
2. [ ] Verify payout status updated to "success"
3. [ ] Verify paid_at timestamp set
4. [ ] Check payout appears in history

### Test 6: Brand Budget
1. [ ] Log in as brand
2. [ ] Go to Dashboard
3. [ ] Verify "Budget Left" card shows correct amount
4. [ ] Verify it decreases after payout

---

## Step 6: Validation Tests (10 minutes)

### Test Minimum Amount
1. [ ] Try to withdraw < $1
2. [ ] Verify error: "Minimum payout is $1"

### Test Missing Details
1. [ ] Remove M-Pesa phone from profile
2. [ ] Try to withdraw
3. [ ] Verify error: "Please complete your M-Pesa details"

### Test Duplicate Payout
1. [ ] Request payout for application
2. [ ] Try to request again immediately
3. [ ] Verify error: "A payout request is already pending"

### Test Phone Validation
1. [ ] Enter invalid phone: `123456789`
2. [ ] Try to save profile
3. [ ] Verify validation error

---

## Step 7: Production Checklist

### Security
- [ ] Webhook signature verification enabled
- [ ] RLS policies active on all tables
- [ ] Service role key secured (not in frontend)
- [ ] HTTPS enforced on all endpoints

### Monitoring
- [ ] Set up error logging for Edge Functions
- [ ] Monitor Paystack dashboard for failed transfers
- [ ] Track payout success rate
- [ ] Set up alerts for failed payouts

### Documentation
- [ ] Update user guide with payout instructions
- [ ] Document bank codes for common banks
- [ ] Create FAQ for common payout issues
- [ ] Add troubleshooting guide

### Backup
- [ ] Database backup configured
- [ ] Payout records backed up regularly
- [ ] Webhook events logged for audit

---

## Rollback Plan

If issues occur:

### Rollback Database
```bash
# Revert last migration
supabase migration down

# Or restore from backup
supabase db restore backup_file.sql
```

### Rollback Edge Functions
```bash
# Deploy previous version
git checkout previous_commit
supabase functions deploy request-payout
supabase functions deploy process-creator-payout
```

### Emergency Disable
```sql
-- Disable payout requests temporarily
ALTER TABLE creator_payouts DISABLE TRIGGER ALL;

-- Re-enable when fixed
ALTER TABLE creator_payouts ENABLE TRIGGER ALL;
```

---

## Post-Deployment

### Week 1
- [ ] Monitor error rates daily
- [ ] Check payout success rate
- [ ] Gather user feedback
- [ ] Fix any critical bugs

### Week 2-4
- [ ] Optimize performance
- [ ] Add requested features
- [ ] Improve error messages
- [ ] Update documentation

### Month 2+
- [ ] Implement automatic processing
- [ ] Add payout batching
- [ ] Integrate real-time exchange rates
- [ ] Add email notifications

---

## Support Contacts

**Technical Issues**:
- Supabase Support: support@supabase.io
- Paystack Support: support@paystack.com

**Database Issues**:
- Check Supabase dashboard logs
- Review Edge Function logs

**Payment Issues**:
- Check Paystack dashboard
- Review webhook events
- Verify account balance

---

## Success Criteria

System is ready for production when:
- ✅ All migrations applied successfully
- ✅ All Edge Functions deployed
- ✅ All tests pass
- ✅ Validations work correctly
- ✅ End-to-end flow completes
- ✅ Error handling works
- ✅ Documentation complete

---

**Estimated Total Time**: 40-60 minutes  
**Difficulty**: Medium  
**Risk Level**: Low (with proper testing)

**Last Updated**: November 11, 2024
