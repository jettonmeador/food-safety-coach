# Fresh-eyes review, milestone 3

A separate reviewer who hadn't seen the build played it on a 360px phone as a **brand-new line cook**, and checked every question, the glossary and the Quick card as a **food safety inspector** against the FDA Food Code 2022 text. Their verdict: every number and Celsius value is right; the problems were in grading, wording and phone ergonomics.

## Fixed

| # | Role | Finding | What changed |
| --- | --- | --- | --- |
| 1 | Both | Cooking temperatures are minimums, but 166°F for chicken was just "Not quite", which teaches that hotter is wrong | Cooking questions now ask for the **minimum**. A hotter answer says "That's safe, but the minimum is 165°F: the number to know." Matches say "safe, but more than the minimum". The same wording covers "limit" questions from the other side (for example 38°F for cold holding) |
| 2 | Inspector | cook-5: "165°F for under a second" was marked wrong but is also compliant | Replaced with "145°F for 1 second"; the prompt asks for the minimum |
| 3 | Inspector | Running-water thawing left out the overflow and the time limits | Rule, sort card and Quick card now include "overflowing the sink", "thawed ready-to-eat parts stay at 41°F or below" and "thawed raw meat no more than 4 hours above 41°F" (3-501.13(B)(2)–(4)) |
| 4 | Inspector | cold-2 mixed up air and food temperature | "You probe the sliced tomatoes in the line cooler: 45°F" |
| 5 | Inspector | "Poultry carries Salmonella all the way through" overstated | "Poultry is very likely to carry Salmonella, and its juices and handling spread it" |
| 6 | Inspector | Ground meat at 155°F didn't say "not poultry" | Rule, Quick card and glossary now say so; ground poultry is 165°F |
| 7 | Inspector | date-4: unlabeled cut melon might be from this morning | Now "House chicken salad from an earlier day with no date label" |
| 8 | Inspector | Date marking can't go past the maker's use-by date | Added to the deli ham reason and the Quick card Day 1 row (3-501.17(B)(2)) |
| 9 | Inspector | cool-7: throwing it out is also safe | The why now says reheating is the best fix and throwing out is safe, just wasteful |
| 10 | Cook | Sort buttons said Safe/Unsafe for "In the zone?", "Good method?" and "Keep or toss?" | Each sort question can name its own buttons: Out of zone / In the zone, Good / Not good, Keep / Toss |
| 11 | Cook | "TCS food" first appeared in the answer options, unexplained | A new term found in the answers gets its definition box under the question |
| 12 | Cook | Progress said "Strongest topic: Cold holding (0%). Most room to grow: Cold holding (0%)" | The summary only names a strongest topic once one stands out |
| 13 | Cook | Reaching 165°F took about 75 taps | Added −10° and +10° buttons; the help line moved above the thermometer, where it isn't hidden by the Check bar |
| 14 | Cook | Sort feedback repeated every card twice | The piles hide once the per-card reasons appear |
| 17 | Cook | Chili at 128°F: what do I do now? | The why ends "so tell your manager right away" |
| 18 | Inspector | Local codes often differ on time as a public health control, date marking and the cooling fix | Their feedback adds "Local codes often differ on this one: check with your manager." |

## Not changed, and why

| # | Finding | Why not |
| --- | --- | --- |
| 1 (part) | Accept any temperature in a range above the minimum as "Correct" | The point of the drill is the number itself: on the job you read a probe against the minimum. Grading hotter as Correct would let "about 170°F" stand in for "165°F". The feedback now says hotter is safe, so it no longer teaches the wrong habit |
| 15 | Expand rows on the results screen to show each missed rule | Every miss comes back the next day with its full feedback, which is the spaced-repetition design. The results list stays a quick summary; the full rule was shown seconds earlier |
| 16 | Match cards slightly overlap the temperature column once marked, at 360px | Checked in the 360px screenshots after the fix to the marks: no overlap remains (see `docs/screenshots/phone-fb-match-wrong.png`) |
