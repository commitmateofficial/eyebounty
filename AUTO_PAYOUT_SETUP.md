# Automatic Payout Processing Setup

## Overview
This system automatically processes creator payouts immediately when they request a withdrawal. No manual intervention required!

---

## How It Works

### Automatic Flow:
1. **Creator clicks "Withdraw"** → `request-payout` function creates payout record
2. **Immediately triggers** → `auto-process-payouts` function 
3. **Processes payment** → `process-creator-payout` sends money via Paystack
4. **Paystack transfers** → Money sent to M-Pesa or bank account
5. **Webhook confirms** → Status updated to "success"

**Total Time**: 1-5 minutes for M-Pesa, 1-3 days for bank transfer

---

## Deployment Steps

### Step 1: Deploy the Auto-Process Function (2 minutes)

```bash
# Deploy the new auto-process-payouts function
supabase functions deploy auto-process-payouts

# Verify deployment
supabase functions list
```

**Expected Output**:
```
✓ auto-process-payouts (deployed)
✓ request-payout (deployed)
✓ process-creator-payout (deployed)
```

---

### Step 2: Update Request-Payout Function (1 minute)

```bash
# Redeploy request-payout with auto-trigger code
supabase functions deploy request-payout

# Verify
supabase functions list
```

---

### Step 3: Test the Automatic Flow (5 minutes)

#### Test 1: Request Withdrawal
1. Log in as creator
2. Go to Dashboard → Earnings
3. Click "Withdraw" on an application with >= $1
4. Select M-Pesa method
5. Click "Confirm Withdrawal"

**Expected Result**:
- Success message: "Payout request created and processing initiated. You will receive payment within a few minutes."
- Payout status: `pending` → `processing` (within seconds)

#### Test 2: Check Processing
```bash
# Check payout status in database
supabase db query "
  SELECT id, amount, status, payout_method, created_at, updated_at 
  FROM creator_payouts 
  ORDER BY created_at DESC 
  LIMIT 5;
"
```

**Expected Status Progression**:
- `pending` (0-5 seconds)
- `processing` (5-60 seconds)
- `success` (1-5 minutes for M-Pesa)

#### Test 3: Verify Payment
1. Check creator's M-Pesa/bank account
2. Verify amount received matches payout
3. Check payout history in dashboard shows "success"

---

## Alternative: Database Trigger (Optional)

If you prefer a database-level trigger instead of function-based automation:

### Deploy the Migration

```bash
# Apply the database trigger migration
supabase db push
```

This will:
- Enable `pg_net` extension
- Create `auto_process_payout()` function
- Create trigger on `creator_payouts` table

### Configure Database Secrets

```sql
-- Run this in Supabase SQL Editor
ALTER DATABASE postgres SET app.settings.supabase_url = 'https://your-project.supabase.co';
ALTER DATABASE postgres SET app.settings.service_role_key = 'your-service-role-key';
SELECT pg_reload_conf();
```

**Note**: This approach is more complex and requires database-level configuration. The Edge Function approach (Steps 1-2) is recommended.

---

## Monitoring & Troubleshooting

### Check Function Logs

```bash
# View auto-process-payouts logs
supabase functions logs auto-process-payouts

# View request-payout logs
supabase functions logs request-payout

# View process-creator-payout logs
supabase functions logs process-creator-payout
```

### Common Issues

#### Issue: Payout stuck in "pending"
**Cause**: Auto-process function failed to trigger  
**Solution**: Manually trigger processing:
```bash
curl -X POST https://your-project.supabase.co/functions/v1/auto-process-payouts \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"payoutId": "PAYOUT_UUID"}'
```

#### Issue: "Failed to create recipient"
**Cause**: Invalid M-Pesa number or bank details  
**Solution**: 
- Verify M-Pesa number format: `254XXXXXXXXX`
- Verify bank code is valid Paystack code
- Check creator's profile settings

#### Issue: "Transfer failed"
**Cause**: Insufficient Paystack balance or invalid recipient  
**Solution**: 
- Check Paystack dashboard balance
- Verify recipient details in Paystack
- Check Paystack logs for specific error

---

## Batch Processing (Optional)

You can also process multiple pending payouts at once:

```bash
# Process all pending payouts
curl -X POST https://your-project.supabase.co/functions/v1/auto-process-payouts \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json"
```

This will process up to 20 pending payouts in one batch.

---

## Scheduled Processing (Optional)

Set up a cron job to process any stuck payouts every hour:

### Option 1: Supabase Cron (Recommended)

```typescript
// Add to supabase/functions/auto-process-payouts/index.ts
Deno.cron("process-pending-payouts", "0 * * * *", async () => {
  // Process all pending payouts every hour
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/auto-process-payouts`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
      'Content-Type': 'application/json'
    }
  });
  console.log('Scheduled payout processing:', await response.json());
});
```

### Option 2: External Cron (e.g., GitHub Actions)

```yaml
# .github/workflows/process-payouts.yml
name: Process Pending Payouts
on:
  schedule:
    - cron: '0 * * * *'  # Every hour
jobs:
  process:
    runs-on: ubuntu-latest
    steps:
      - name: Process Payouts
        run: |
          curl -X POST ${{ secrets.SUPABASE_URL }}/functions/v1/auto-process-payouts \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}" \
            -H "Content-Type: application/json"
```

---

## Security Considerations

### ✅ Implemented
- Service role key used only in Edge Functions (server-side)
- Payout validation before processing
- Duplicate payout prevention
- Webhook signature verification

### 🔶 Recommended
- Monitor for unusual payout patterns
- Set daily payout limits per creator
- Add email notifications for large payouts
- Implement fraud detection

---

## Performance

### Expected Processing Times

| Payout Method | Processing Time | Success Rate |
|---------------|----------------|--------------|
| M-Pesa        | 1-5 minutes    | 95%+         |
| Bank Transfer | 1-3 days       | 90%+         |

### Capacity
- **Concurrent Payouts**: Up to 20 per batch
- **Daily Limit**: No hard limit (Paystack dependent)
- **Rate Limiting**: 1 second delay between payouts

---

## Cost Considerations

### Paystack Fees
- **M-Pesa**: ~2% + KES 10 per transaction
- **Bank Transfer**: ~KES 50 per transaction

### Supabase Costs
- **Edge Function Invocations**: Free tier includes 500K/month
- **Database Operations**: Minimal impact
- **Bandwidth**: Negligible

**Estimated Cost per 1000 Payouts**: $20-50 (mostly Paystack fees)

---

## Rollback Plan

If automatic processing causes issues:

### Disable Auto-Processing

```typescript
// In request-payout/index.ts, comment out the auto-trigger code:
/*
try {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  
  fetch(`${supabaseUrl}/functions/v1/auto-process-payouts`, {
    // ... auto-trigger code
  });
} catch (error) {
  // ...
}
*/
```

Then redeploy:
```bash
supabase functions deploy request-payout
```

### Revert to Manual Processing

Payouts will remain in `pending` status and require manual processing via:
```bash
curl -X POST https://your-project.supabase.co/functions/v1/process-creator-payout \
  -H "Authorization: Bearer SERVICE_ROLE_KEY" \
  -d '{"payoutId": "UUID"}'
```

---

## Success Metrics

Track these metrics to ensure the system is working:

### Key Metrics
- **Auto-Processing Success Rate**: Should be > 95%
- **Average Processing Time**: < 2 minutes for M-Pesa
- **Failed Payout Rate**: Should be < 5%
- **Stuck Payouts**: Should be 0 (pending > 10 minutes)

### Monitoring Query
```sql
SELECT 
  status,
  COUNT(*) as count,
  AVG(EXTRACT(EPOCH FROM (updated_at - created_at))) as avg_processing_seconds
FROM creator_payouts
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY status;
```

---

## Summary

### ✅ What's Automatic Now:
1. Payout creation (when creator clicks withdraw)
2. Payout processing (immediately after creation)
3. Paystack transfer initiation
4. Status updates (via webhook)

### ⚠️ What's Still Manual:
1. Approving applications (brand decision)
2. Funding campaigns (brand action)
3. Handling failed payouts (admin review)

### 🎯 Expected User Experience:
**Creator**: "I clicked withdraw and got paid in 2 minutes!" ✨  
**Brand**: "Budget automatically decreases as creators get paid" ✨  
**Admin**: "No manual payout processing needed!" ✨

---

**Last Updated**: November 11, 2024  
**Status**: ✅ READY FOR DEPLOYMENT  
**Estimated Setup Time**: 10 minutes
