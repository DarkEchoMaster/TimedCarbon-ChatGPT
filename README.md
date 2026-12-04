<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/00b32082-2af9-42cf-b7c0-d0c8f80bb03c

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Cloudflare Pages deployment

This application is deployed on Cloudflare Pages. Player save data is synchronized through the Pages Functions API to the `timedcarbon-production` D1 database. The D1 binding is configured as `DB` in `wrangler.toml`.
