# Content check list: every number and its Food Code section

**Source:** U.S. FDA *Food Code 2022*, official PDF from <https://www.fda.gov/food/fda-food-code/food-code-2022> (downloaded December 17, 2026, file `media/164194`). Chapter 3, the definitions in 1-201.10(B), the public health reasons in Annex 3, and the cooling guidance in Annex 5.

## Status: verified against the Food Code 2022 text

Every number below was checked line by line against the official PDF, including the milestone 2 rows (22 to 33). All the temperatures and times in the app matched. Two **section labels** were wrong in the first build and are now fixed:

- The 2-hour reheating limit is **3-403.11(D)**, not (E). (E) covers leftover roasts.
- Microwave thawing is **3-501.13(C)(2)**, part of "thawing as part of a cooking process". (D) is about ready-to-eat food for one customer's order.

Where the app shows °C, it uses the Celsius value printed in the Food Code (for example 57°C for 135°F, not the arithmetic 57.2°C). Local health codes can differ: the app says so on Today, the Quick card and About.

| # | Rule in the app | Number(s) | Food Code 2022 | What the code says (short quote) | Checked |
|---|---|---|---|---|---|
| 1 | Cold holding | 41°F (5°C) or below | 3-501.16(A)(2) | "At 5°C (41°F) or less." | ✅ |
| 2 | Hot holding | 135°F (57°C) or above | 3-501.16(A)(1) | "At 57°C (135°F) or above" (roasts cooked under 3-401.11(B) may be held at 130°F: see row 23) | ✅ |
| 3 | Danger zone | 41°F to 135°F (5°C to 57°C) | Annex 3, notes on 3-501.16; limits from 3-501.16(A) | "the temperature 'Danger Zone' of 5°C to 57°C (41°F to 135°F)" | ✅ |
| 4 | Fish, intact meat (steaks, chops, pork, commercially raised game); raw eggs broken for a single order served right away | 145°F (63°C) for 15 seconds | 3-401.11(A)(1) | "63°C (145°F) or above for 15 seconds for: (a) Raw EGGS that are broken and prepared in response to a CONSUMER'S order and for immediate service … (b) … FISH and INTACT MEAT" | ✅ |
| 5 | Ground (comminuted) fish and game, non-intact meat (ground, injected, tenderized), ratites, raw eggs not for immediate service | 155°F (68°C) for 17 seconds | 3-401.11(A)(2) | "68°C (155°F) for 17 seconds … for RATITES, and nonINTACT MEATS; … if they are COMMINUTED: FISH … and raw EGGS that are not prepared as specified under (A)(1)(a)". The code also allows 145°F/3 min, 150°F/1 min, 158°F/<1 s; the app teaches only 155°F/17 s | ✅ |
| 6 | Poultry, baluts, wild game, stuffed fish/meat/pasta/poultry/ratites, stuffing with fish/meat/poultry/ratites | 165°F (74°C) for <1 second | 3-401.11(A)(3) | "74°C (165°F) or above for < 1 second (instantaneous) for POULTRY, BALUTS, wild GAME ANIMALS …, stuffed FISH, stuffed MEAT, stuffed pasta, stuffed POULTRY, stuffed RATITES, or stuffing containing FISH, MEAT, POULTRY, or RATITES" | ✅ |
| 7 | Raw animal food cooked in a microwave | 165°F (74°C); rotate or stir, cover, stand covered 2 minutes | 3-401.12 | "Rotated or stirred … Covered … Heated to a temperature of at least 74°C (165°F) … Allowed to stand covered for 2 minutes after cooking" | ✅ |
| 8 | Fruits and vegetables cooked for hot holding | 135°F (57°C) | 3-401.13 | "Plant FOODS that are cooked for hot holding shall be cooked to a temperature of 57°C (135°F)." | ✅ |
| 9 | Cooling, stage 1 | 135°F to 70°F (57°C to 21°C) within 2 hours | 3-501.14(A)(1) | "Within 2 hours from 57°C (135°F) to 21°C (70°F)" | ✅ |
| 10 | Cooling, stage 2 | to 41°F (5°C) or less within 6 hours total | 3-501.14(A)(2) | "Within a total of 6 hours from 57°C (135°F) to 5°C (41°F) or less." | ✅ |
| 11 | Food made from room-temperature ingredients (such as canned tuna) | to 41°F (5°C) within 4 hours | 3-501.14(B) | "cooled within 4 hours to 5°C (41°F) or less if prepared from ingredients at ambient temperature, such as reconstituted FOODS and canned tuna" | ✅ |
| 12 | Cooling methods: shallow pans, smaller portions, ice-water bath, rapid-cooling equipment, ice as an ingredient; containers loosely covered or uncovered | (no numbers) | 3-501.15(A), (B)(2) | Lists all of these; containers "Loosely covered, or uncovered … to facilitate heat transfer" | ✅ |
| 13 | Reheating cooked-and-cooled food for hot holding | 165°F (74°C) for 15 seconds | 3-403.11(A) | "reheated so that all parts of the FOOD reach a temperature of at least 74°C (165°F) for 15 seconds" | ✅ |
| 14 | Reheating in a microwave for hot holding | 165°F (74°C); rotate or stir, cover, stand 2 minutes | 3-403.11(B) | "at least 74°C (165°F) and the FOOD is rotated or stirred, covered, and allowed to stand covered for 2 minutes after reheating" | ✅ |
| 15 | Ready-to-eat food commercially processed and packaged in an inspected plant (the app says "factory-sealed can or package") | 135°F (57°C) | 3-403.11(C) | "commercially processed and PACKAGED in a FOOD PROCESSING PLANT … heated to a temperature of at least 57°C (135°F)" | ✅ |
| 16 | Reheating time limit | 41°F to the required temperature within 2 hours | **3-403.11(D)** (fixed from (E)) | "the time the food is between 5°C (41°F) and the temperatures specified … may not exceed 2 hours" | ✅ |
| 17 | Thaw in the fridge | food stays at 41°F (5°C) or less | 3-501.13(A) | "Under refrigeration that maintains the FOOD temperature at 5°C (41°F) or less" | ✅ |
| 18 | Thaw under running water | fully submerged, water 70°F (21°C) or below, enough flow to float off loose particles | 3-501.13(B)(1)–(2) | "Completely submerged under running water: (1) At a water temperature of 21°C (70°F) or below, (2) With sufficient water velocity to agitate and float off loose particles" | ✅ |
| 19 | Thaw as part of cooking | (no numbers) | 3-501.13(C)(1) | "As part of a cooking process if the FOOD that is frozen is: (1) Cooked as specified under 3-401.11(A) or (B) …" | ✅ |
| 20 | Thaw in a microwave, then cook right away | (no numbers) | **3-501.13(C)(2)** (fixed from (D)) | "Thawed in a microwave oven and immediately transferred to conventional cooking EQUIPMENT, with no interruption in the process" | ✅ |
| 21 | TCS food examples: meat, fish, poultry, eggs, dairy, cooked rice, cut melons, cut tomatoes, cut leafy greens | (no numbers) | 1-201.10(B), "Time/temperature control for safety food" | Includes "An animal FOOD that is raw or heat-treated; a plant FOOD that is heat-treated or consists of raw seed sprouts, cut melons, cut leafy greens, cut tomatoes" | ✅ |
| 22 | Whole meat roasts (beef, corned beef, lamb, pork, ham): time at temperature | 130°F (54°C) for 112 minutes … 145°F (63°C) for 4 minutes; the app uses 130°F/112 min, 135°F/36 min and 145°F/4 min | 3-401.11(B)(1) | Chart: "54.4 (130) 112 … 57.2 (135) 36 … 62.8 (145) 4", footnote "Holding time may include postoven heat rise." | ✅ |
| 23 | Hot holding a chart-cooked roast | 130°F (54°C) or above | 3-501.16(A)(1) | "except that roasts cooked to a temperature and for a time specified in ¶ 3-401.11(B) or reheated as specified in ¶ 3-403.11(E) may be held at a temperature of 54°C (130°F) or above" | ✅ |
| 24 | Reheating leftover unsliced roast | the roast chart and oven settings again | 3-403.11(E) | "Remaining unsliced portions of MEAT roasts that are cooked as specified under ¶ 3-401.11(B) may be reheated for hot holding using the oven parameters and minimum time and temperature conditions specified under ¶ 3-401.11(B)." | ✅ |
| 25 | Date marking food made in-house | ready-to-eat TCS food kept over 24 hours; 7 days at 41°F (5°C) or less; day of prep is Day 1 | 3-501.17(A) | "held … for more than 24 hours shall be clearly marked … when held at a temperature of 5ºC (41ºF) or less for a maximum of 7 days. The day of preparation shall be counted as Day 1." | ✅ |
| 26 | Date marking an opened factory package | the day it's opened is Day 1 | 3-501.17(B)(1) | "The day the original container is opened in the FOOD ESTABLISHMENT shall be counted as Day 1" | ✅ |
| 27 | Combining dated foods | keep the earliest date | 3-501.17(C) | "shall retain the date marking of the earliest- prepared or first-prepared ingredient" | ✅ |
| 28 | Throw out date-marked food | past the 7 days, or no date | 3-501.18(A)(1)–(2) | "shall be discarded if it: (1) Exceeds the temperature and time combination … (2) Is in a container or PACKAGE that does not bear a date or day" | ✅ |
| 29 | Time as a public health control, 4-hour option: starting temperature | 41°F (5°C) or less, or 135°F (57°C) or more | 3-501.19(B)(1) | "initial temperature of 5°C (41ºF) or less when removed from cold holding … or 57°C (135°F) or greater when removed from hot holding" | ✅ |
| 30 | 4-hour option: mark and finish | mark the time 4 hours out; cook and serve, serve, or throw out within 4 hours; unmarked = throw out | 3-501.19(B)(3)–(5) | "marked … to indicate the time that is 4 hours past the point in time when the FOOD is removed from temperature control … cooked and served, served at any temperature if READY-TO-EAT, or discarded, within 4 hours … FOOD in unmarked containers … shall be discarded" | ✅ |
| 31 | 6-hour option for cold food | starts at 41°F (5°C) or less, may not go above 70°F (21°C), done within 6 hours | 3-501.19(C)(1), (C)(4) | "initial temperature of 5ºC (41ºF) or less … the FOOD temperature may not exceed 21ºC (70ºF) within a maximum time period of 6 hours"; "Discarded if the temperature of the food exceeds 21°C (70°F)" | ✅ |
| 32 | When cooling misses a deadline | reheat to 165°F for 15 seconds and start again if above 70°F and 2 hours or less in, or above 41°F and 6 hours or less in; otherwise throw it out | **Annex 5** (FDA inspection guidance, not code text) | "Cooked hot food may be reheated to 165 ºF for 15 seconds and the cooling process started again using a different cooling method if the food is: Above 70 ºF and two hours or less into the cooling process; and Above 41 ºF and six hours or less into the cooling process. Cooked hot food should be discarded immediately if the food is: Above 70 ºF and more than two hours … or Above 41 ºF and more than six hours into the cooling process." The app labels these 2 questions "Annex 5 (guidance, not code text)". | ✅ |
| 33 | Baked potatoes and other cooked plant food are TCS and need 135°F hot holding (question hot-5) | 135°F (57°C) | 3-501.16(A)(1); 1-201.10(B) | TCS includes "a plant FOOD that is heat-treated" | ✅ |

## Milestone 2 changes

- **Danger zone wording.** The first build said the danger zone is "where bacteria grow fastest". Annex 3 puts the fastest growth at 70°F to 125°F, a band inside the danger zone. The question now reads "where bacteria can multiply if TCS food stays there too long", which matches Annex 3's "Bacterial growth and/or toxin production can occur if TCS food remains in the temperature 'Danger Zone' … too long." The 70°F to 125°F range is now a wrong option, since it's a believable mix-up.
- **Wrong answers** were rewritten as mistakes real cooks make (thawing on a sheet pan overnight, cooling a full stockpot in the walk-in, reading the temperature at the edge of the pan), not silly ones.
- **Every sort card and every match pair has its own one-line reason**, each checked against the rows above.
- **Kitchen words** (About tab and first-time pop-ins): TCS food from 1-201.10(B); ready-to-eat food from 1-201.10(B) "READY-TO-EAT FOOD"; time as a public health control from 3-501.19; the rest are plain-language explanations of terms used in the rows above.


## Milestone 3 changes (from the fresh-eyes review)

- **Thawing under running water** now gives the whole rule: fully under running water at 70°F (21°C) or below, and thawed ready-to-eat parts may not go above 41°F (5°C), thawed raw parts no more than 4 hours above 41°F. 3-501.13(B)(1)–(4). ✅
- **Use-by dates on opened factory food:** Day 1 is the day it's opened, and the 7 days can't run past the maker's use-by date. 3-501.17(B)(1)–(2): "…may not exceed the manufacturer's use-by date if the manufacturer determined the use-by date based on FOOD safety." ✅
- **cook-5** asks for the minimum for ground beef; the wrong option "145°F for 1 second" replaces "165°F for under a second" (which is hotter than needed, so not wrong). 3-401.11(A)(2). ✅
- **155°F is "ground meat (not poultry)"** everywhere: ground poultry is 165°F. 3-401.11(A)(2) and (A)(3). ✅
- **"Minimum" in the prompt** for every cooking, reheating and hot holding question, and "safe, but the minimum is…" feedback when a learner picks a hotter number. The numbers are unchanged.
- **Local codes note** on time as a public health control, date marking and the Annex 5 cooling questions, since states often differ there.

## "Why" sentences resting on background science

- "Bacteria grow best between about 125°F and 70°F" (cooling): Annex 3, notes on 3-501.14: "A longer time near ideal bacterial incubation temperatures, 21°C to 52°C (70°F to 125°F), is to be avoided." ✅
- "Cooking kills most bacteria but not their spores" (hot holding, cooked rice): Annex 3: "C. perfringens spores will survive cooking and hot holding." ✅
- "Grinding mixes surface bacteria through the meat" (ground beef needs 155°F, steak 145°F): consistent with Annex 3's notes on 3-401.11 about surface contamination of intact cuts. ✅

## Still left out on purpose

- The full roast table rows and oven settings by roast weight and oven type (3-401.11(B)(1)–(2)). The app teaches the 130°F, 135°F and 145°F rows.
- The other ground-meat options in 3-401.11(A)(2) (145°F/3 min, 150°F/1 min, 158°F/<1 s).
- The 4-hour option's special case for cut fruit and vegetables or opened sealed food that starts at up to 70°F (3-501.19(B)(2)), and the extra limits for highly susceptible populations (3-501.19(D)).
- Date-marking exceptions (3-501.17(E)–(G)) such as deli salads made in a plant and hard cheeses.
- Reduced-oxygen-packaged fish thawing (3-501.13(E)).
