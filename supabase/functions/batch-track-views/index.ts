import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.8'

// Define CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Handle CORS preflight requests
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { opportunityId, applicationId } = await req.json().catch(() => ({}));
    const batchSize = Number(Deno.env.get('BATCH_TRACK_VIEWS_LIMIT') || 20);
    const nowIso = new Date().toISOString();

    console.log('Starting batch view tracking...', { opportunityId, applicationId });

    let query = supabase
      .from('applications')
      .select('id, social_media_link, platform, view_count, opportunity_id, last_scraped_at, next_scrape_after, scrape_error_count')
      .eq('status', 'approved')
      .not('social_media_link', 'is', null);

    // Filter by specific opportunity or application if provided
    if (opportunityId) {
      query = query.eq('opportunity_id', opportunityId);
    }
    if (applicationId) {
      query = query.eq('id', applicationId);
    }
    // Only pick those due to scrape, order by oldest scraped first, and limit
    query = query
      .or(`next_scrape_after.is.null,next_scrape_after.lte.${nowIso}`)
      .order('last_scraped_at', { ascending: true, nullsFirst: true })
      .limit(batchSize);

    const { data: applications, error } = await query;
    
    if (error) {
      console.error('Error fetching approved applications:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch applications' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    if (!applications || applications.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No approved applications with social media links found',
          updatedCount: 0 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${applications.length} applications to track`);

    const results = [];
    const errors: string[] = [];

    // Process applications in batches to avoid overwhelming the social media APIs
    for (const app of applications) {
      try {
        console.log(`Processing application ${app.id} - Platform: ${app.platform}, URL: ${app.social_media_link}`);

        const platform = (app.platform || '').toLowerCase();
        const supportedPlatforms = ['tiktok', 'instagram', 'youtube'];

        if (!supportedPlatforms.includes(platform)) {
          console.log(`Skipping unsupported platform: ${app.platform}`);
          await scheduleNext(app.id, supabase, app.scrape_error_count || 0);
          continue;
        }

        // Call the social-media-views function
        const { data: viewData, error: viewError } = await supabase.functions.invoke('social-media-views', {
          body: { url: app.social_media_link, platform }
        });

        if (viewError) {
          console.error(`Error fetching views for application ${app.id}:`, viewError);
          errors.push(`Failed to fetch views for application ${app.id}: ${viewError.message}`);
          await scheduleNext(app.id, supabase, (app.scrape_error_count || 0) + 1, true);
          continue;
        }

        const newViewCount = Number(viewData?.views || 0);
        console.log(`Application ${app.id}: Old views: ${app.view_count}, New views: ${newViewCount}`);

        // Only update if view count has changed and is greater than 0
        let updated = false;
        if (newViewCount >= 0 && newViewCount !== app.view_count) {
          const { error: updateError } = await supabase
            .from('applications')
            .update({ view_count: newViewCount })
            .eq('id', app.id);

          if (updateError) {
            console.error(`Error updating view count for application ${app.id}:`, updateError);
            errors.push(`Failed to update views for application ${app.id}: ${updateError.message}`);
          } else {
            updated = true;
            results.push({ 
              id: app.id, 
              opportunity_id: app.opportunity_id,
              oldViews: app.view_count, 
              newViews: newViewCount,
              platform: app.platform
            });
            console.log(`Successfully updated application ${app.id} with ${newViewCount} views`);
          }
        }

        // Schedule next scrape with base 60–120s jitter if success, exponential backoff if errors
        await scheduleNext(app.id, supabase, 0, false, updated);

        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Error processing application ${app.id}:`, error);
        // On unexpected error, back off this application
        errors.push(`Failed to process application ${app.id}: ${error instanceof Error ? error.message : 'unknown error'}`);
        await scheduleNext(app.id, supabase, (app.scrape_error_count || 0) + 1, true);
      }
    }

    const responseData = {
      success: true,
      updatedCount: results.length,
      totalProcessed: applications.length,
      results,
      errors: errors.length > 0 ? errors : undefined
    };

    console.log('Batch tracking completed:', responseData);

    return new Response(
      JSON.stringify(responseData),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in batch-track-views function:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'Internal server error',
        message: (error as Error).message 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

// Helper: schedule next scrape and update metadata
async function scheduleNext(
  applicationId: string,
  supabase: ReturnType<typeof createClient>,
  errorCount = 0,
  isError = false,
  wasUpdated = false
) {
  const now = new Date();
  let nextAfter: Date;
  if (isError) {
    const minutes = Math.min(15, Math.pow(2, Math.max(1, errorCount))); // 2,4,8,15...
    nextAfter = new Date(now.getTime() + minutes * 60 * 1000);
  } else {
    // Base 60–120 seconds with jitter; if updated, bias a bit shorter
    const base = wasUpdated ? 60 : 90;
    const jitter = 30; // +/- 30s
    const seconds = base + Math.floor((Math.random() * 2 - 1) * jitter); // ~60-120s
    nextAfter = new Date(now.getTime() + Math.max(60, seconds) * 1000);
  }

  const updates: any = {
    last_scraped_at: now.toISOString(),
    next_scrape_after: nextAfter.toISOString(),
    scrape_error_count: Math.max(0, isError ? errorCount : 0),
  };

  const { error: metaErr } = await supabase
    .from('applications')
    .update(updates)
    .eq('id', applicationId);

  if (metaErr) {
    console.error(`Error updating scrape metadata for ${applicationId}:`, metaErr);
  }
}