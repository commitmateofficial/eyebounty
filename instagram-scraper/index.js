const express = require('express');
const puppeteer = require('puppeteer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || 'your-secret-api-key';

app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'instagram-scraper' });
});

// Instagram views endpoint
app.post('/instagram/views', async (req, res) => {
  // Verify API key
  const providedKey = req.headers['x-api-key'];
  if (providedKey !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { url } = req.body;
  
  if (!url || !url.includes('instagram.com')) {
    return res.status(400).json({ error: 'Invalid Instagram URL' });
  }

  let browser;
  try {
    console.log(`Scraping Instagram URL: ${url}`);
    
    // Launch browser with optimized settings
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920x1080'
      ]
    });

    const page = await browser.newPage();
    
    // Set realistic user agent
    await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1');
    
    // Set viewport
    await page.setViewport({ width: 390, height: 844 });

    // Optional: Set cookies if provided via env vars
    if (process.env.INSTAGRAM_COOKIES) {
      const cookies = parseCookies(process.env.INSTAGRAM_COOKIES);
      await page.setCookie(...cookies);
    }

    // Navigate to the URL
    await page.goto(url, { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });

    // Wait a bit for dynamic content to load
    await page.waitForTimeout(3000);

    // Try multiple strategies to find view count
    const viewCount = await page.evaluate(() => {
      // Strategy 1: Look for play count in meta tags
      const metaViews = document.querySelector('meta[property="og:description"]');
      if (metaViews) {
        const match = metaViews.content.match(/([\d,]+)\s+(?:plays|views)/i);
        if (match) {
          return parseInt(match[1].replace(/,/g, ''));
        }
      }

      // Strategy 2: Look for view count in visible text
      const viewElements = Array.from(document.querySelectorAll('span, div')).filter(el => {
        const text = el.textContent || '';
        return /^\d+[\d,]*\s+(?:plays|views)$/i.test(text.trim());
      });
      
      if (viewElements.length > 0) {
        const text = viewElements[0].textContent.trim();
        const match = text.match(/([\d,]+)/);
        if (match) {
          return parseInt(match[1].replace(/,/g, ''));
        }
      }

      // Strategy 3: Look in all script tags for play_count
      const scripts = Array.from(document.querySelectorAll('script'));
      for (const script of scripts) {
        const content = script.textContent || '';
        if (content.includes('play_count') || content.includes('video_view_count')) {
          // Try to extract play_count value
          const playMatch = content.match(/"play_count["\s:]+(\d+)/);
          if (playMatch) return parseInt(playMatch[1]);
          
          const viewMatch = content.match(/"video_view_count["\s:]+(\d+)/);
          if (viewMatch) return parseInt(viewMatch[1]);
        }
      }

      return null;
    });

    await browser.close();

    if (viewCount && viewCount > 0) {
      console.log(`Successfully scraped ${viewCount} views`);
      return res.json({ 
        views: viewCount, 
        url,
        timestamp: new Date().toISOString()
      });
    } else {
      console.log('Could not find view count');
      return res.status(404).json({ 
        error: 'View count not found',
        url 
      });
    }

  } catch (error) {
    console.error('Scraping error:', error);
    if (browser) await browser.close();
    return res.status(500).json({ 
      error: 'Failed to scrape Instagram',
      message: error.message 
    });
  }
});

// Helper function to parse cookie string
function parseCookies(cookieString) {
  return cookieString.split(';').map(cookie => {
    const [name, value] = cookie.trim().split('=');
    return {
      name: name.trim(),
      value: value.trim(),
      domain: '.instagram.com'
    };
  });
}

app.listen(PORT, () => {
  console.log(`Instagram scraper service running on port ${PORT}`);
  console.log(`API Key configured: ${API_KEY ? 'Yes' : 'No'}`);
});
