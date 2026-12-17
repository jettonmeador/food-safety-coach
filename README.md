# Hot & Cold: Food Safety Coach

A pocket practice app for new restaurant hires in their first 2 weeks. Open it on your phone for 3 minutes before a shift: 6 questions on the temperature and time rules from the FDA Food Code 2022, with the misses coming back sooner.

A Tideline Learning Studio project. It follows the brand kit rules in `CLAUDE.md`.

## What it does

- **Daily round of 6 questions** picked by simple spaced repetition (Leitner boxes): a miss comes back tomorrow; each right answer pushes the next review out to 2, 4, 7 and then 14 days. Rounds mix topics and always include a thermometer and a sort question.
- **3 question types:** pick one (multiple choice), a big SVG **thermometer** you drag to the right temperature (also -1/+1 buttons and arrow keys), and **Sort it** (tap or swipe each card into Safe or Unsafe).
- **Instant feedback:** Correct or Not quite, the answer, the rule and the why in one sentence each, and the Food Code section.
- **Streak and progress by topic,** saved in `localStorage` on the device only. No accounts, no analytics, no network calls (a Content Security Policy blocks other servers).
- **Quick card** for the back of the house, printable.
- **Installable PWA** that works fully offline after the first visit, with a friendly install tip on phones.

Topics: cold holding, hot holding, the danger zone, final cooking temperatures, two-stage cooling, reheating for hot holding, thawing. `CONTENT.md` lists every number with its Food Code section for review.

## Run it

It's static files with no build step. Serve the folder over HTTP (the service worker needs `http://localhost` or HTTPS):

```bash
npm start
```

Then open <http://localhost:8080>. Any static host works (GitHub Pages, Netlify, S3).

## Check it

```bash
node scripts/check.cjs index.html brand-additions.html   # Tideline brand check
node scripts/test-app.cjs --shots shots/                 # full app test + screenshots
```

`test-app.cjs` plays full rounds at 360px and 1280px, runs the brand contrast and width checks on every screen state, drives the thermometer by keyboard, checks focus moves and reduced motion, checks that nothing leaves the device, checks installability with Chrome's own installability audit plus Lighthouse-style manifest checks, and plays a round offline. It also simulates 1,000 learners to check the spaced repetition.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The app shell |
| `app.css` | App styles (tokens only) |
| `tokens.css`, `components.css` | From the Tideline brand kit. `tokens.css` adds the cold, hot and app tokens |
| `fonts.css`, `fonts/` | Fraunces and Inter, self-hosted so the app works offline |
| `js/content.js` | Topics, the 40 questions and the Quick card |
| `js/srs.js` | Spaced repetition, streak and storage |
| `js/thermo.js`, `js/sort.js` | The thermometer and Sort it widgets |
| `js/app.js` | Screens, rounds, routing, install tip, service worker registration |
| `sw.js`, `manifest.webmanifest`, `icons/` | The installable, offline app |
| `brand-additions.html` | Shows the new tokens with live contrast ratings |
| `CONTENT.md` | Every number with its Food Code section, to verify |
| `scripts/` | Brand check, app test, icon maker |

When you change any app file, bump `VERSION` in `sw.js` so phones pick up the update.

Local health codes can differ from the FDA Food Code. The app says so on Today, the Quick card and About.
