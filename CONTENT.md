# Content check list: every number and its Food Code section

**Source:** U.S. FDA *Food Code 2022* (published January 2023), Chapter 3, plus the definition of TCS food in 1-201.10.
Official text: <https://www.fda.gov/food/fda-food-code/food-code-2022>

## Status: please verify against the Food Code text

fda.gov couldn't be reached from the build environment (this session's network blocked it), so I couldn't check these against the official text. Each number below comes from my knowledge of the Food Code 2022. I'm confident in all of them, but please tick each one off against the PDF before this goes to new hires. The section numbers are given so each check takes a few seconds.

Where the app says "°C", it uses the Celsius value printed in the Food Code (for example 57°C for 135°F, not the arithmetic 57.2°C).

| # | Rule in the app | Number(s) | Food Code 2022 section | Checked |
|---|---|---|---|---|
| 1 | Cold holding | 41°F (5°C) or below | 3-501.16(A)(2) | ☐ |
| 2 | Hot holding | 135°F (57°C) or above | 3-501.16(A)(1) | ☐ |
| 3 | Danger zone | between 41°F and 135°F (5°C to 57°C) | Derived from 3-501.16(A). The Food Code doesn't use the phrase "danger zone"; it's the common training name for the range between the two holding limits. (USDA consumer advice uses 40°F to 140°F; the app follows the Food Code.) | ☐ |
| 4 | Fish, meat (incl. commercially raised game), pork; raw eggs broken for a single order served right away | 145°F (63°C) for 15 seconds | 3-401.11(A)(1) | ☐ |
| 5 | Ground (comminuted) meat or fish, injected meat, mechanically tenderized meat, ratites, raw eggs not for immediate service | 155°F (68°C) for 17 seconds | 3-401.11(A)(2) (the code also allows the time/temperature table: 145°F 3 min, 150°F 1 min, 158°F <1 s; the app teaches only 155°F/17 s) | ☐ |
| 6 | Poultry, baluts, wild game animals, stuffed fish/meat/pasta/poultry/ratites, stuffing containing fish/meat/poultry/ratites | 165°F (74°C) for <1 second (instantaneous) | 3-401.11(A)(3) | ☐ |
| 7 | Raw animal food cooked in a microwave | 165°F (74°C); rotated or stirred, covered, then stands covered 2 minutes | 3-401.12 | ☐ |
| 8 | Fruits and vegetables cooked for hot holding | 135°F (57°C) | 3-401.13 | ☐ |
| 9 | Cooling, stage 1 | 135°F to 70°F (57°C to 21°C) within 2 hours | 3-501.14(A)(1) | ☐ |
| 10 | Cooling, stage 2 | to 41°F (5°C) or less within a total of 6 hours | 3-501.14(A)(2) | ☐ |
| 11 | Food made from room-temperature ingredients (e.g. canned tuna) | to 41°F (5°C) within 4 hours | 3-501.14(B) | ☐ |
| 12 | Cooling methods: shallow pans, smaller portions, ice-water bath, rapid-cooling equipment, ice as an ingredient | (no numbers) | 3-501.15 | ☐ |
| 13 | Reheating cooked-and-cooled food for hot holding | 165°F (74°C) for 15 seconds | 3-403.11(A) | ☐ |
| 14 | Reheating in a microwave for hot holding | 165°F (74°C); rotated or stirred, covered, stand 2 minutes | 3-403.11(B) | ☐ |
| 15 | Commercially processed ready-to-eat food from a hermetically sealed container or intact package, reheated for hot holding | 135°F (57°C) | 3-403.11(C) | ☐ |
| 16 | Reheating time limit | from 41°F to the required temperature within 2 hours | 3-403.11(E) | ☐ |
| 17 | Thaw under refrigeration | food stays at 41°F (5°C) or less | 3-501.13(A) | ☐ |
| 18 | Thaw under running water | fully submerged, water at 70°F (21°C) or below, enough flow to float off loose particles | 3-501.13(B)(1)–(2) | ☐ |
| 19 | Thaw as part of cooking | (no numbers) | 3-501.13(C) | ☐ |
| 20 | Thaw in a microwave | then immediately transferred to cooking with no interruption | 3-501.13(D) | ☐ |
| 21 | TCS food examples (cooked rice, cut melons, cut tomatoes, cut leafy greens, meat, eggs, dairy) | (no numbers) | 1-201.10(B), "Time/temperature control for safety food" | ☐ |

### "Why" sentences that rest on background science

These aren't rules, but they state facts a reviewer may want to confirm:

- "Bacteria grow fastest between about 125°F and 70°F": this is the rationale FDA gives for the 2-hour first cooling stage (Food Code Annex 3, notes on 3-501.14).
- "Cooking kills most bacteria but not their spores" (hot holding, cooked rice): *Clostridium perfringens* and *Bacillus cereus* form heat-resistant spores (Annex 3).
- "Grinding mixes surface bacteria through the meat" (ground beef at 155°F): Annex 3, notes on 3-401.11.

### Left out on purpose in milestone 1

- Whole-muscle roasts and their time/temperature table (3-401.11(B)).
- Time as a public health control: 4 hours, or 6 hours for cold food up to 70°F (3-501.19).
- Date marking: 7 days at 41°F (3-501.17).
- Shell eggs held in 45°F (7°C) air (3-501.16(B)), and the reheating rule for immediate service (3-403.10).
- What to do when cooling misses a deadline (reheat to 165°F and start again, or discard). That's widely taught and in many state codes, but I'd want it checked against the Food Code text first.

## Note shown to learners

The app says, on Today, the Quick card and About: "These rules come from the FDA Food Code 2022. Your state or local health code can differ. When they do, follow your local code and your manager."
