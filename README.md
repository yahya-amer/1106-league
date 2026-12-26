# 1106 League

A private Premier League score prediction game for Yahya, Youssef, Aley and Ahmed. Predict every score, pick one banker a week, and the closest predictions climb the table.

## Put it on Vercel

1. **Upload the code.** Either push this folder to a private GitHub repository and import it at vercel.com/new, or run `npx vercel` inside the folder on a computer. The first page will say no database is connected. That's expected.
2. **Add the database.** In the Vercel project, open **Storage**, choose **Upstash for Redis**, create one on the free plan and connect it to the project.
3. **Add a family code.** In **Settings > Environment Variables**, add `FAMILY_CODE` with any word you like. Each cousin types it once, when choosing a PIN. Without it, anyone who finds the link could claim an unused name.
4. **Redeploy** so the new settings take effect, then send your cousins the link. On a phone, "Add to Home Screen" makes it open like an app.

## Good to know

- **Change the look** in `app/tokens.css` (colours, type, spacing, corners) and the shared pieces in `components/ui.tsx`.
- **Club crests:** add files you have the right to use as `public/crests/ARS.svg`, `CHE.svg` and so on, then list those codes in `components/clubs.tsx`. Other clubs keep their colours.
- **Change the rules** in `lib/config.ts`: points for an exact score, the right goal difference and the right result, and what a banker multiplies by.
- **Forgotten PIN:** in the Upstash data browser, open the `pins` key and delete that cousin's row. They can then choose a new one with the family code.
- **Results** come from the Fantasy Premier League feed. It's free and needs no key, but it's unofficial and could change. If it stops answering, the game keeps the last copy it had.
- **New season:** predictions and the table start fresh by themselves when the new fixtures appear.

## Try it on your computer

`npm install`, then `npm run dev`. Without a database it forgets everything when you stop it. `npm test` checks the scoring rules. `dev/mock-feeds.mjs` has pretend fixtures for working offline; run it with `fast` to watch a gameweek play out in a few minutes.
