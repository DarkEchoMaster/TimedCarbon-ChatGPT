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


## TimedCarbon racing build

TimedCarbon is focused on car collecting, tuning, scheduled racing, live spectating, crew standings, and driver progression. Races award fixed in-game credits, fuel, and XP based on finishing position.

The racing experience does not include betting, wagers, staking, entry-fee pools, cash-out, crypto checkout, or real-money currency purchases. Vehicle and parts progression uses in-game balances.

Production hosting: Cloudflare Pages at `timedcarbon.com`. The Pages project is configured with a D1 binding named `DB`; gameplay profile persistence still requires a dedicated authenticated Pages Functions API before D1 is used for player data.
