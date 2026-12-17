# Hot & Cold: Food Safety Coach

**Live:** <https://jettonmeador.github.io/food-safety-coach/> · **Manager guide:** <https://jettonmeador.github.io/food-safety-coach/manager.html>

A 3-minute pre-shift practice app for new restaurant hires. Each day brings 6 questions on the temperature and time rules in the FDA Food Code 2022, and the ones you miss come back sooner. It works offline, installs to the home screen, and keeps all data on the phone. A Tideline Learning Studio sample build.

<img src="docs/screenshots/phone-fb-sort-wrong.png" alt="A Sort it answer on a phone: Not quite, with a one-line reason under each card" width="300"> <img src="docs/screenshots/phone-q-thermo.png" alt="A thermometer question on a phone" width="300">

- **4 question types:** pick one, drag the thermometer, sort it, and match it. Every answer gets the rule, a reason and the Food Code section.
- **10 topics and 61 questions.** Every number is listed with its source in `CONTENT.md`.
- **Kitchen manager guide** (`manager.html`): a printable page covering rollout, a 5-minute pre-shift routine and how to read Progress. Your local health code comes first.

## Run and check

```bash
npm start
```

```bash
node scripts/check.cjs index.html brand-additions.html manager.html
```

```bash
node scripts/test-app.cjs --shots shots/
```

The first command serves the app at <http://localhost:8080>. The second runs the Tideline brand check. The third runs the full app test, 517 checks. See `TEST-PLAN.md` for what is tested and what still needs a real phone, and `REVIEW.md` for the fresh-eyes review.

**Releasing:** bump `VERSION` in `sw.js` and `HC.APP_VERSION` in `js/app.js`. Open copies of the app switch on their next launch, or show **Update ready** if a round is in progress.
