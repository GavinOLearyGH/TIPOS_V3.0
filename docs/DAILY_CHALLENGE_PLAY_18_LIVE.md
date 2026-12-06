# Play 18 and the full-course production release

The Pages build is a functional browser-local preview. The live Namecheap site keeps official scores in its shared database. A static upload does not add a database-backed route or import preview results.

## Verified starting point

The production GET for `/DailyChallenge/api/nine` serves a board shaped as `{day, attempts, leaders, distribution, total}`. As of December 4, 2026, requesting an earlier date with `?day=` returns today's board, and `/DailyChallenge/api/eighteen` returns 404. The browser rejects a board whose returned day doesn't match the requested day. The existing Namecheap scoring source, schema and deployment bundle are not in this Pages checkout.

The production update should ship the backend and DB change first, then publish the Pages-tested static release to the public site. Use the existing Namecheap backend instead of standing up a second leaderboard service. Obtain the deployed scoring source, migration history, and build-directory configuration to implement the integration against its actual schema.

## API and database contract

- Add `/DailyChallenge/api/eighteen` to the same live API as `nine`. Reuse the official `start`, `shot` and `publish` protocol and browser/player identifiers. Repeated starts on the same Eastern challenge date return the same official attempt, not a fresh scorecard.
- Use an additive schema migration. Match the existing mode-partitioned storage scheme, or use an equivalent separate table if nine-hole rounds already have their own table. Keep uniqueness and lookups scoped to player, challenge day and mode. Retain all existing attempts and results.
- On start, accept only a server-known release ID. Persist the started build, `eighteen-v1`, ordered holes 1–18, the locked Rawlins setup, serialized round state and revision. Use one authoritative Springhaven setup for the day, including the forecast snapshot or a fixed fallback, Stimp, turf and wind seed. Persist it so a later refresh or a resume does not change anyone's conditions. Use the same conditions policy as Play 9.
- Load the attempt's **pinned** build of `core/competition.mjs` for replay. Validate the shot against server state and use compare-and-swap on revision like Play 9. Retrying a network failure must not apply the same shot twice or reset the wind clock. Record Hole 16's first tee-shot tiebreak without overwriting it on 18. Never trust a client-supplied total, result, pin distance, or final state.
- Publish the server-computed result only after all 18 holes are complete. Validate the name like Play 9. Sort by total strokes, valid in-play Hole 16 shot, then distance, with equal results sharing rank. A score posted to Play 18 must not appear in Play 9. Use the same score distribution format as Play 9.
- Serve `GET /api/eighteen` and `GET /api/eighteen?day=YYYY-MM-DD` in the same board shape as Play 9. Add `setup` on today's Play 18 board for the home card and range warm-up, using the exact setup start will use. Add date-filtered GETs for the other modes as well so Yesterday's Winners reflects actual shared history. Return the requested day even for an empty board. Do not fall back to today's data on historical requests.

## Full-course rotation cutover

GitHub Pages switches at midnight Eastern on December 5, 2026. Play 1 rotates through all five par 3s. Play 3 uses the entire course while keeping the par 4 → par 5 → par 3 order and par 12 total. Play 9 remains holes 1–9.

For the cPanel release, switch the browser and authoritative scoring API on the same **new Eastern challenge day**. If production has already served any front-nine-only days after the Pages cutoff, use the planned production date for its cutoff; retain the old engine snapshots and original lineups for previously opened attempts. Store and return the actual played hole numbers on historical standings rather than deriving them from whichever rotation is newest. Check both modes across the midnight boundary on staging. Keep the shared database work and two-browser checks below in scope.

## Shared conditions cutover

Starting with the December 5 Eastern challenge day on Pages, `core/competition.mjs` exports `dailyConditions(day, weather)`. Play 1, Play 3, Play 9 and Play 18 use the same locked course weather, wind seed, turf and Stimp; only tees and pin rules can differ. Before that date, historical setups replay unchanged. Pages captures the forecast or its 404 fallback once per date in the browser. That preview storage does not replace a server-side lock.

The Pages publisher retries during the Eastern evening. A delayed run still targets the next Eastern challenge date when it runs, never an open day. Published snapshots are not replaced. New snapshots record both the forecast's 10 a.m. valid time and when the forecast was fetched. This publisher does not update Namecheap's weather feed.

At the coordinated production cutoff, generate and persist **one setup per Eastern challenge date** on Namecheap, and use it to start each mode. Keep attempts pinned to their saved setup and build. Return those common fields in the Play 18 GET board's `setup` for Today’s Conditions on the range and practice pages. Include historical setup for day-filtered boards so a practice session can also carry the original conditions across midnight. When no live setup can be read, the new practice UI labels its generated fallback explicitly. The range uses wind and turf only; Stimp governs the course greens, not range lies. Custom practice settings never go into an official start request.

Verify all four starts against the same server snapshot, then compare range and practice to it in a separate browser. Check a generated fallback day and a forecast day with gusts and wet turf. Confirm already started attempts retain their conditions, and gust timing still advances across holes.

## Official Driver Overdrive

For the Pages preview, `officialOverdriveStart` in `core/competition.mjs` is the first Eastern challenge day for the rule. Publish the build before that date starts. If that day's standings have already opened, move the cutoff to the next unstarted day. Sessions created before the cutoff, or saved without the rule, keep their original 100% cap.

For Namecheap, coordinate its own new Eastern challenge day with the authoritative backend. Persist and return `rules.driverOverdrive: "overdrive-v1"` on new attempts only after the server can replay their matching immutable build. The browser will not enable Overdrive in an official attempt without that flag. Validate the power, teed lie and club in the saved round. Ignore any rule or lie claimed by the shot request. Publish one ruleset per mode and challenge date, and keep old attempts pinned to their original rules. Verify 110% on the tee and rejection from the fairway or with another club from two fresh browsers, along with the 100% cap on old attempts.

## What ships together

- Play 18, Par 70, with **Out / In / Total**, saved official progress, practice replay, warm-up and Challenge a Friend.
- All 18 connected holes in the same tested release, including the topography, contours, drainage, bunker banks, boundaries and scenery refinements accumulated since the front-nine announcement.
- The updated **What's new at TIPs Daily Challenge** announcement. Pages displays it as preview copy. The live home page waits for a successful shared Play 18 standings response.
- The same immutable engine on the browser and server, while retaining earlier release folders for saved rounds.

## Live release checks

1. Back up the live DB and deployment bundle. Stage the additive migration and API changes with the existing database layout. Confirm the old modes and their standings are unchanged.
2. Put the exact new immutable release on the server before enabling new attempts. Verify today and yesterday per mode and confirm the new GET's setup matches what two different browsers receive when starting Play 18.
3. On staging, start an official round, finish 9, leave and resume on 10, and finish on 18. Compare per-hole penalties, Out / In / Total and Hole 16 tiebreak to the replay server. Duplicate a request and confirm the revision advances only once.
4. Publish from one browser and confirm another browser can see the **same** shared Play 18 result. Confirm it is absent from Play 9, unpublished or partial attempts are absent, and today/yesterday don't mix.
5. After staging passes, deploy backend and DB changes, then replace the public home page and static assets. Smoke-test the live board with GETs from two browsers. Keep the existing backend and DB configuration private and preserve all previously published release folders.

If the backend is not ready, leave the full-course release on Pages; its local preview board is not evidence of shared persistence.
