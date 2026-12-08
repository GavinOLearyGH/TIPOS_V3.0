# Daily Challenge admin preview

This static GitHub Pages demo uses generated results and browser-local changes. It does not load public or private scoring data, authenticate real admins, or write to the live API. There is no link from the game to this preview.

To exercise it, open Leaderboards, choose an Eastern challenge date and mode, and filter by visibility or device. View a result to see its original name. Hide this result updates the sample board, Today’s Leaders, and Yesterday’s Winners. Restore returns the original score and tie-break. Editing the display name changes only that result's public label. None of these actions resets or removes an attempt. Recent changes show the action, date, mode and reason.

The dashboard renderer is shared with the private cPanel build. The live data adapter and protected routes are deployed only on cPanel. The Pages preview contains no database export, credentials, or live data adapter. Overview and Daily Setup are still sample-only and are not enabled in the first live moderation release.

Run `node tests/admin-preview.mjs` from the repository root for the preview model and UI smoke checks.

## Test the organizer recap

Open **Results & Recap**. The default scope is the Springhaven Daily Challenge,
last seven Eastern calendar days, including today. Build, edit and copy a recap.
Switch to **Springhaven No. 6 Hole-in-One Challenge** to use the same screen
with the full one-day sample event. The event represents a completed day
(yesterday Eastern), not a playable or live event. It includes test retries, a
closest-to-the-pin tie and an ace. Practice, pending entries, wrong-hole
entries and attempts outside that event do not qualify.

Copied recaps are marked as sample results and are never sent by the dashboard.
Daily named highlights use visible posted results. Event named highlights use
confirmed, eligible results. The live admin is unchanged. No visits are shown
without session tracking.

Run `node tests/admin-recap.mjs` for the report model tests.
