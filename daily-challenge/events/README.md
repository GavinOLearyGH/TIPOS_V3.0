# One-day Hole-in-One template · Springhaven No. 6 test

## Rehearse entirely on GitHub Pages

Open [Events](https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/events/admin.html).
**All Events** is the default. Narrow the list by activity type, status or search.
**Add Event** opens the matching setup form. Draft cards can be published directly.
**View Event** opens the shared workspace with Overview, Activities, Share,
Leaderboards, Results & Recap, and Settings.
The optional **Public title** and **Player welcome** appear on the QR landing
page. The organizer-only name does not go in new share links. If the public
fields are blank, guests see a plain title and a short explanation of how to
play. Scheduled, open, and closed pages have different next steps. Drafts and scheduled
events can be edited before scoring starts. Duplicate copies settings to a draft
with fresh IDs and no scores. Only unplayed drafts can be deleted. Completed
events can be archived or restored without removing results or player links.
Built-in TIPmas rehearsals are read-only from this organizer.

The Pages organizer, player, and clubhouse board use the same browser-local
workspace. A QR carries the published setup to another phone, not players or
standings. A score recorded on another phone remains on that phone. No Pages
test contacts the cPanel app. The unranked organizer preview never records a
score, while a published rehearsal shows attempts, personal bests, and its
browser-local standings. To test true cross-device standings, use a shared
scoring service or the later link-only live pilot.

## Rehearse TIPmas unlocks

Open [Multi-Activity](https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/events/admin.html?tab=multi)
and choose **Add Event** to schedule 2–12 par 3s. For a short test, set the
activity unlock times a few minutes apart and publish before the first one.
The player view follows those dates in the selected timezone. Locked days
withhold their hole reveals. Unlocked activities stay open until the common
closing time, with a separate leaderboard for each. No organizer clock can
override the schedule. Share one player link or QR for all activities, and use
the event recap or CSV for activity totals and individual leaderboards. The
shared copy carries event setup and schedule, not browser-local scores.

Run `node tests/event-multi-activity.mjs` for timing, scoring isolation and the
12-activity model check.

## Run the isolated test from the repository root

Use Node 24. The existing one-day test service uses built-in SQLite and does not require the live
database, its schema or credentials. Use an empty test directory outside the
repository for the SQLite file.

```sh
mkdir -p ../tip-event-test-data
export EVENT_ADMIN_TOKEN="$(node -p "require('node:crypto').randomBytes(24).toString('hex')")"
printf 'Local organizer key: %s\n' "$EVENT_ADMIN_TOKEN"
EVENT_DB=../tip-event-test-data/scoring.sqlite EVENT_SEED_NO6=1 EVENT_SERVE_FILES=1 \
  node daily-challenge/events/server.mjs
```

Open http://localhost:8787/daily-challenge/events/admin.html and enter the key.
The seed creates a link-only, unlimited, calm-wind test on Springhaven No. 6
through the end of the Eastern calendar day. It runs only when the test
database has no events. To create another one-day event, use the organizer
screen to pick the hole, tee, pin, and fixed conditions, then preview and publish.

To test on two phones on a trusted local Wi‑Fi network, start the same command
with `HOST=0.0.0.0`. Open the organizer page using the computer's LAN address
instead of localhost **before** generating the QR. The QR encodes that exact
address. Keep the service off the public internet unless it is explicitly
hosted as an HTTPS staging service. The computer's firewall and network must
allow traffic to the port. Alternatively open the player link in two
independent browser profiles on the same computer.

1. Scan, join under two different names and take shots. Both boards should
   show the same best entries. Water or OB uses an attempt but doesn't rank.
2. Duplicate the event, name it for a mock charity, set its same-day window
   and a limit of 3, save and publish. Its QR and initially empty board are
   different from the first event.
3. Inspect recap, export CSV, then close scoring. The player link and the
   clubhouse board continue to show final standings.
4. Test before opening and after closing. A test completed during a brief
   window can be recovered by retrying the same accepted submission.

The pilot remembers a display name per event and browser. The attempt cap is
per browser, not cross-device identity verification. An official Ace Card is
issued only after the separate scoring service records the actual hole-out.
The Pages shot demo never submits a score. Do not deploy these files to cPanel
as part of this test.

If a dedicated HTTPS staging host becomes available later, run the API only
(`EVENT_SERVE_FILES` unset), persist `EVENT_DB`, configure
`EVENT_ORIGINS=https://gavinolearygh.github.io`, and set the staging origin in
`config.mjs`. Leave the live origin out of the environment and config.

Run `node tests/event-one-day.mjs` for the isolated API and actual Hole 6 ace
replay test.

Guest introductions are course-neutral. Event hole labels use the selected
catalog entry (an optional `eventLabel` or the hole name), so new venues do
not need their own landing-page templates.

Event editors can pick an optional cover and open **Preview player page** before
saving or publishing. The visual preview does not start play or save scores.
Course imagery resolves by the stable hole catalog ID. Add a wide in-game WebP
under `events/images/` and register its filename and alt text in `event-art.mjs`.
The TIPmas cover is original holiday art. The No. 6 and No. 9 images are captures
from the game renderer. Locked activity cards do not display or fetch hole
images, and layouts remain image-free when art is unavailable.

### Event covers on Pages

The single- and multi-event editors support a built-in cover, a local image upload for design rehearsal, or a public HTTPS image URL. Uploads are center-cropped and stored in the organizer’s browser. To show custom art to guests scanning the QR, host the image publicly and choose **Link a hosted image**. Links carry only the image URL, never the uploaded bytes. Preview and apply the cover before saving the event.

## TIPmas first-shot format on Pages

Each player's first accepted tee shot on the current pin supplies their hole
leaderboard and overall tournament score. Water and out-of-play first shots
receive a 1,500 ft score penalty and still count toward completing all twelve.
Unlimited repeats can improve the player's personal best or earn an Ace Card.
They don't replace the recorded tournament shot. Unranked play-outs leave both
records untouched. Old pin archives and other events keep their original rules.

These changes are for the browser rehearsal. They do not schedule the live
event or connect Pages to the cPanel database.

## Event-only play styling

TIPmas shares its palette and masthead decoration between the event pages and
the event play screen through `theme-presets.css`. The play skin is scoped to
the event theme marker, not the player's saved club theme. Add future event
presets there and apply them only to the corresponding event. Keep control
geometry and shot feedback in the shared game stylesheet.
