# One-day Hole-in-One template · Springhaven No. 6 test

The player preview on GitHub Pages is **unranked**. Pages is static and does not
connect to the live cPanel app. Use the separate local test service for a real
QR-code test, shared standings, and a three-attempt charity duplicate.

## Run the isolated test from the repository root

Use Node 24. This service uses built-in SQLite and does not require the live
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
