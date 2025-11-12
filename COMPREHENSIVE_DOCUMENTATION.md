# EyeBounty - Comprehensive Platform Documentation

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Platform Purpose & Vision](#platform-purpose--vision)
3. [Technical Architecture](#technical-architecture)
4. [User Roles & Workflows](#user-roles--workflows)
5. [Core Features](#core-features)
6. [Database Schema](#database-schema)
7. [Backend Services](#backend-services)
8. [Frontend Architecture](#frontend-architecture)
9. [Payment System](#payment-system)
10. [View Tracking & Analytics](#view-tracking--analytics)
11. [Deployment & Configuration](#deployment--configuration)
12. [Security & Authentication](#security--authentication)

---

## Executive Summary

**EyeBounty** is a performance-based influencer marketing platform that connects brands with content creators on TikTok and YouTube. The platform enables brands to create marketing campaigns, creators to apply with their content, and automatically tracks views and calculates earnings based on actual performance metrics.

### Key Value Propositions
- **For Brands**: Pay only for real engagement and reach; transparent analytics; automated view tracking
- **For Creators**: Earn money based on performance; flexible opportunities; automated earnings calculation
- **Platform**: Fully automated view scraping, real-time analytics, and secure payment processing

---

## Platform Purpose & Vision

### What Problem Does It Solve?

Traditional influencer marketing faces several challenges:
1. **Lack of transparency** - Brands can't verify actual reach
2. **Fixed pricing** - Payment regardless of performance
3. **Manual tracking** - Time-consuming view count verification
4. **Trust issues** - Difficulty verifying engagement metrics

### How EyeBounty Solves It

1. **Automated View Tracking**: Scrapes real view counts from TikTok and YouTube every 1-2 minutes
2. **Performance-Based Payments**: Creators earn based on actual views ($X per 1,000 views)
3. **Real-Time Analytics**: Brands see live performance data and ROI
4. **Transparent System**: All metrics are verifiable and automatically updated

### Business Model

- **Pay-Per-Performance**: Brands set a payment rate (e.g., $5 per 1,000 views)
- **Budget Control**: Total budget caps and per-creator caps prevent overspending
- **Campaign Funding**: Optional Paystack integration for secure payments
- **Creator Payouts**: Automated earnings calculation with payout processing

---

## Technical Architecture

### Technology Stack

#### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5 with SWC plugin for fast compilation
- **Routing**: React Router v6
- **State Management**: TanStack Query (React Query) for server state
- **UI Library**: shadcn/ui components built on Radix UI
- **Styling**: TailwindCSS with custom theme configuration
- **Forms**: React Hook Form with Zod validation
- **Charts**: Recharts for analytics visualization
- **Animations**: GSAP for advanced animations

#### Backend (Supabase BaaS)
- **Database**: PostgreSQL with Row Level Security (RLS)
- **Authentication**: Supabase Auth with email/password
- **Storage**: Supabase Storage for media files
- **Real-time**: Supabase Realtime for live updates
- **Edge Functions**: Deno-based serverless functions

#### External Services
- **Payment Gateway**: Paystack for campaign funding and payouts
- **Web Scraping**: Custom scraping logic for TikTok and YouTube
- **Optional**: Instagram scraper microservice (Node.js + Puppeteer) - currently disabled

### Project Structure

```
eye-bounty-boost/
├── src/
│   ├── components/          # React components
│   │   ├── ui/             # shadcn/ui components
│   │   ├── OpportunityDetail/  # Opportunity-specific components
│   │   ├── AnalyticsDashboard.tsx
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   └── ...
│   ├── pages/              # Route pages
│   │   ├── Dashboard.tsx
│   │   ├── CreateOpportunity.tsx
│   │   ├── ApplyOpportunity.tsx
│   │   ├── OpportunityDetail.tsx
│   │   └── ...
│   ├── context/            # React context providers
│   │   └── AuthContext.tsx
│   ├── services/           # API service layer
│   │   └── opportunityService.ts
│   ├── hooks/              # Custom React hooks
│   │   ├── useRealtimeViewTracking.ts
│   │   └── use-toast.ts
│   ├── integrations/       # Third-party integrations
│   │   └── supabase/
│   ├── lib/                # Utility functions
│   ├── types/              # TypeScript type definitions
│   └── App.tsx             # Main app component
├── supabase/
│   ├── functions/          # Edge Functions
│   │   ├── social-media-views/
│   │   ├── batch-track-views/
│   │   ├── fund-campaign/
│   │   ├── verify-payment/
│   │   ├── paystack-webhook/
│   │   └── process-creator-payout/
│   ├── migrations/         # Database migrations
│   └── config.toml         # Supabase configuration
├── instagram-scraper/      # Optional microservice (not deployed)
└── public/                 # Static assets
```

---

## User Roles & Workflows

### User Roles

1. **Brand** - Companies creating marketing campaigns
2. **Creator** - Content creators applying to campaigns

Roles are stored in `user_metadata.role` during registration and enforced via RLS policies.

### Brand Workflow

1. **Registration**: Sign up as a brand with company details
2. **Create Campaign**: 
   - Set title, description, requirements
   - Define payment rate (per 1,000 views)
   - Set total budget and per-creator cap
   - Upload sample videos/images
   - Add tags for discoverability
   - Optional: Fund campaign via Paystack
3. **Review Applications**:
   - View all applications for their campaigns
   - Approve or reject creator submissions
   - Add review notes
4. **Track Performance**:
   - View real-time analytics dashboard
   - Monitor total views, applications, earnings
   - See performance by campaign
   - Track views over time (30-day charts)
5. **Manage Campaigns**:
   - Edit active campaigns
   - Close campaigns when complete
   - View funding history

### Creator Workflow

1. **Registration**: Sign up as a creator with profile details
2. **Browse Opportunities**:
   - View all active campaigns
   - Filter by tags and requirements
   - See payment rates and budgets
3. **Apply to Campaign**:
   - Upload content video to platform
   - Provide social media link (TikTok or YouTube)
   - Select platform type
   - Submit application
4. **Track Applications**:
   - View pending applications
   - See approved applications with earnings
   - Monitor view counts in real-time
   - Track total earnings
5. **Profile Management**:
   - Update profile settings
   - View payout history
   - Manage social media links

---

## Core Features

### 1. Campaign Management

**Create Opportunity** (`CreateOpportunity.tsx`)
- Form validation with Zod schema
- Payment rate: $1-$1,000 per 1,000 views
- Total budget: $100-$1,000,000
- Per-creator cap: $10-$100,000
- Media uploads (videos and images) to Supabase Storage
- Tag system for categorization
- Real-time budget estimation
- Optional campaign funding via Paystack

**Edit Opportunity** (`EditOpportunity.tsx`)
- Brands can edit their own campaigns
- Update all campaign details
- Manage media assets
- Change status (active/closed/draft)

### 2. Application System

**Apply to Opportunity** (`ApplyOpportunity.tsx`)
- Creator uploads content video
- Provides public social media link
- Selects platform: TikTok, YouTube, or Other
- Instagram removed (see `INSTAGRAM_REMOVAL_SUMMARY.md`)
- Validation ensures proper URL format
- File upload to Supabase Storage (`application-content` bucket)

**Application Review** (`OpportunityDetail.tsx`)
- Brands view all applications
- Filter by status (pending/approved/rejected)
- Approve/reject with notes
- View creator content and social links
- Approved applications trigger view tracking

### 3. Automated View Tracking

**How It Works**:
1. **Batch Scraper**: `batch-track-views` Edge Function runs every minute via pg_cron
2. **Platform Scraping**: `social-media-views` Edge Function scrapes TikTok and YouTube
3. **View Updates**: Updates `applications.view_count` when views change
4. **Earnings Calculation**: Database trigger auto-calculates earnings
5. **Real-time Updates**: Frontend subscribes to `view_history` table for live updates

**Supported Platforms**:
- ✅ TikTok (videos)
- ✅ YouTube (videos and shorts)
- ❌ Instagram (removed, microservice ready for future)

**Scraping Strategy**:
- HTML parsing with multiple regex patterns
- Handles K/M/B abbreviations (e.g., "1.5M views")
- Per-application throttling (60-120 second intervals)
- Exponential backoff on errors
- Batch size: 20 applications per minute (configurable)

### 4. Analytics Dashboard

**Brand Analytics** (`AnalyticsDashboard.tsx`)
- **KPIs**:
  - Total views across all campaigns
  - Total applications received
  - Average views per application
  - Average applications per campaign
- **Charts**:
  - Views over time (30-day line chart)
  - Per-campaign performance breakdown
  - Real-time updates via Supabase Realtime
- **Data Source**: `view_history` table with snapshot records

**Creator Analytics** (`Profile.tsx`)
- Total earnings across all applications
- View counts per application
- Application status tracking
- Payout history

### 5. Real-time Updates

**Implementation** (`useRealtimeViewTracking.ts`)
- Subscribes to `view_history` INSERT events
- Triggers view tracking on interval (default 30s)
- Refetches analytics when new data arrives
- Automatic cleanup on unmount

---

## Database Schema

### Core Tables

#### `opportunities`
```sql
id                uuid PRIMARY KEY
title             text NOT NULL
brand             text NOT NULL
brand_id          uuid REFERENCES auth.users(id)
description       text NOT NULL
requirements      text NOT NULL
payment_rate      numeric NOT NULL CHECK (>= 1)
total_budget      numeric NOT NULL CHECK (>= 100)
cap_per_creator   numeric NOT NULL CHECK (>= 10)
tags              text[] DEFAULT '{}'
sample_video_url  text
status            text CHECK IN ('active', 'closed', 'draft')
created_at        timestamptz DEFAULT now()
updated_at        timestamptz DEFAULT now()
```

#### `applications`
```sql
id                  uuid PRIMARY KEY
opportunity_id      uuid REFERENCES opportunities(id)
creator_id          uuid REFERENCES auth.users(id)
creator_name        text NOT NULL
content_url         text NOT NULL
platform            text CHECK IN ('tiktok', 'instagram', 'youtube', 'other')
status              text CHECK IN ('pending', 'approved', 'rejected')
view_count          numeric DEFAULT 0
earned_amount       numeric DEFAULT 0
notes               text
applied_at          timestamptz DEFAULT now()
reviewed_at         timestamptz
updated_at          timestamptz DEFAULT now()
-- Scraping metadata (added via migration)
last_scraped_at     timestamptz
next_scrape_after   timestamptz
scrape_error_count  integer DEFAULT 0
```

#### `view_history`
```sql
-- Snapshot table for analytics
id                uuid PRIMARY KEY
opportunity_id    uuid
application_id    uuid
view_count        numeric
recorded_at       timestamptz DEFAULT now()
```

#### `creator_payouts`
```sql
id              uuid PRIMARY KEY
creator_id      uuid REFERENCES auth.users(id)
opportunity_id  uuid REFERENCES opportunities(id)
amount          numeric
status          text
created_at      timestamptz
```

#### `campaign_fundings`
```sql
id              uuid PRIMARY KEY
brand_id        uuid REFERENCES auth.users(id)
opportunity_id  uuid REFERENCES opportunities(id)
amount          numeric
reference       text
status          text
created_at      timestamptz
```

### Row Level Security (RLS) Policies

**Opportunities**:
- Brands can create their own opportunities
- Anyone authenticated can read active opportunities
- Brands can update/delete their own opportunities

**Applications**:
- Creators can submit applications
- Brands can read applications for their opportunities
- Brands can update applications for their opportunities
- Creators can read their own applications

### Database Triggers

1. **`handle_updated_at()`**: Updates `updated_at` timestamp on row changes
2. **`calculate_creator_earnings()`**: Auto-calculates earnings when view_count changes
   - Formula: `(view_count / 1000) * payment_rate`
   - Capped at: `cap_per_creator`
   - Only for approved applications

---

## Backend Services

### Edge Functions (Deno)

#### 1. `social-media-views`
**Purpose**: Scrape view counts from social media platforms

**Input**:
```json
{
  "url": "https://www.tiktok.com/@user/video/123",
  "platform": "tiktok"
}
```

**Output**:
```json
{
  "views": 15300,
  "platform": "tiktok",
  "method": "html_parse",
  "timestamp": "2024-11-11T00:00:00Z"
}
```

**Platforms Supported**: `tiktok`, `youtube`

**Scraping Methods**:
- Multiple regex patterns per platform
- Handles abbreviated numbers (K, M, B)
- Mobile user-agent headers
- Error handling with detailed logs

#### 2. `batch-track-views`
**Purpose**: Batch process view tracking for approved applications

**Workflow**:
1. Query up to 20 approved applications due for scraping
2. Filter by `next_scrape_after <= now()`
3. Call `social-media-views` for each
4. Update `view_count` if changed
5. Update scraping metadata
6. Schedule next scrape with jitter (60-120s)
7. Exponential backoff on errors

**Configuration**:
- `BATCH_TRACK_VIEWS_LIMIT`: Batch size (default: 20)
- Runs every minute via pg_cron

#### 3. `fund-campaign`
**Purpose**: Initialize Paystack payment for campaign funding

**Input**:
```json
{
  "opportunityId": "uuid",
  "amount": 10000,
  "email": "brand@example.com"
}
```

**Output**:
```json
{
  "success": true,
  "payment_url": "https://checkout.paystack.com/...",
  "reference": "ref_123"
}
```

#### 4. `verify-payment`
**Purpose**: Verify Paystack transaction and update funding status

**Input**:
```json
{
  "reference": "ref_123"
}
```

#### 5. `paystack-webhook`
**Purpose**: Handle Paystack webhook events for payment confirmations

#### 6. `process-creator-payout`
**Purpose**: Process payout to creator when application is approved

---

## Frontend Architecture

### Routing Structure

```typescript
// Public routes
/ - Landing page (Index.tsx)
/login - Login page
/register - Registration page
/opportunities - Browse opportunities
/opportunities/:id - Opportunity detail
/how-it-works - Platform explanation
/about - About page

// Protected routes (require authentication)
/dashboard - User dashboard (role-specific)
/profile - User profile
/profile-settings - Creator settings (creator only)

// Brand-only routes
/create-opportunity - Create new campaign
/edit-opportunity/:id - Edit campaign

// Creator-only routes
/opportunities/:id/apply - Apply to campaign
```

### State Management

**Server State** (TanStack Query):
- Opportunities data
- Applications data
- Analytics data
- User profile data
- Automatic caching and refetching
- Optimistic updates

**Local State** (React useState):
- Form inputs
- UI state (modals, tabs, etc.)
- File uploads

**Global State** (React Context):
- Authentication state (`AuthContext`)
- User session and role
- Auth methods (signIn, signUp, signOut)

### Key Components

#### `Navbar.tsx`
- Responsive navigation
- Role-based menu items
- User authentication status
- Mobile menu support

#### `AnalyticsDashboard.tsx`
- KPI cards (views, applications, averages)
- Line chart for views over time
- Campaign performance breakdown
- Real-time updates via Supabase Realtime
- Recharts integration

#### `OpportunityCard.tsx`
- Campaign display card
- Shows title, brand, payment rate, budget
- Tags and status indicators
- Click to view details

#### `AuthRoute.tsx`
- Protected route wrapper
- Role-based access control
- Redirects to login if not authenticated
- Supports `allowedRoles` prop

### Form Handling

**React Hook Form + Zod**:
- Type-safe form validation
- Real-time error messages
- Schema-based validation
- Example: `CreateOpportunity.tsx`

```typescript
const opportunitySchema = z.object({
  title: z.string().min(5),
  payment_rate: z.coerce.number().min(1).max(1000),
  // ...
});

const form = useForm<OpportunityFormValues>({
  resolver: zodResolver(opportunitySchema),
  defaultValues: { /* ... */ }
});
```

### File Uploads

**Supabase Storage Integration**:
- Buckets: `campaign-assets`, `application-content`
- Upload with progress tracking
- Public URL generation
- File type validation
- Size limits

---

## Payment System

### Campaign Funding (Paystack)

**Flow**:
1. Brand creates campaign
2. Optionally initiates funding
3. Redirected to Paystack checkout
4. Payment processed
5. Webhook confirms transaction
6. Campaign budget updated

**Implementation**:
- `initiateCampaignFunding()` in `opportunityService.ts`
- `fund-campaign` Edge Function
- `verify-payment` Edge Function
- `paystack-webhook` Edge Function

### Creator Payouts

**Automatic Earnings**:
- Calculated by database trigger
- Formula: `(view_count / 1000) * payment_rate`
- Capped at `cap_per_creator`
- Updated in real-time as views increase

**Payout Processing**:
- `process-creator-payout` Edge Function
- Inserts record in `creator_payouts` table
- Updates campaign stats
- Status tracking (pending/completed/failed)

---

## View Tracking & Analytics

### Automated Tracking System

**Architecture**:
```
pg_cron (every minute)
  → batch-track-views Edge Function
    → Queries 20 approved applications
    → For each application:
      → social-media-views Edge Function
        → Scrapes platform HTML
        → Returns view count
      → Updates applications.view_count
      → Triggers earnings calculation
      → Inserts view_history record
        → Triggers Realtime event
          → Frontend refetches analytics
```

### Scraping Details

**TikTok**:
- Patterns: `"viewCount":\s*(\d+)`, `"playCount":\s*(\d+)`
- Handles mobile and desktop HTML
- User-agent spoofing

**YouTube**:
- Patterns: `"viewCount":"(\d+)"`, `(\d+(?:\.\d+)?[KMB]?)\s*views`
- Supports videos and shorts
- Abbreviation parsing (1.5M → 1,500,000)

**Error Handling**:
- Exponential backoff on failures
- Max backoff: 15 minutes
- Error count tracking per application
- Detailed logging for debugging

### Real-time Updates

**Supabase Realtime**:
- Subscribe to `view_history` INSERT events
- Trigger analytics refetch on new data
- `useRealtimeViewTracking` hook
- Automatic cleanup on unmount

---

## Deployment & Configuration

### Environment Variables

**Frontend** (`.env`):
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

**Edge Functions** (Supabase Secrets):
```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
PAYSTACK_SECRET_KEY=your-paystack-key
BATCH_TRACK_VIEWS_LIMIT=20
```

### Deployment Steps

1. **Database Setup**:
```bash
# Apply migrations
supabase migration up
```

2. **Deploy Edge Functions**:
```bash
supabase functions deploy social-media-views
supabase functions deploy batch-track-views
supabase functions deploy fund-campaign
supabase functions deploy verify-payment
supabase functions deploy paystack-webhook
supabase functions deploy process-creator-payout
```

3. **Set Secrets**:
```bash
supabase secrets set PAYSTACK_SECRET_KEY=sk_test_xxx
supabase secrets set BATCH_TRACK_VIEWS_LIMIT=20
```

4. **Schedule Batch Tracking**:
```sql
SELECT cron.schedule(
  'batch-track-views-every-minute',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://your-project.supabase.co/functions/v1/batch-track-views',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'your-anon-key'
    ),
    body := '{}'::jsonb
  );
  $$
);
```

5. **Frontend Deployment**:
```bash
npm run build
# Deploy to Vercel, Netlify, or any static host
```

### Monitoring

**Edge Function Logs**:
- Supabase Dashboard → Edge Functions → Logs
- Check for scraping errors
- Monitor batch processing

**Database Queries**:
```sql
-- Check scraping status
SELECT id, platform, view_count, last_scraped_at, scrape_error_count
FROM applications
WHERE status = 'approved'
ORDER BY last_scraped_at DESC;

-- Verify earnings calculation
SELECT a.view_count, a.earned_amount, o.payment_rate, o.cap_per_creator
FROM applications a
JOIN opportunities o ON a.opportunity_id = o.id
WHERE a.status = 'approved';
```

---

## Security & Authentication

### Authentication Flow

**Supabase Auth**:
- Email/password authentication
- Email confirmation required
- Role stored in `user_metadata.role`
- Session management via cookies

**Registration** (`Register.tsx`):
```typescript
await signUp(email, password, role, {
  full_name: name,
  company: brandName // for brands
});
```

**Login** (`Login.tsx`):
```typescript
await signIn(email, password);
```

### Authorization

**Row Level Security (RLS)**:
- All tables have RLS enabled
- Policies enforce role-based access
- Service role key bypasses RLS (Edge Functions only)

**Frontend Route Protection**:
```typescript
<AuthRoute allowedRoles={['brand']}>
  <CreateOpportunity />
</AuthRoute>
```

### Data Security

**Storage Buckets**:
- Public read access for campaign assets
- Authenticated upload only
- File type validation
- Size limits enforced

**API Keys**:
- Anon key: Frontend (public)
- Service role key: Edge Functions (secret)
- Paystack keys: Edge Functions only

---

## Additional Documentation

For more specific topics, see:
- `REALTIME_TRACKING_SETUP.md` - Detailed tracking setup
- `EARNINGS_CALCULATION_EXPLANATION.md` - Payment model details
- `INSTAGRAM_REMOVAL_SUMMARY.md` - Instagram platform status
- `FIXES_SUMMARY.md` - Bug fixes and improvements
- `LATEST_FIXES.md` - Recent updates
- `CODEBASE_OVERVIEW.md` - Technical overview

---

## Development Workflow

### Local Development

```bash
# Install dependencies
npm install

# Start dev server (port 8080)
npm run dev

# Run linter
npm run lint

# Build for production
npm run build

# Preview production build
npm run preview
```

### Code Style

- **TypeScript**: Strict mode disabled for flexibility
- **ESLint**: React hooks and refresh rules
- **Prettier**: Not configured (use editor defaults)
- **Component Structure**: Functional components with hooks
- **File Naming**: PascalCase for components, camelCase for utilities

### Testing Checklist

- [ ] Brand can create campaign
- [ ] Creator can apply to campaign
- [ ] Brand can approve/reject applications
- [ ] View tracking updates automatically
- [ ] Earnings calculate correctly
- [ ] Analytics dashboard shows real data
- [ ] Payment flow works (Paystack)
- [ ] Real-time updates trigger
- [ ] Mobile responsive design
- [ ] RLS policies enforce access control

---

## Future Enhancements

### Planned Features
- Instagram support via headless browser microservice
- Proxy rotation for more resilient scraping
- Webhook notifications for creators
- Advanced analytics (engagement rate, demographics)
- Multi-platform campaigns
- Creator verification system
- Campaign templates
- Bulk application management
- Export analytics to CSV/PDF
- Mobile app (React Native)

### Technical Improvements
- Playwright for JS-rendered content
- Platform API fallback (YouTube Data API)
- Redis caching for analytics
- GraphQL API layer
- Automated testing suite
- CI/CD pipeline
- Performance monitoring
- Error tracking (Sentry)

---

## Support & Contribution

### Getting Help
- Check existing documentation files
- Review Edge Function logs
- Inspect database with SQL queries
- Test with Supabase Dashboard

### Contributing
- Follow existing code patterns
- Add TypeScript types
- Update documentation
- Test thoroughly before deployment

---

**Last Updated**: November 11, 2024
**Version**: 1.0.0
**Platform**: EyeBounty - Performance-Based Creator Marketing
