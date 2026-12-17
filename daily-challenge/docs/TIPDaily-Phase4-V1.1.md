# TIPDaily — Phase 4: Leaderboards, Scoring and Achievements
Approved Phase 3 baseline: b33b0586a36b228752ec94ce980bf945d4f8e3f7.

Mobile-only presentation for the four existing standings, both day periods, scoring distribution, daily TGN highlights/evidence and the two existing game result/achievement dialogs. No new score, format, rank, data or verification logic; native table markup and all actions are retained. The full player name wraps, while the device marker has reserved space and numeric columns align. Long and historical names are displayed in full. The existing TIP details crest, achievement colors and artwork are not replaced. The front/back/total rows, current hole highlight, penalty text, tiebreaker details and name-validation rules remain authoritative.

The existing Phase 1–3 homepage, selection screens, engine, storage and posting flows, event pages (including TIPmas), PWA and administration are unchanged. The one new CSS file is linked from only the home page and current daily course player documents. Desktop stays byte-identical except those inactive stylesheet links. Historical source guards ignore just the additional linked CSS while the Phase 4 guard verifies the exact changed-file allowlist.

Browser tests use isolated origin interception, mock shared GET standings and real local-mode saved records. Achievement tests exercise existing engine and card-generation/share logic in isolated sessions, not live competition. Physical-device Safari/PWA and native OS share-sheet testing remain recommended before cPanel release.
