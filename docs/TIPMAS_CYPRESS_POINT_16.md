# TIPmas Day 11 — Cypress Point No. 16

**Fixed rehearsal setup** — 233 yards, one Walker Cup tee, one center pin, calm wind, clear weather, neutral turf, Stimp 11. Day 11 is open alongside Day 12 on Pages. Completing Day 11 offers a direct link to Day 12 and carries the player's TIPmas identity forward. The two leaderboards are separate. Older Day 12 results keep their original activity and player keys. The other ten days remain outside this rehearsal.

## Recreation evidence

- The [Walker Cup course list](https://walkercup.co.uk/2025-cypress-point/) and [USGA preview](https://championships.usga.org/walkercup/2025/articles/five-things-to-know--50th-walker-cup-match.html) give 233 yards as the longer 2025 setup. The game fixes that distance tee-to-cup to a modeled central pin. Real tee-to-pin yardage varies. Other course maps report different tee positions.
- [The architect’s account and period photos](https://alistermackenzie.org/articles/cypresspoint) describe the optional left bailout, two coves, rock outcrop and high approach. [GolfTraxx’s map](https://golftraxx.com/hole-layout?coursename=Cypress+Point+Club&hole=16&static=true&zipcode=93953), [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9), and [tee/green views](https://www.caddybytes.com/new_page_17.htm) informed the shoreline, bunkering, bailout grass, tee pad and tree placement. All art shipped in the game is rendered from the recreation, not copied photography.
- [USGS EPQS](https://apps.nationalmap.gov/epqs/) values in metres, reported source resolution 1 m. Tee-bank marker (-121.9748550, 36.5806350) 11.16; green west (-121.9772000, 36.5799150) 8.54; green north (-121.9770550, 36.5800600) 8.50; bailout (-121.9759750, 36.5799000) 10.78; low rock across the cove (-121.9761500, 36.5803450) 2.83; inland ridge (-121.9758350, 36.5792800) 13.49. These anchor the broad heights. The game uses a simplified water datum and models the precise cliff faces and putting breaks. These are not surveyed grades.
- The elevated green needs an airborne collision ceiling above the clifftop terrain so a high landing is checked against the actual green rather than skipped by the normal flat-course shortcut.

## Checks

- `node tests/tipmas-cypress-flow.mjs` checks official stroke replay on the elevated green, water misses, additive migration of the existing Sawgrass save, one profile across both holes, separate standings, 2 of 12 and unchanged Springhaven streak.
- `node tests/tipmas-cypress-browser.mjs` drives a mobile WebGL Day 11 shot, follows **Continue to Day 12**, finishes the Sawgrass shot with the same name, then checks both leaderboards and the combined TIPmas progress.
