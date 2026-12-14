# Scoring highlights

The Admin Overview preview uses a fixed Dec. 14, 2026 Eastern snapshot.
Its date filters are relative to the export date, not the visitor's clock.
Only derived counts and anonymized highlight rows are present in the preview.
The sample sections elsewhere in Admin still use their existing sample data.

| Scope | Verified par-3 tee shots | Eagles |
| --- | ---: | ---: |
| Play 1 | 430 | 0 |
| Play 3 | 298 | 3 |
| Play 9 | 680 | 4 |
| Play 18 | 323 | 1 |
| Daily Challenge total | 1,731 | 8 |
| Custom Events | 6 | 0 |
| TIPmas | 0 | 0 |

No aces or albatrosses were recorded in either export. The custom event
data includes retained test play. The TIPmas export is pre-launch.

The Play 1 count includes 368 completed shot documents and 62 confirmed
legacy results without replay footage. Ten known in-progress starts have
no shot. Eight other legacy records cannot distinguish an unplayed start
from a miss and are excluded. Play 1 representations are merged by
Eastern date and player. Ranked multi-hole play counts one par-3 tee shot
per visited hole and includes saved scores from unfinished rounds.
Penalties already count in saved strokes. Mid-hole penalty replays do
not add tee-shot opportunities.

TIPmas tournament and personal-best retries are separate. Range,
practice, play-out, and other unranked play are not included in the
dashboard. Overlap between scoring totals is intentional. A par-3 ace
is also an eagle. A par-4 ace is also an albatross. Both have only one
highlight row and get only the Ace Card popup.

For the live rollout, the read-only store is
`daily-challenge/tools/scoring-highlights-store.mjs`. Use the existing
Admin-authenticated route and the existing Daily and custom-event pools.
Pass the hosted TIPmas series ID. Feed its response to `mountHighlights`
without snapshot mode. This preview does not change live cPanel code,
data, tournament scoring or leaderboard writes.

Preview smoke tests:

- `node tests/scoring-highlights.mjs`
- `node tests/ace-card.mjs`
- `node tests/scoring-highlights-browser.mjs` (with the project's
  Playwright browser installed)
- Card samples use `course/play.html?hole=2&scoreCardDemo=eagle` or
  `course/play.html?hole=2&scoreCardDemo=albatross` under the Daily
  Challenge path. Demo cards are labeled and never saved as results.

## Overview and TGN preview

The Overview reporting period now controls both the sample Overview metrics
and the export-based Scoring Highlights panel. Both report relative to the
export date in the preview. Today at a glance remains the operational view.
All Time groups the activity chart into blocks rather than one bar per day.

The Daily Challenge homepage's TGN preview defaults to Last 7 Days and
offers All Time. Its four totals include saved official play. The feed is
limited to five posted results, one row per qualifying hole, with aliases
and the original device type when known. Pin Watch follows today’s Eastern Play 1 board independently of the totals period.
The static preview reads posted Play 1 results in the current browser and
updates across tabs, on returning to the homepage, and on a 30-second check.
Yesterday’s mark uses that browser’s previous posted result, with a labeled
four-foot sample when there is none. Add `?pinwatch=demo#tgn` to try a
closer shot or an ace without saving a score. An unposted round can
contribute to an aggregate but cannot appear on the public feed.

The public preview contains only two aggregate snapshots plus limited,
anonymized display rows. It does not load the private dashboard or the
attached database exports. Shot detail appears only when a finishing
hole-out distance and club are available. The current posted examples
have score context, not verified finishing-shot detail.

## Leaderboard reactions preview

Add `?reactions=demo#leaderboards` to the Daily Challenge homepage to try
sample results on every mode for today and yesterday. Those rows are only
rendered in the full leaderboard and cannot enter Pin Watch, the winners
summary, TGN, or any scoring path. Saved local posted results can also
receive reactions without the demo parameter. The Pages reaction state
is browser-local and uses a separate key for each course, date, mode and
result. The demo uses a separate namespace. It does not write to cPanel
or share reaction totals between devices.
