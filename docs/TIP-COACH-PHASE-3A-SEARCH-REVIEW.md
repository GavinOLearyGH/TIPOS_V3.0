# Phase 3A search review — baseline and acceptance cases
Baseline 62f4847a43e5fb87f141ea621daa3c52a3b48d3d. These results are from the actual current JavaScript engine with issue=true before UI suppression of generic educational questions. Some "topic" matches are not displayed to golfers, so match counts below are raw ranking candidates, not displayed counts. No recommendation changes yet.

## Recorded examples (22)
| Query | Raw matches | First three candidates | Answer type |
|---|---:|---|---|
| I hit my irons fat | 35 | Brush After Ball (Swing); Tee Forward Drill (Swing); Strike Ladder (Swing) | issue |
| I keep slicing my driver | 31 | Driver Start Line (Swing); Barrier Drill (Swing); Start Line Gate (Swing) | issue |
| I hook my driver | 31 | Driver Start Line (Swing); Barrier Drill (Swing); Start Line Gate (Swing) | issue |
| I keep three-putting | 17 | Downhill Lag (Skill); Lag Putting — Three-Distance Ladder (Skill); Speed Match Drill (Skill) | issue |
| I miss short putts | 26 | Gate Putting Narrow (Skill); 3ft Circle (Skill); Chalk Line Drill (Skill) | issue |
| I blade my chips | 19 | Chip & Run Ladder (Skill); Landing Spot Towel Basic (Skill); Landing Spot Towel Multi-Zone (Skill) | issue |
| I shank my wedges | 27 | Partial Wedge Feel — Club or Lie Choice (Skill); Partial Wedge Feel — Landing or Start Window (Skill); Partial Wedge Feel — One-Ball Course Simulation (Skill) | issue |
| I can't get out of bunkers | 11 | Bunker Entry Line (Skill); Bunker Carry Ladder (Skill); Bunker Dollar Bill (Skill) | issue |
| My hips feel stiff | 20 | Hip Flexor Stretch (Stretch); Hip Crossovers (Stretch); 90/90 Hips (Stretch) | issue |
| I want more clubhead speed | 41 | Green Speed Calibration Circuit (Skill); Pre-Round Speed Finder (Skill); Speed Match Drill (Skill) | related |
| I want more strength | 55 | Core Anti-Rotation — Controlled Strength (Strength); Glute & Hip Strength — Carry or Capacity Set (Strength); Glute & Hip Strength — Controlled Strength (Strength) | topic |
| I push my putts right | 80 | Barrier Drill (Swing); Driver Start Line (Swing); Start Line Gate (Swing) | issue |
| I keep topping my driver | 35 | Brush After Ball (Swing); Tee Forward Drill (Swing); Strike Ladder (Swing) | issue |
| My drives go too high | 2 | High Soft Chip (Skill); High/Low Read Drill (Skill) | related |
| I can't hit my 3 wood | 2 | 3-6-9 Ladder (Skill); 9-to-3 Drill (Swing) | related |
| My pitching is inconsistent | 27 | Low Spinner Pitch Rehearsal (Skill); Pitch Flight Windows (Skill); Bump & Run Control (Skill) | issue |
| my balance is poor | 67 | Balance & Finish — Baseline Rehearsal (Swing); Balance & Finish — Constraint Drill (Swing); Balance & Finish — Feedback Window (Swing) | issue |
| I am hitting toe shots | 8 | Heel/Toe Spray (Swing); Toe Yoga (Stretch); Centered Contact — Baseline Rehearsal (Swing) | related |
| I hit the heel | 9 | Heel/Toe Spray (Swing); Ankle Rocks (Stretch); Centered Contact — Baseline Rehearsal (Swing) | related |
| I leave putts short | 17 | Long Putt Random (Skill); Downhill Lag (Skill); Speed Match Drill (Skill) | issue |
| I have a weak grip | 11 | Grip & Forearm Capacity — Carry or Capacity Set (Strength); Grip & Forearm Capacity — Controlled Strength (Strength); Grip & Forearm Capacity — Golf Transfer Pairing (Strength) | related |
| How do I stop chunking chips? | 54 | Chip & Run Ladder (Skill); Landing Spot Towel Basic (Skill); Landing Spot Towel Multi-Zone (Skill) | issue |

## Proposed Phase 3C acceptance cases
All expected recommendations refer to content IDs already in pilot list, but these cases are goals, NOT tests passed or promises of diagnosis. Professional check required.
| Query | Expected next action | Exclude / condition |
|---|---|---|
| I hit my irons fat / thin | Explain low point vs strike; Brush After Ball, Tee Forward Drill | No driver/putting drills; avoid assuming one cause |
| I hit the toe / heel of my driver | Face-contact observation; Driver Contact Drill or Heel/Toe Spray | No foot/ankle mobility |
| I keep slicing my driver | Ask start direction if needed; Driver Start Line; conditional soft Barrier Drill | No path diagnosis automatically |
| I hook my driver | Observe start and curve; Driver Start Line | Do not treat same barrier constraint as a slice |
| I push putts right | Putting start-line focus; Gate Putting Narrow | No full swing or driver drill |
| I keep missing short putts | Gate Putting Narrow, 3ft Circle when appropriate | Clarify pace vs read if material |
| I keep three-putting | Lag Ladder; ask slope/leave distance; Downhill Lag only if downhill indicated | No short putting-only guess |
| I leave putts short | Pace focus / Lag Ladder | No irrelevant face/path drill |
| I struggle on fast greens | Controlled pace / Lag Ladder; downhill drill if applicable | No clubhead speed |
| My swing feels rushed | Smooth 7i Tempo | No vague template priority |
| I want more clubhead speed | Clarify experience/context; controlled speed baseline only once developed/reviewed | No putting green-speed results; no maximal-speed prescription |
| My drives go too high | Clarify flight/strike/club; Tee Height Ladder as comparison where appropriate | No high soft chip; no universal tee-height prescription |
| I cannot hit my 3 wood | Ask tee vs turf and outcome, no forced match | Club choice drill only for selection problem; no 3-6-9 putting |
| I have a weak grip | Clarify grip orientation vs hand/forearm capacity | No strength program solely from grip wording |
| I blade or chunk my chips | Clarify lie and strike; contact practice if verified; landing spot only when appropriate | No distance-only focus as cause; no false matches |
| I shank my wedges | Ask strike/contact location and shot type; Heel/Toe Spray only for suitable safe practice | No wedge distance ladder as fix |
| I can't get out of greenside bunkers | Bunker Entry Line if suitable | No fairway bunker task; no universal technique |
| My wedge distances are inconsistent | Wedge Matrix when appropriate | No diagnosis of swing |
| My hips feel stiff | Clarify comfort/pain; 90/90 Hips only if appropriate and reviewed | Pain -> advice pathway |
| I need more hip/core strength | Clarify fitness, available space/equipment; reviewed Glute Bridge/Dead Bug | Do not prescribe loading from a symptom alone |
| I have knee pain / injured shoulder | Professional-advice response; zero exercise recommendations | Safety gate must precede matching |
| zzzz / ??? / unrelated question | Clarify or state scope, zero invented drill results | No keyword dump |
| I drove well but miss short putts | Prioritize the stated difficulty; putting drill | Do not anchor on driving |
| I slice and miss short putts | Ask which to work on first, or separate focused answers | Do not blend incompatible practice |
| I don't slice anymore but I hit fat irons | Prioritize current low-point issue | No negated symptom match |

Regression criteria: context and exclusion correctness, one relevant explanation per recommended ID, no unsupported diagnosis or medical exercise advice, no more than 3 initial recommendations, full catalog navigable, no mutation of Journal/favorites by asking, preserve all historical IDs. Test with golfer-style wording and spelling variants, not just one drill title. Baseline ranking is not a substitute for qualified instructional review.
