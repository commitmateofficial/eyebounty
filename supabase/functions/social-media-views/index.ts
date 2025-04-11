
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
    const { url, platform } = await req.json();
    
    if (!url) {
      return new Response(
        JSON.stringify({ error: 'URL is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    if (!platform || (platform !== 'instagram' && platform !== 'tiktok')) {
      return new Response(
        JSON.stringify({ error: 'Valid platform (instagram or tiktok) is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // For now, we'll return mock data as we don't have API keys for TikTok and Instagram
    // In a real implementation, we would use the official APIs with proper authentication
    let viewCount = 0;
    
    // Mock data based on the URL and platform
    if (platform === 'tiktok') {
      console.log(`Fetching TikTok views for URL: ${url}`);
      // Generate a random number between 10,000 and 1,000,000 for demo purposes
      viewCount = Math.floor(Math.random() * 990000) + 10000;
    } else if (platform === 'instagram') {
      console.log(`Fetching Instagram views for URL: ${url}`);
      // Generate a random number between 5,000 and 500,000 for demo purposes
      viewCount = Math.floor(Math.random() * 495000) + 5000;
    }

    // Note: In a production environment, you would:
    // 1. Use the official TikTok/Instagram APIs with proper authentication
    // 2. Parse the response from the API to extract the view count
    // 3. Handle rate limits and API errors appropriately

    return new Response(
      JSON.stringify({ views: viewCount, url, platform }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error fetching social media views:', error);
    
    return new Response(
      JSON.stringify({ error: 'Failed to fetch view count' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
