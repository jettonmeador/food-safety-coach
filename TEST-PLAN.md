# Test plan: Hot & Cold, version 3.0

What was tested, how, and what still needs a real phone. Run everything with:

```bash
node scripts/check.cjs index.html brand-additions.html manager.html   # Tideline brand check
node scripts/test-app.cjs --shots shots/                              # app test + screenshots
```

Both run in Chromium through Playwright, on a local server, with no network beyond localhost.

## 1. Automated: brand check (`scripts/check.cjs`)

| What | How |
| --- | --- |
| Text contrast, WCAG 2.2 AA | Every visible text element, at 1280px and 390px, on all 3 pages |
| Control borders 3:1 | Every input and control edge |
| No sideways scrolling | 390px phone width |
| Tokens only | No undefined `--tl-*` tokens; no raw hex in any stylesheet except `tokens.css` |

## 2. Automated: app test (`scripts/test-app.cjs`, 518 checks)

| Area | What is checked | How |
| --- | --- | --- |
| Full rounds | 6 questions, right and wrong answers, every type | Played by mouse and touch at 360px (Pixel 5) and by keyboard only at 1280px |
| Every question type | Choice, thermometer, sort and match, plus their feedback | A fixed "gallery" round at 360px and desktop, with screenshots |
| Contrast and width on every state | Not just the first screen: each question type, each feedback, results, every tab, dialogs, the update bar | The brand check's contrast and width test, run inside the live app |
| Touch targets | Buttons, links, slider, answer choices at least 44px tall | Measured in the live app (inline term buttons and small brand buttons excepted) |
| Thermometer | Drag, ±1 and ±10 buttons, arrow keys, Shift/Page keys ±10, Home/End; `role="slider"` with °F and °C value text; liquid color by zone (cold at 38°F, danger at 58°F, hot at 180°F) | Keyboard and mouse in the live app |
| No give-aways | No range hint before answering; the range shows in feedback | Text of the question vs the feedback |
| Feedback | Correct / Not quite in words, the answer, rule, why, Food Code section; zone strip for thermometer answers, fully in view; one reason per sort card and match pair; "safe, but the minimum is…" for hotter-than-minimum answers | Text and layout checks |
| Kitchen words | TCS food explained the first time (also when it appears only in the answers), closed after that; glossary on About | DOM checks |
| Focus | Focus moves to the question, then to the feedback, then to each tab heading; skip link first | `document.activeElement` |
| Spaced repetition | Misses come back first; focus rounds pull weak topics; streak counts days; 1,000 simulated learners × 8 days | Unit checks on `js/srs.js` |
| Storage | Streak and progress survive a reload; nothing leaves the device | Reload; every request logged |
| Reduced motion | No moving animations or transitions | `prefers-reduced-motion: reduce`, computed styles |
| Installable app | Chrome's own installability audit (no errors), manifest fields, icons load, service worker in control, `start_url` answers offline | CDP `Page.getInstallabilityErrors` and manifest checks |
| Offline | App, fonts, Quick card, a full round and the manager guide work with no network | Context set offline after the first visit |
| Updates | A new version switches over by itself in the first seconds after opening; once someone is busy it shows **Update ready**, and Update now switches and clears the old cache | Server publishes a changed `sw.js` mid-test |
| Upgrade from version 1 | A phone still on version 1 (which has no update bar) is taken over and its open page reloads onto the new version | Version 1 is served from the git history first, then the current build |
| Sharing | `noindex`, Open Graph and Twitter tags with an absolute image URL and alt text, 1200 × 630 share image, ICO and SVG favicons | DOM and file checks |
| Studio footer | Logo and version on every tab, hidden during a round | DOM checks |
| Manager guide | Brand audit at 360px and desktop, prints on 1 Letter and 1 A4 page, opens offline | PDF page count from Chromium's print |

## 3. Manual checks done

- Looked at every screenshot at 360px and desktop: each question type, its feedback, results, Today with a focus round, Progress, Quick card, About glossary, update bar, manager guide.
- Fresh-eyes review by a separate reviewer playing a new line cook and a food safety inspector. Their findings and what changed are in `REVIEW.md`.
- Every number checked against the FDA Food Code 2022 PDF (`CONTENT.md`).
- The share image and favicon (16, 32, 48px) looked at by eye; the 16px favicon uses a simpler drawing so it stays crisp.

## 4. Still needs a real phone

The tests use Chromium. These need real devices before a wider rollout:

| Check | Why it can't be automated here | How to test |
| --- | --- | --- |
| iPhone: Add to Home Screen, launch screen, status bar | Safari and iOS home-screen apps don't run in Playwright's Chromium | Safari → Share → Add to Home Screen; open it; check the launch screen matches the phone size |
| iPhone: update flow | iOS keeps home-screen apps in memory and checks for updates differently | Install, publish a version bump, reopen the app twice |
| Android: install prompt and maskable icon | Real launcher shapes the icon | Chrome → Install app; check the icon isn't clipped |
| Thermometer drag feel | Touch precision, palm rejection, scrolling while dragging | Drag to 41°F, 135°F and 165°F one-handed |
| Swipe on sort cards | Real touch gestures vs page scroll | Swipe each way; scroll the page while touching a card |
| Haptics | `navigator.vibrate` on Android only | Get one right on Android |
| Screen readers | VoiceOver and TalkBack read live regions and sliders differently from the DOM checks | Play one round with each; slider should read "41 degrees Fahrenheit, 5 Celsius" |
| Offline in the walk-in | Real dead zones, airplane mode, app killed and reopened | Airplane mode, then open the installed app |
| Printing | Real printers and margins | Print the Quick card and the manager guide from a phone and a desktop |
| Share preview | Each app caches and crops previews its own way | Paste the link into Messages, Slack and WhatsApp |
| Live site upgrade | Depends on the hosting's cache headers | See section 5 |

## 5. Live site check (GitHub Pages)

Checked on December 17, 2026 against `https://jettonmeador.github.io/food-safety-coach/`.

- **Deploy:** within about a minute of the push to `main`, the live `sw.js` served the new `VERSION`. GitHub Pages sends `cache-control: max-age=600`, so a browser can keep using its stored copy of `sw.js` for up to 10 minutes. The browser re-checks the worker on navigation regardless, and the precache now uses `cache: 'reload'`, so a new worker never stores stale files.
- **Why the old version stuck:** version 1 had no update bar, and version 2 made a new worker wait for a tap, so a version 1 install never switched. Reloading doesn't activate a waiting worker. That matches what was seen: a sort result with no per-card reasons is version 1.
- **Returning visitor, replayed on the live origin:** Playwright installed version 1 at `jettonmeador.github.io` (served from the git history), then opened the app again against the live site. The new worker installed from the live site and cleared the version 1 cache. **This found a bug in 3.0.0:** the takeover waited for its own page reloads inside `activate`, but those reloads can't be answered until activation finishes, so the worker deadlocked and the tab hung. Fixed in 3.0.1, which starts the reloads without waiting for them.
- **After the fix, replayed again on the live origin once 3.0.1 deployed (about a minute after the push):** the open version 1 tab reloads onto the new version with no tap, and a new tab opens it too. A version 2 visitor sees **Update ready** and switches on Update now. Both are in `scripts/test-app.cjs` ("Upgrade from version 1", plus a new-tab check; a standalone replay of the same flow hangs on 3.0.0 and passes on 3.0.1).
- **Anyone caught by 3.0.0:** Chrome stops a stuck `activate` after about 5 minutes. The worker then activates, and the next launch picks up 3.0.1 with a quiet switch.
