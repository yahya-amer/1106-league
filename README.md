# 1106 League

A private Premier League prediction game for Yahya, Youssef, Aley and Ahmed. Points only, no money.

## Put it on Vercel

1. **Upload the code.** Either push this folder to a private GitHub repository and import it at vercel.com/new, or run `npx vercel` inside the folder on a computer. The first page will say no database is connected. That's expected.
2. **Add the database.** In the Vercel project, open **Storage**, choose **Upstash for Redis**, create one on the free plan and connect it to the project.
3. **Add a family code.** In **Settings > Environment Variables**, add `FAMILY_CODE` with any word you like. Each cousin types it once, when choosing a PIN. Without it, anyone who finds the link could claim an unused name.
4. **Real bookmaker odds (optional).** Get a free key at the-odds-api.com and add it as `ODDS_API_KEY`. Without it, the game works out its own odds from this season's results.
5. **Redeploy** so the new settings take effect, then send your cousins the link. On a phone, "Add to Home Screen" makes it open like an app.

## Good to know

- **Change the look** in `app/tokens.css` (colours, type, spacing, corners) and the shared pieces in `components/ui.tsx`.
- **Club crests:** add files you have the right to use as `public/crests/ARS.svg`, `CHE.svg` and so on, then list those codes in `components/clubs.tsx`. Other clubs keep their colours.
- **Change the rules** in `lib/config.ts`: starting points, weekly points, smallest stake, undo time and the bookmaker's edge.
- **Forgotten PIN:** in the Upstash data browser, open the `pins` key and delete that cousin's row. They can then choose a new one with the family code.
- **Results** come from the Fantasy Premier League feed. It's free and needs no key, but it's unofficial and could change. If it stops answering, the game keeps the last copy it had.
- **New season:** wallets and bets start fresh by themselves when the new fixtures appear.

## Try it on your computer

`npm install`, then `npm run dev`. Without a database it forgets everything when you stop it. `npm test` checks the scoring rules. `dev/mock-feeds.mjs` has pretend fixtures for working offline.
