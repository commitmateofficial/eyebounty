import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.8'

// Define CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Build Instagram headers, optionally including session cookies from env vars
function instagramHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'Referer': 'https://www.instagram.com/',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'same-origin',
    'X-IG-App-ID': '936619743392459',
    'X-Requested-With': 'XMLHttpRequest'
  };
  const cookies = Deno.env.get('INSTAGRAM_COOKIES') || '';
  const session = Deno.env.get('INSTAGRAM_SESSIONID') || '';
  const csrfEnv = Deno.env.get('INSTAGRAM_CSRFTOKEN') || '';
  let cookieHeader = cookies.trim();
  if (!cookieHeader && session) {
    cookieHeader = session.startsWith('sessionid=') ? session : `sessionid=${session}`;
  }
  if (cookieHeader) {
    headers['Cookie'] = cookieHeader;
    // Try to derive CSRF token from cookie string if present
    const m = cookieHeader.match(/(?:^|;\s*)csrftoken=([^;]+)/i);
    const csrf = m?.[1] || '';
    if (csrf) headers['X-CSRFToken'] = csrf;
  }
  if (csrfEnv && !headers['X-CSRFToken']) headers['X-CSRFToken'] = csrfEnv;
  return headers;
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

    if (!platform || !['tiktok', 'youtube', 'facebook'].includes(platform)) {
      return new Response(
        JSON.stringify({ error: 'Valid platform (tiktok, youtube, or facebook) is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    let viewCount = 0;
    let method = 'unknown';
    
    try {
      if (platform === 'youtube') {
        console.log(`Fetching YouTube views for URL: ${url}`);
        const result = await fetchYouTubeViews(url);
        viewCount = result.views;
        method = result.method;
      } else if (platform === 'tiktok') {
        console.log(`Fetching TikTok views for URL: ${url}`);
        const result = await fetchTikTokViews(url);
        viewCount = result.views;
        method = result.method;
      } else if (platform === 'facebook') {
        console.log(`Fetching Facebook views for URL: ${url}`);
        const result = await fetchFacebookViews(url);
        viewCount = result.views;
        method = result.method;
      }
    } catch (error) {
      console.error(`Error fetching ${platform} views:`, error);
      return new Response(
        JSON.stringify({ error: `Unable to fetch ${platform} views` }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 502 }
      );
    }

    return new Response(
      JSON.stringify({ 
        views: viewCount, 
        url, 
        platform,
        method,
        timestamp: new Date().toISOString()
      }),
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

// YouTube view fetching using YouTube Data API v3
async function fetchYouTubeViews(url: string): Promise<{ views: number; method: string }> {
  // Extract video ID from various YouTube URL formats
  const videoId = extractYouTubeVideoId(url);
  if (!videoId) {
    throw new Error('Invalid YouTube URL');
  }

  // Web scraping only (no API dependency)
  try {
    const response = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });

    if (response.ok) {
      const html = await response.text();
      
      // Look for view count in various YouTube page formats (including Shorts)
      const viewPatterns = [
        // Standard JSON formats
        /"viewCount":\s*"(\d+)"/,
        /"viewCount":"(\d+)"/,
        // Simple text formats
        /(\d+(?:,\d+)*)\s+views/i,
        /"simpleText":"([\d,]+)\s+views"/i,
        // Nested JSON structures
        /"viewCount":\{"simpleText":"([\d,]+) views"\}/i,
        /"shortViewCountText":\{"accessibility":\{"accessibilityData":\{"label":"([\d,]+) views"\}\}/i,
        /"shortViewCountText":\{"simpleText":"([\d,]+) views"\}/i,
        // Shorts-specific patterns
        /"viewCountText":\{"simpleText":"([\d,]+) views"\}/i,
        /"videoViewCountRenderer":\{"viewCount":\{"simpleText":"([\d,]+) views"\}/i,
        // Abbreviated formats (1.2M, 500K, etc)
        /"viewCount":\{"simpleText":"([\d.]+[KMB])\s+views"\}/i,
        /"shortViewCountText":\{"simpleText":"([\d.]+[KMB])\s+views"\}/i,
        /(\d+\.?\d*[KMB])\s+views/i
      ];

      for (const pattern of viewPatterns) {
        const match = html.match(pattern);
        if (match) {
          let viewCountStr = match[1].replace(/,/g, '');
          
          // Handle abbreviated numbers (K, M, B)
          if (/[KMB]/.test(viewCountStr)) {
            const number = parseFloat(viewCountStr);
            if (viewCountStr.includes('K')) {
              viewCountStr = (number * 1000).toString();
            } else if (viewCountStr.includes('M')) {
              viewCountStr = (number * 1000000).toString();
            } else if (viewCountStr.includes('B')) {
              viewCountStr = (number * 1000000000).toString();
            }
          }
          
          const viewCount = parseInt(viewCountStr);
          if (!isNaN(viewCount) && viewCount > 0) {
            console.log(`YouTube: Found ${viewCount} views using pattern: ${pattern}`);
            return { views: viewCount, method: 'youtube_scraping' };
          }
        }
      }
    }
  } catch (error) {
    console.error('YouTube scraping error:', error);
  }

  throw new Error('Unable to fetch YouTube views');
}

// TikTok view fetching
async function fetchTikTokViews(url: string): Promise<{ views: number; method: string }> {
  try {
    // TikTok web scraping approach
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (response.ok) {
      const html = await response.text();
      
      // Look for view count patterns in TikTok HTML
      const viewPatterns = [
        /"playCount":(\d+)/,
        /"viewCount":(\d+)/,
        /data-e2e="video-views">([0-9.]+[KMB]?)</,
        /"stats":\{"diggCount":\d+,"shareCount":\d+,"commentCount":\d+,"playCount":(\d+)/
      ];

      for (const pattern of viewPatterns) {
        const match = html.match(pattern);
        if (match) {
          let viewCount = match[1];
          
          // Handle abbreviated numbers (K, M, B)
          if (typeof viewCount === 'string' && /[KMB]/.test(viewCount)) {
            const number = parseFloat(viewCount);
            if (viewCount.includes('K')) {
              viewCount = (number * 1000).toString();
            } else if (viewCount.includes('M')) {
              viewCount = (number * 1000000).toString();
            } else if (viewCount.includes('B')) {
              viewCount = (number * 1000000000).toString();
            }
          }
          
          const parsedViews = parseInt(viewCount.toString());
          if (!isNaN(parsedViews)) {
            return { views: parsedViews, method: 'tiktok_scraping' };
          }
        }
      }
    }
  } catch (error) {
    console.error('TikTok scraping error:', error);
  }

  throw new Error('Unable to fetch TikTok views');
}

// Facebook Reels / video view fetching (best-effort scraping)
async function fetchFacebookViews(url: string): Promise<{ views: number; method: string }> {
  try {
    // Normalize to web URL; many mobile/app links redirect correctly
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    };

    const response = await fetch(url, { headers });

    if (!response.ok) {
      console.log('Facebook: non-OK status', response.status);
      throw new Error('Facebook responded with non-OK status');
    }

    const html = await response.text();

    // Common patterns for Reels / videos view counts
    const patterns = [
      // JSON-like patterns
      /"video_view_count":(\d+)/i,
      /"playCount":(\d+)/i,
      /"viewCount":(\d+)/i,
      // Text patterns like "123,456 Views" or "1.2K views"
      /([\d,.]+)\s+Views?/i,
      /([\d,.]+)\s+views?/i,
      /([\d.]+[KMB])\s+Views?/i,
      /([\d.]+[KMB])\s+views?/i,
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (!match) continue;

      let raw = match[1].toString().replace(/,/g, '');

      // Handle abbreviations like 1.2K / 3.4M / 1B
      if (/[KMB]/i.test(raw)) {
        const n = parseFloat(raw);
        if (raw.toUpperCase().includes('K')) raw = String(n * 1_000);
        else if (raw.toUpperCase().includes('M')) raw = String(n * 1_000_000);
        else if (raw.toUpperCase().includes('B')) raw = String(n * 1_000_000_000);
      }

      const views = parseInt(raw, 10);
      if (!Number.isNaN(views) && views >= 0) {
        console.log(`Facebook: Found ${views} views using pattern ${pattern}`);
        return { views, method: 'facebook_scraping' };
      }
    }

    throw new Error('No Facebook view count patterns matched');
  } catch (error) {
    console.error('Facebook scraping error:', error);
    throw new Error('Unable to fetch Facebook views');
  }
}

// Instagram view fetching (including Reels)
async function fetchInstagramViews(url: string): Promise<{ views: number; method: string }> {
  const diagnostics: string[] = [];
  diagnostics.push(`Starting Instagram scrape for: ${url}`);
  
  try {
    const sanitizedUrl = sanitizeInstagramUrl(url);
    diagnostics.push(`Sanitized URL: ${sanitizedUrl}`);
    
    // Try Instagram oEmbed API first (public, no auth needed)
    try {
      const oembedUrl = `https://graph.facebook.com/v12.0/instagram_oembed?url=${encodeURIComponent(sanitizedUrl)}&access_token=`;
      // Try without access token first (sometimes works for public posts)
      const oembedSimple = `https://api.instagram.com/oembed/?url=${encodeURIComponent(sanitizedUrl)}`;
      
      for (const endpoint of [oembedSimple, oembedUrl]) {
        try {
          const oRes = await fetch(endpoint);
          if (oRes.ok) {
            const oData = await oRes.json();
            diagnostics.push(`oEmbed response: ${JSON.stringify(oData).substring(0, 200)}`);
            // oEmbed doesn't return view counts, but we can try to extract from thumbnail or other fields
            // This is mainly to confirm the post is accessible
            if (oData && oData.thumbnail_url) {
              diagnostics.push('oEmbed confirmed post is public');
            }
          }
        } catch (e) {
          diagnostics.push(`oEmbed ${endpoint.includes('api.instagram') ? 'simple' : 'graph'} failed`);
        }
      }
    } catch (e) {
      diagnostics.push(`oEmbed error: ${e}`);
    }
    
    // Instagram web scraping approach with realistic headers
    const headers = instagramHeaders();
    diagnostics.push(`Cookie present: ${!!headers['Cookie']}, CSRF: ${!!headers['X-CSRFToken']}`);
    
    const response = await fetch(sanitizedUrl, { headers });
    diagnostics.push(`Response status: ${response.status}`);

    if (response.ok) {
      const html = await response.text();
      diagnostics.push(`HTML length: ${html.length} chars`);
      
      // First, try to extract embedded JSON data from ALL script tags
      const scriptMatches = html.matchAll(/<script[^>]*>([^<]*(?:play_count|video_view_count)[^<]*)<\/script>/gi);
      let scriptCount = 0;
      for (const match of scriptMatches) {
        scriptCount++;
        try {
          const scriptContent = match[1].trim();
          // Try to extract JSON from various formats
          let jsonData = null;
          
          // Format 1: Direct JSON
          if (scriptContent.startsWith('{') || scriptContent.startsWith('[')) {
            jsonData = JSON.parse(scriptContent);
          }
          // Format 2: window._sharedData = {...}
          else if (scriptContent.includes('window._sharedData')) {
            const jsonMatch = scriptContent.match(/window\._sharedData\s*=\s*({.+?});?\s*$/s);
            if (jsonMatch) jsonData = JSON.parse(jsonMatch[1]);
          }
          // Format 3: Other window assignments
          else if (scriptContent.includes('=')) {
            const jsonMatch = scriptContent.match(/=\s*({.+?});?\s*$/s);
            if (jsonMatch) jsonData = JSON.parse(jsonMatch[1]);
          }
          
          if (jsonData) {
            diagnostics.push(`Parsing script tag ${scriptCount}`);
            
            // Navigate through the nested structure to find play_count
            const searchForPlayCount = (obj: any, depth = 0): number | null => {
              if (depth > 15) return null;
              if (obj && typeof obj === 'object') {
                if (obj.play_count && typeof obj.play_count === 'number') return obj.play_count;
                if (obj.video_view_count && typeof obj.video_view_count === 'number') return obj.video_view_count;
                for (const key in obj) {
                  const result = searchForPlayCount(obj[key], depth + 1);
                  if (result) return result;
                }
              }
              return null;
            };
            
            const views = searchForPlayCount(jsonData);
            if (views && views > 0) {
              diagnostics.push(`Found ${views} views in script tag ${scriptCount}`);
              return { views, method: 'instagram_embedded_json' };
            }
          }
        } catch (e) {
          // Continue to next script tag
        }
      }
      diagnostics.push(`Checked ${scriptCount} script tags with play_count/video_view_count`);
      
      // Look for view count patterns in Instagram HTML (posts and reels)
      const viewPatterns = [
        // Reels-specific JSON patterns (most common for reels)
        /"clips_metadata"[^}]*"play_count":(\d+)/,
        /"reels_media"[^}]*"play_count":(\d+)/,
        /"clips"[^}]*"play_count":(\d+)/,
        
        // Standard video view count patterns
        /"video_view_count":(\d+)/,
        /"play_count":(\d+)/,
        /"view_count":(\d+)/,
        
        // GraphQL/API response patterns
        /"edge_media_to_caption"[^}]*"video_view_count":(\d+)/,
        /"shortcode_media"[^}]*"video_view_count":(\d+)/,
        /"xdt_api__v1__media__shortcode__web_info"[^}]*"play_count":(\d+)/,
        
        // Embedded JSON in script tags
        /<script[^>]*>window\._sharedData\s*=\s*({.*?})<\/script>/,
        
        // Edge cases and fallbacks
        /"EdgeMediaPreviewLike":\{"count":(\d+)/,
        /"edge_media_preview_like":\{"count":(\d+)/,
        /"edge_liked_by":\{"count":(\d+)/,
        
        // Text patterns (with abbreviations)
        /([0-9,]+)\s+plays/i,
        /([0-9,]+)\s+views/i,
        /([\d.]+[KMB])\s+plays/i,
        /([\d.]+[KMB])\s+views/i,
        
        // Meta tags and structured data
        /property="og:description"\s+content="([\d,]+)\s+(?:plays|views)/i,
        /name="description"\s+content="([\d,]+)\s+(?:plays|views)/i,
        /content="([\d,]+)\s+(?:plays|views)"/i
      ];

      for (const pattern of viewPatterns) {
        const match = html.match(pattern);
        if (match) {
          // Special handling for sharedData JSON
          if (pattern.source.includes('_sharedData')) {
            try {
              const jsonData = JSON.parse(match[1]);
              const media = jsonData?.entry_data?.PostPage?.[0]?.graphql?.shortcode_media;
              if (media?.video_view_count) {
                console.log(`Instagram: Found ${media.video_view_count} views in _sharedData`);
                return { views: media.video_view_count, method: 'instagram_scraping' };
              }
              if (media?.edge_media_to_caption?.edges?.[0]?.node?.video_view_count) {
                const count = media.edge_media_to_caption.edges[0].node.video_view_count;
                console.log(`Instagram: Found ${count} views in edge_media_to_caption`);
                return { views: count, method: 'instagram_scraping' };
              }
            } catch (e) {
              console.log('Failed to parse _sharedData JSON');
              continue;
            }
          }
          
          let viewCountStr = match[1].replace(/,/g, '');
          
          // Handle abbreviated numbers (K, M, B)
          if (/[KMB]/.test(viewCountStr)) {
            const number = parseFloat(viewCountStr);
            if (viewCountStr.includes('K')) {
              viewCountStr = (number * 1000).toString();
            } else if (viewCountStr.includes('M')) {
              viewCountStr = (number * 1000000).toString();
            } else if (viewCountStr.includes('B')) {
              viewCountStr = (number * 1000000000).toString();
            }
          }
          
          const viewCount = parseInt(viewCountStr);
          if (!isNaN(viewCount) && viewCount > 0) {
            console.log(`Instagram: Found ${viewCount} views using pattern: ${pattern.source.substring(0, 50)}...`);
            return { views: viewCount, method: 'instagram_scraping' };
          }
        }
      }

      // Fallback 1: Try official web_info API (requires cookies)
      const shortcodeInfo = extractInstagramShortcode(sanitizedUrl);
      if (shortcodeInfo) {
        diagnostics.push(`Shortcode: ${shortcodeInfo.shortcode}, type: ${shortcodeInfo.typeSlug}`);
        const apiViews = await fetchInstagramWebInfo(shortcodeInfo.shortcode);
        if (apiViews && apiViews > 0) {
          return { views: apiViews, method: 'instagram_web_info' };
        }
        diagnostics.push('web_info API: no views');

        // Fallback 2: Try embed endpoint using shortcode
        const embedViews = await fetchInstagramEmbed(shortcodeInfo.shortcode, shortcodeInfo.typeSlug);
        if (embedViews && embedViews > 0) {
          return { views: embedViews, method: 'instagram_embed' };
        }
        diagnostics.push('embed: no views');

        // Fallback 3: Try legacy JSON endpoint with __a=1 & __d=dis
        const jsonViews = await fetchInstagramJSONA(shortcodeInfo.shortcode, shortcodeInfo.typeSlug);
        if (jsonViews && jsonViews > 0) {
          return { views: jsonViews, method: 'instagram_json_a' };
        }
        diagnostics.push('JSON __a=1: no views');
      } else {
        diagnostics.push('Could not extract shortcode');
      }

      // Log what we found in the HTML for debugging
      const playCountIdx = html.indexOf('play_count');
      const videoViewIdx = html.indexOf('video_view_count');
      diagnostics.push(`play_count in HTML: ${playCountIdx >= 0}, video_view_count: ${videoViewIdx >= 0}`);
      
      // If play_count exists but wasn't matched, log a sample
      if (playCountIdx >= 0) {
        const sample = html.substring(Math.max(0, playCountIdx - 50), playCountIdx + 100);
        diagnostics.push(`Sample around play_count: ${sample.replace(/\s+/g, ' ')}`);
      }
    } else {
      diagnostics.push(`Non-OK status: ${response.status}`);
    }

    // Fallback: try mobile site which sometimes exposes counts more reliably
    diagnostics.push('Trying mobile site');
    try {
      const mUrl = sanitizedUrl.replace('://www.instagram.com/', '://m.instagram.com/');
      const mRes = await fetch(mUrl, { headers: instagramHeaders() });
      diagnostics.push(`Mobile status: ${mRes.status}`);
      if (mRes.ok) {
        const mHtml = await mRes.text();
        const mPatterns = [
          /"video_view_count":(\d+)/,
          /"play_count":(\d+)/,
          /([\d,]+)\s+(?:plays|views)/i,
          /([\d.]+[KMB])\s+(?:plays|views)/i
        ];
        for (const p of mPatterns) {
          const mm = mHtml.match(p);
          if (mm) {
            let s = mm[1].replace(/,/g, '');
            if (/[KMB]/i.test(s)) {
              const n = parseFloat(s);
              if (s.toUpperCase().includes('K')) s = String(n * 1_000);
              else if (s.toUpperCase().includes('M')) s = String(n * 1_000_000);
              else if (s.toUpperCase().includes('B')) s = String(n * 1_000_000_000);
            }
            const v = parseInt(s);
            if (!Number.isNaN(v) && v > 0) {
              return { views: v, method: 'instagram_mobile' };
            }
          }
        }
        diagnostics.push('Mobile: no views');
      }
    } catch (e) {
      diagnostics.push(`Mobile error: ${e}`);
    }

    // Final fallback: External headless scraper if configured
    const externalViews = await fetchExternalInstagramViews(url);
    if (externalViews && externalViews > 0) {
      return { views: externalViews, method: 'instagram_external' };
    }
    diagnostics.push('External scraper: not configured or no views');
  } catch (error) {
    diagnostics.push(`Exception: ${error}`);
  }

  // If we got here, Instagram is blocking all scraping attempts
  // Return a helpful error with suggestion
  throw new Error(`Unable to fetch Instagram views. Instagram is blocking automated access even with cookies. Consider: 1) Using a headless browser service, 2) Manually entering view counts, or 3) Using Instagram's official API. Diagnostics: ${diagnostics.join(' | ')}`);
}

// Extract YouTube video ID from various URL formats
function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

// Extract Instagram shortcode and type (reel/p/tv) from URL
function extractInstagramShortcode(url: string): { shortcode: string; typeSlug: 'reel' | 'p' | 'tv' } | null {
  try {
    const m = url.match(/instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (m) {
      const typeSlug = m[1].toLowerCase() as 'reel' | 'p' | 'tv';
      const shortcode = m[2];
      return { shortcode, typeSlug };
    }
  } catch (_) {}
  return null;
}

// Normalize/sanitize Instagram URLs: remove query/fragment and ensure trailing slash
function sanitizeInstagramUrl(url: string): string {
  try {
    const u = new URL(url);
    u.search = '';
    u.hash = '';
    if (!u.pathname.endsWith('/')) {
      u.pathname = u.pathname + '/';
    }
    return u.toString();
  } catch {
    // Fallback: strip after '?' or '#', and enforce trailing slash
    const base = url.split('#')[0].split('?')[0];
    return /\/$/.test(base) ? base : base + '/';
  }
}

// Fallback: fetch Instagram embed page and parse plays/views
async function fetchInstagramEmbed(shortcode: string, typeSlug: 'reel' | 'p' | 'tv'): Promise<number | null> {
  const embedUrls = [
    `https://www.instagram.com/${typeSlug}/${shortcode}/embed/`,
    `https://www.instagram.com/${typeSlug}/${shortcode}/embed/captioned/`,
  ];
  for (const u of embedUrls) {
    try {
      const res = await fetch(u, { headers: instagramHeaders() });
      if (!res.ok) continue;
      const html = await res.text();
      const patterns = [
        /([\d,]+)\s+(?:plays|views)/i,
        /property="og:description"\s+content="([\d,]+)\s+(?:plays|views)/i,
        /name="description"\s+content="([\d,]+)\s+(?:plays|views)/i,
        /content="([\d,]+)\s+(?:plays|views)"/i,
        /([\d.]+[KMB])\s+(?:plays|views)/i
      ];
      for (const p of patterns) {
        const m = html.match(p);
        if (m) {
          let s = m[1].replace(/,/g, '');
          if (/[KMB]/i.test(s)) {
            const n = parseFloat(s);
            if (s.toUpperCase().includes('K')) s = String(n * 1_000);
            else if (s.toUpperCase().includes('M')) s = String(n * 1_000_000);
            else if (s.toUpperCase().includes('B')) s = String(n * 1_000_000_000);
          }
          const v = parseInt(s);
          if (!Number.isNaN(v) && v > 0) return v;
        }
      }
    } catch (_) {
      // continue
    }
  }
  return null;
}

// Fallback: legacy JSON endpoint (__a=1) parse paths for play_count/video_view_count
async function fetchInstagramJSONA(shortcode: string, typeSlug: 'reel' | 'p' | 'tv'): Promise<number | null> {
  const url = `https://www.instagram.com/${typeSlug}/${shortcode}/?__a=1&__d=dis`;
  try {
    const res = await fetch(url, { headers: instagramHeaders() });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data) return null;

    // Try multiple locations commonly observed
    const candidates: any[] = [
      data?.graphql?.shortcode_media,
      data?.items?.[0],
      data?.xdt_api__v1__media__shortcode__web_info?.items?.[0],
    ].filter(Boolean);

    for (const node of candidates) {
      const maybe = node?.video_view_count ?? node?.play_count ?? node?.view_count ?? node?.media?.play_count;
      if (typeof maybe === 'number' && maybe > 0) return maybe;
    }
  } catch (_) {
    // ignore
  }
  return null;
}

// Try official web_info API using cookies to retrieve play_count for a shortcode
async function fetchInstagramWebInfo(shortcode: string): Promise<number | null> {
  const candidates = [
    `https://www.instagram.com/api/v1/media/shortcode/${shortcode}/`,
    `https://www.instagram.com/api/v1/media/shortcode_web_info/?shortcode=${shortcode}`
  ];
  for (const url of candidates) {
    try {
      console.log(`Instagram: Trying web_info API: ${url}`);
      const res = await fetch(url, { headers: { ...instagramHeaders(), 'Accept': 'application/json' } });
      console.log(`Instagram: web_info API response status: ${res.status}`);
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      if (!data) {
        console.log('Instagram: web_info API returned invalid JSON');
        continue;
      }
      console.log(`Instagram: web_info API response keys: ${Object.keys(data).join(', ')}`);
      const node = data?.items?.[0] ?? data?.data?.xdt_api__v1__media__shortcode__web_info?.items?.[0] ?? data?.media ?? data;
      const v = node?.play_count ?? node?.video_view_count ?? node?.view_count;
      console.log(`Instagram: web_info extracted value: ${v}`);
      if (typeof v === 'number' && v > 0) return v;
    } catch (e) {
      console.log(`Instagram: web_info API error for ${url}:`, e);
    }
  }
  return null;
}

// Final fallback: call external headless scraper if available
async function fetchExternalInstagramViews(originalUrl: string): Promise<number | null> {
  const base = Deno.env.get('SCRAPER_BASE_URL');
  if (!base) return null;
  const apiKey = Deno.env.get('SCRAPER_API_KEY') || '';
  const target = `${base.replace(/\/$/, '')}/instagram/views`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(target, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'x-api-key': apiKey } : {})
      },
      body: JSON.stringify({ url: originalUrl }),
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    const v = data?.views ?? data?.play_count ?? data?.video_view_count;
    if (typeof v === 'number' && v > 0) return v;
    if (typeof v === 'string') {
      const n = parseInt(String(v).replace(/,/g, ''));
      return Number.isNaN(n) ? null : n;
    }
    return null;
  } catch (e) {
    console.log('External Instagram scraper error:', e);
    clearTimeout(timeout);
    return null;
  }
}