# Earnings Calculation Explanation

## Current Formula

The system calculates creator earnings using this formula:

```
earned_amount = (view_count / 1000) * payment_rate
```

Capped at: `cap_per_creator`

## Example You Mentioned

- **Views**: 15,300 (15.3k)
- **Payment Rate**: $5 per 1,000 views
- **Calculation**: (15,300 / 1,000) × $5 = 15.3 × $5 = **$76.50**

This is mathematically correct based on the current payment model.

## Is This Intended?

There are two common payment models for influencer marketing:

### Model 1: Pay Per 1,000 Views (Current Implementation)
- **Rate**: $5 per 1,000 views
- **15.3k views** = $76.50
- **100k views** = $500
- This is the **current implementation**

### Model 2: Fixed Payment Per Post
- **Rate**: $5 flat fee per approved post (regardless of views)
- **15.3k views** = $5
- **100k views** = $5
- Views are tracked for analytics only

## Which Model Do You Want?

### If you want Model 1 (current): ✅ No changes needed
The calculation is correct. Creators earn based on actual performance.

### If you want Model 2 (fixed payment): Need to change the formula

Change the earnings calculation to:
```sql
earned_amount = payment_rate  -- Fixed amount, not multiplied by views
```

## How to Switch to Model 2 (Fixed Payment)

If you want a fixed payment per post instead of per-view calculation:

1. Update the migration file:

```sql
-- Change the calculate_creator_earnings function
CREATE OR REPLACE FUNCTION public.calculate_creator_earnings()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  campaign_record RECORD;
BEGIN
  -- Only calculate for approved applications
  IF NEW.status = 'approved' THEN
    -- Get campaign details
    SELECT payment_rate, cap_per_creator 
    INTO campaign_record 
    FROM public.opportunities 
    WHERE id = NEW.opportunity_id;
    
    -- Fixed payment (not based on views)
    NEW.earned_amount := campaign_record.payment_rate;
  END IF;
  
  RETURN NEW;
END;
$$;
```

2. Update UI labels:
   - Change "Payment Rate (per 1,000 views)" to "Payment Per Post"
   - Update descriptions to clarify it's a fixed amount

## Recommendation

**Model 1 (current)** is more common for performance-based campaigns where:
- Brands pay for actual reach/engagement
- Creators are incentivized to promote effectively
- Fair compensation based on results

**Model 2 (fixed)** is simpler but:
- Brands pay the same regardless of performance
- Less incentive for creators to maximize views
- Easier to budget

## Current Status

✅ The system is working correctly for **Model 1** (pay per 1,000 views)
- 15.3k views × $5/1k = $76.50 is the correct calculation
- If this seems high, you may want to:
  - Lower the payment_rate (e.g., $1 per 1k views)
  - Or switch to Model 2 (fixed payment)

Let me know which model you prefer!
