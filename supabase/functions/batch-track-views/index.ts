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

    console.log('Starting batch view tracking...', { opportunityId, applicationId });

    let query = supabase
      .from('applications')
      .select('id, social_media_link, platform, view_count, opportunity_id')
      .eq('status', 'approved')
      .not('social_media_link', 'is', null);

    // Filter by specific opportunity or application if provided
    if (opportunityId) {
      query = query.eq('opportunity_id', opportunityId);
    }
    if (applicationId) {
      query = query.eq('id', applicationId);
    }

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
        
        // Map youtube to tiktok for the social media views function
        const platform = app.platform === 'youtube' ? 'tiktok' : app.platform;
        const supportedPlatforms = ['tiktok', 'instagram'];
        
        if (!supportedPlatforms.includes(platform)) {
          console.log(`Skipping unsupported platform: ${app.platform}`);
          continue;
        }

        // Call the social-media-views function
        const { data: viewData, error: viewError } = await supabase.functions.invoke('social-media-views', {
          body: { url: app.social_media_link, platform }
        });

        if (viewError) {
          console.error(`Error fetching views for application ${app.id}:`, viewError);
          errors.push(`Failed to fetch views for application ${app.id}: ${viewError.message}`);
          continue;
        }

        const newViewCount = viewData?.views || 0;
        console.log(`Application ${app.id}: Old views: ${app.view_count}, New views: ${newViewCount}`);

        // Only update if view count has changed and is greater than 0
        if (newViewCount > 0 && newViewCount !== app.view_count) {
          const { error: updateError } = await supabase
            .from('applications')
            .update({ view_count: newViewCount })
            .eq('id', app.id);

          if (updateError) {
            console.error(`Error updating view count for application ${app.id}:`, updateError);
            errors.push(`Failed to update views for application ${app.id}: ${updateError.message}`);
          } else {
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

        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Error processing application ${app.id}:`, error);
        errors.push(`Failed to process application ${app.id}: ${error.message}`);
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
        message: error.message 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});