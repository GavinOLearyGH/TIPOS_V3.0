# Shared custom Events staging

This service is separate from the hosted TIPmas service and Daily Challenge.
It reuses the catalog, event lifecycle and server-replayed shot rules from the
existing organizer and playable events. It never seeds the built-in rehearsals,
accepts a Pages score snapshot, or writes to the Daily Challenge or TIPmas
tables. Keep this on its staging branch until a release is requested.

## Storage and isolation

- `tip_custom_event_state` contains one transactional record per standalone
  event or multi-activity series. Each activity keeps independent player and
  attempt maps within that record. A leaderboard is calculated from accepted
  shots for the activity ID, never the hole number.
- `tip_custom_event_route` maps public event, series and activity IDs to
  their owning record. The IDs and links are stable across service restarts.
- MariaDB locks the owning record for each write and commits it in one
  transaction. SQLite runs local tests with the same schema and transaction
  behavior. An attempt ID is idempotent within an activity and player.
- Public routes serve published events only. The authenticated organizer API
  owns draft changes, publish, duplicate, archive, restore and draft deletion.
  Shared link covers use a preset or hosted HTTPS image.

## Browser verification

Use Node 24 and Playwright Chromium. Run
`node tests/custom-events-shared-browser.mjs` for the SQLite path. The test
starts a local server and opens separate mobile browser profiles with separate
cookies and storage. It publishes two No. 6 events, records real server-scored
shots in both, then checks the boards from both profiles and after a restart.
It also verifies a multi-activity unlock and independent activity boards.

For the same test against MariaDB, point it at a disposable instance with
`TIP_CUSTOM_MARIA_SOCKET` or `TIP_CUSTOM_MARIA_PORT` (loopback only) plus
`TIP_CUSTOM_MARIA_DATADIR`. Set `TIP_CUSTOM_MARIA_USER` if needed and
`TIP_CUSTOM_MARIA_PASSWORD_FILE` for password auth. Install `mysql2` or set
`TIP_MYSQL_MODULE` to the absolute installed `mysql2/promise.js` path.
The test creates and removes a randomly named schema and limited local account.
It verifies that account cannot read Daily or TIPmas fixture tables and that
their schema and data are unchanged after the run.

## Host integration after staging approval

Provision only `shared/schema.sql` in the custom Events database. Give the
service account SELECT, INSERT, UPDATE and DELETE on those two tables only.
Pass a dedicated pool to `openCustomEventMaria`, build the service with
`makeSharedEvents`, and mount `sharedEventHTTP` under the game root at
`api/custom-events/`. Pass the canonical origin for HTTPS. On the cPanel
host route the request suffix to this handler without changing
`api/events` (TIPmas), the Daily routes, or their connections.

Advertise `sharedEvents=true` in the *custom Events* client configuration
only when that origin serves the new API. The checked-in Pages configuration
keeps it off. Keep the server modules and SQL out of public static delivery.
The default organizer bearer key is separate from player access and is not
embedded in public JavaScript. No payment routes or production ZIP are included.


## Hosted TIPmas recap parity

For the combined cPanel organizer, set `hostedTipmasSeries` to the existing
event ID and `hostedOrganizerSession=true` on the organizer's host config.
Both settings stay off on Pages. Mount the custom organizer POST at
`admin/api/custom-events` with the existing admin session verifier, and mount
its public player routes under `api/custom-events/`. The admin path is
required because the existing session cookie is scoped to `/admin/`. The
hosted TIPmas organizer stays at `admin/api/events` and only receives read
actions from the new UI. Its public URLs stay under `tipmas-build/events/`.

Run `tests/hosted-tipmas-recap-parity-browser.mjs` against extracted cPanel
source to check coexistence and exports. Set `TIP_TEST_CPANEL_SOURCE` to the
extracted app root, and `TIP_TEST_TLS_KEY` and `TIP_TEST_TLS_CERT` to a
disposable local HTTPS certificate pair. If needed, use
`TIP_PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` as for the shared browser test.
The test uses a disposable database, the existing admin sign-in handler,
and the shipped TIPmas service. It never calls production.


For playing setup in the hosted Activities tab, wrap the existing protected
TIPmas organizer callback with
`enrichHostedTipmasAdmin(body => tipmas().then(host => host.admin(body)), tipmasCalendar())`.
Use the same calendar factory already used by the live host. This adds course
setup and closing timestamps only on the authenticated `series-list` response.
Do not use it in the public API or change the calendar, scorer, or data model.
