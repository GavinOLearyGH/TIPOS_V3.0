# TIPmas Sawgrass No. 17 — recreation and Pages rehearsal

This is the first playable non-Springhaven TIPmas hole. The Pages rehearsal now includes all 12 holes. The same static URL gives each browser an independent rehearsal. It does not submit to live Daily Challenge or share scores between devices.

## Fixed preview setup

- TPC Sawgrass, Players Stadium Course, No. 17, par 3. Catalog ID `tpc-sawgrass-17` is independent of `springhaven-17`.
- One Players tee, 141 yards to the Sunday R4 cup. The weather rehearsal keeps the fixed 6 mph left-to-right wind, clear 72°F weather, neutral turf and Stimp 11. The calm rehearsal remains calm.
- The 2025 venue guide lists 141 / 128 / 128 / 115 / 92 yards on its five markers. The event site also publishes 137 yards. Round lengths vary with marker and cup placement. The 141-yard R4-inspired pairing is our fixed setup, not a claim about a particular tournament round.
- One shot per attempt. An ace ranks above closest to the pin. Water and out-of-play results are recorded but not ranked. One officially saved rehearsal result, even a water result, completes Day 12 once. More attempts can improve the day’s result without incrementing progress again.

## What the model uses

| Detail | Source and adaptation |
|---|---|
| Overhead and scale | [TPC Sawgrass 2025 Players Stadium yardage guide, pp. 42–43](https://tpc.com/sawgrass/wp-content/uploads/sites/51/2025/07/207-b6d2408d1fcfca6d19523f5606ff2498_2025_PS_Yardage_Guide.pdf#page=42) and [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) were used to register the pond, tee bank, irregular island fringe, right-front pot bunker, back-left grass causeway, separate landscaped islet and tree backdrop. The original geometry is rendered in-game. No reference aerial, yardage-book graphic, or tournament logo ships as game art. |
| Green and pin | The official guide shows a depth of 26 yards and qualitative contour hatching. [Published dimensions](https://thegolfnewsnet.com/ryan_ballengee/2026/03/14/what-is-the-size-of-the-island-green-par-3-17th-hole-at-tpc-sawgrass-and-the-players-125558/) put it at roughly 78 feet deep and 81 feet across. [PGA TOUR ShotLink, green location diagram](https://pgatourmedia.pgatourhq.com/static-assets/page/files/tours/2025/pgatour/theplayerschampionship/shotlinkAnalysis/THE%20PLAYERS_According_to_ShotLink_2025.pdf#page=16) identifies the commonly used Sunday-right pocket. The R4 cup is about three yards in from the right putting edge in our model. A low pin pocket and the grades, bunker shaping, and timber finish are modeled approximations. |
| Elevation | [USGS EPQS](https://apps.nationalmap.gov/epqs/) 1 m source-resolution interpolation. Samples at (longitude, latitude) in meters: tee-bank reference (-81.3904900, 30.1935300) 1.96; mid-pond (-81.3906500, 30.1942000) -0.49; green center (-81.3908600, 30.1946350) 1.06; front (-81.3908400, 30.1945550) 0.68; back (-81.3908750, 30.1947250) 1.01; left (-81.3909450, 30.1946500) 1.18. We use the pond return as a relative reference, not a certified water level. The game rounds that broad relief to about 2.45 m at the tee and 1.4–1.6 m across much of the green above the modeled water. [USGS accuracy notes](https://www.usgs.gov/faqs/how-accurate-are-elevations-generated-elevation-point-query-service-national-map). Fine putting breaks are not surveyed. |
| Presentation | [THE PLAYERS hole guide](https://www.theplayers.com/course) and [PGA TOUR aerial and results packet](https://pgatourmedia.pgatourhq.com/static-assets/page/files/tours/2025/pgatour/theplayerschampionship/shotlinkAnalysis/THE%20PLAYERS_According_to_ShotLink_2025.pdf#page=13). The rehearsal models the playable lake and surrounding land. Temporary hospitality structures and the rest of the course are outside scope. |

## R4 play

- The tee bank is traced closer to the tee-shot line, with the low address camera showing the lake, timber bulkhead, and front-right bunker. The same shoreline sets the visible water and penalty edge.
- On the R4 line the front of the green is about 138 yards from the tee, just beyond the bunker. The middle-left route has green from about 128 yards.
- Finished tee shots can continue as personal play-outs from their actual dry lie, or from the marked 88-yard drop zone after one water penalty. No further stroke changes the ranked tee shot or progress. Original Sunday-pin scores remain on the archived board.
- The drop-zone placement is an adaptation of the short recovery documented by the [PGA TOUR](https://www.pgatour.com/article/news/latest/2025/03/13/tpc-sawgrass-stadium-course-hole-17-island-green-water-ball-stats-and-hole-outs-the-players-championship), not a surveyed tournament marker.

## Verification

- `node tests/tipmas-sawgrass.mjs` exercises fixed tee and pin, R4 carries and crosswind, face-pin alignment, bunker and drop-zone recovery, safe putting, saved-score migration, and scoring/progress isolation.
- `node tests/tipmas-sawgrass-browser.mjs` drives the real player and WebGL game on a small mobile layout. It checks tee alignment, the separate Day 12 board, continuation from green, sand and drop zone, one completion after replay, same-session persistence, and a clean second browser.
- The rehearsal uses the existing event scoring path and shared deterministic golf engine with an explicit standalone course. It does not register this hole in Springhaven Daily or in the production cPanel scoring service.
