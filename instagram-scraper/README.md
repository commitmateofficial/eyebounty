# Instagram Scraper Service

A lightweight headless browser microservice for scraping Instagram Reels view counts.

## Features

- Headless browser automation using Puppeteer
- API key authentication
- Optional cookie-based Instagram authentication
- Docker support for easy deployment
- Multiple scraping strategies for reliability

## Local Development

### Prerequisites
- Node.js 18+
- npm or yarn

### Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Edit `.env` and set your API key:
```
API_KEY=your-secret-api-key-here
```

4. (Optional) Add Instagram cookies for authenticated scraping:
```
INSTAGRAM_COOKIES=sessionid=YOUR_SESSION; csrftoken=YOUR_CSRF; mid=YOUR_MID;
```

5. Start the service:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## API Usage

### Health Check
```bash
GET /health
```

Response:
```json
{
  "status": "ok",
  "service": "instagram-scraper"
}
```

### Scrape Instagram Views
```bash
POST /instagram/views
Headers:
  Content-Type: application/json
  x-api-key: your-secret-api-key-here

Body:
{
  "url": "https://www.instagram.com/reel/ABC123/"
}
```

Success Response (200):
```json
{
  "views": 12345,
  "url": "https://www.instagram.com/reel/ABC123/",
  "timestamp": "2025-10-31T05:00:00.000Z"
}
```

Error Response (404):
```json
{
  "error": "View count not found",
  "url": "https://www.instagram.com/reel/ABC123/"
}
```

## Deployment

### Option 1: Render.com (Recommended)

1. Push code to GitHub
2. Go to [Render.com](https://render.com) and create a new Web Service
3. Connect your GitHub repository
4. Configure:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `API_KEY`: your-secret-key
     - `INSTAGRAM_COOKIES`: (optional) your cookies
5. Deploy!

Render will automatically use the Dockerfile for deployment.

### Option 2: Railway.app

1. Push code to GitHub
2. Go to [Railway.app](https://railway.app)
3. Create new project from GitHub repo
4. Add environment variables:
   - `API_KEY`
   - `INSTAGRAM_COOKIES` (optional)
5. Deploy!

### Option 3: Fly.io

1. Install Fly CLI: `https://fly.io/docs/hands-on/install-flyctl/`
2. Login: `fly auth login`
3. Launch app: `fly launch`
4. Set secrets:
```bash
fly secrets set API_KEY=your-secret-key
fly secrets set INSTAGRAM_COOKIES="your-cookies"
```
5. Deploy: `fly deploy`

### Option 4: Docker (Self-hosted)

Build and run:
```bash
docker build -t instagram-scraper .
docker run -p 3000:3000 \
  -e API_KEY=your-secret-key \
  -e INSTAGRAM_COOKIES="your-cookies" \
  instagram-scraper
```

## Connecting to Supabase Edge Function

Once deployed, update your Supabase Edge Function secrets:

```bash
supabase secrets set SCRAPER_BASE_URL=https://your-service.onrender.com
supabase secrets set SCRAPER_API_KEY=your-secret-api-key
```

Then redeploy your Edge Function:
```bash
supabase functions deploy social-media-views
```

## Testing

Test locally:
```bash
curl -X POST http://localhost:3000/instagram/views \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-secret-api-key" \
  -d '{"url":"https://www.instagram.com/reel/DQXAGtpDCvH/"}'
```

## Notes

- The service uses Puppeteer with Chromium in headless mode
- Each request opens a new browser instance (isolated and secure)
- Typical response time: 5-10 seconds per request
- Consider adding rate limiting for production use
- Instagram may still block requests if they detect automation patterns

## Troubleshooting

**Browser fails to launch:**
- Make sure all system dependencies are installed (see Dockerfile)
- On Linux, you may need to run with `--no-sandbox` flag

**View count not found:**
- Instagram may be showing a login wall
- Try adding valid cookies to `.env`
- The Reel may be private or age-restricted

**Timeout errors:**
- Increase timeout in `page.goto()` options
- Check your internet connection
- Instagram may be slow to respond
