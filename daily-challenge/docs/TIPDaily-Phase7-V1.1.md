# TIPDaily Phase 7 — release candidate
Baseline: 959c90d68b4641769d12f540157412246069b734 (approved Phase 6). Design System 1.1.0. Pages only. Production hold until after TIPmas and separate explicit approval.
- Fix mobile-only shortcut ordering and duplicate Standings scroll tracking; Home → Play → Practice → Standings → TGN in document order. Standings links directly to the existing full board; leaders summary remains in its existing place with its existing link and day filters. Manual scrolling has boundary hysteresis; explicit taps retain selection until actual scrolling. No card reordering, new route, scoring, data, persistence, engine, admin or TIPmas page change.
- Phase 7 checks source allowlist, current and previous phase browser suites, checksums, manifest identifiers and isolated admin sample catalogue/reporting. No live data mutations. Existing browser-local Pages mode remains distinct from production.
- Production gate: compare actual cPanel bytes to the pinned candidate and production-only adapters, preserve live API/PHP, database, configuration, identities and event assets. Correct production social canonical URL/image and confirm intended product links; use targeted update package only after approval. Retain server backup and existing old release, do not replace DB or clear player storage. Verify on physical iOS Safari/Android Chrome, existing installed PWA and native share in real devices, no test competitive posting. Never publish during TIPmas.

## Read-only production observation (17 Dec 2026 Eastern)
Live home reports build `0.3.0-9addc4a4ad`, shared official leaderboards, `daily/home.mjs?v=tgn-layout` and `daily/tgn-live.mjs?v=6-scorecard-events`. The Pages baseline is `0.3.0-8fab16d21f`, browser-local and uses the preview TGN module; the live build ID was not present in the current repository release directory listing. This is a **No-Go for production** until a current production source snapshot is obtained and only the approved presentation overlay is reconciled and revalidated against it. No production package or uploads in Phase 7.

## V1.1 candidate component — mobile section navigation

Status: **TIPDaily implementation approved for final Pages testing; optional candidate for future reuse, not a universal requirement.** No other product repository is changed. This is a homepage section shortcut bar, not the universal product switcher and not a gameplay toolbar.

### Anatomy and destination mapping

The five labelled links follow the order of their actual targets in the existing homepage. No content cards are reordered.

| Position | Label | Outline icon (20 × 20 CSS px, 24 × 24 viewBox) | Destination |
|---|---|---|---|
| 1 | Home | House | Top of homepage (`#tipdaily-home`); conditions, leaders/winners, published events and What's New stay in their original order. Home selected by default; no empty event shortcut or placeholder. |
| 2 | Play | Golf flag | Today's challenges (`#tipdaily-play`); existing Play 1, 3, 9, 18 order |
| 3 | Practice | Concentric target | Practice heading (`#practice-title`); existing Choose a Hole, Driving Range and Cross Country options |
| 4 | Standings | Trophy | Full leaderboard heading (`#leaderboards-title`); existing upper leaders/winners summary and its View full standings link remain in their original place and retain the selected day |
| 5 | TGN | Newspaper | TIP Golf News heading (`#tipsn-title`); explanatory empty state if TGN is not available |

### Dimensions and appearance

- Fixed bottom, full viewport width; content row maximum width 560 CSS px, centered; 2px grid gap. Adaptive equal-width columns, minimum track size of max(48px, 3.55rem), constrained to available width; wrap for large text rather than horizontal overflow.
- Each link has a 52px minimum height and 8px radius, 5px vertical/2px horizontal internal padding and a 4px icon-to-label gap. Icons use rounded strokes (1.8 units), no fill, inherited currentColor. Labels are Inter/system sans, 0.75rem (12px at the default root size), 1.2 line height, weight 650 inactive / 800 active; wrap long text. These are CSS design values, not fixed physical-device dimensions.
- Surface uses existing `--panel`, `--ink`, `--muted` and `--line` tokens, with a 1px top border and subtle upper shadow. In Springhaven, active fill is `--club-blue` and text/icon white; otherwise use the scoped soft-blue/background and ink tokens. No seasonal branding changes.
- Only one selected link receives `aria-current="location"`, the active fill and heavier weight. Inactive links have no aria-current attribute. The accessible landmark is labelled "TIPDaily sections"; icons are decorative (aria-hidden) and the visible link label provides its accessible name. Keyboard focus uses a 2px gold inset outline.

### Scroll, focus and visibility contract

- Tap a link to select exactly that section, navigate directly to its existing anchor and focus the target without a second scroll. Home explicitly returns to scroll position zero and focuses the existing mobile header. The implemented transition is immediate (not a forced animated scroll), so rapid taps or widely separated sections do not sweep through intermediate active states and reduced-motion users are respected. Modified clicks keep normal anchor-link semantics. No new app routes or history entries for ordinary taps.
- Scroll tracking runs at most once per animation frame. Track each real section once, omitting hidden/unrendered sections. The upper leaders summary is deliberately not a second Standings anchor.
- Use a 100px viewport reference line with directional hysteresis: forward switching only after the next anchor reaches 84px or above; backward switching only when the current anchor reaches 116px or below. This is a 32px boundary dead band. At the document start (within 16px) select the first visible destination; within 3px of the end select the last visible destination. A tapped selection remains selected until the scroll position moves more than 3px. Use the first visible destination when no earlier section has been reached.
- Monitor publication visibility; temporary event cards appear only when published and have no permanent shortcut or empty-event placeholder. The existing TGN empty state remains accessible. Keep original event buttons, filtering, publishing and gameplay unchanged.
- Apply on the mobile homepage only: viewport width at most 650px, or coarse-pointer landscape through 960px wide / 600px high. Remove the enhanced nav, listeners and temporary DOM changes when returning to desktop. Do not mount the bar on active gameplay, practice play, event gameplay, administration or desktop.
- Bar padding is 5px top, 5px plus bottom safe-area inset, and at least 8px or the relevant horizontal safe-area inset on each side. A ResizeObserver reserves measured bar height plus 28px at the bottom of the homepage (68px fallback before measurement). The bar is capped at 45dvh with internal overflow available for exceptional text scaling/short-height layouts. The normal 5-link row is not an overlay over the final content; the reserved scroll space allows it to be brought above the bar.
- Reuse guidance: derive the destination order from each product's actual document, use a single anchor per section, retain existing journeys and data, and omit the bar where it is not useful. A future V1.1 shared component would need product-specific approval and device acceptance; this specification alone does not change or mandate the other apps.

### Verification evidence and remaining manual checks

Previously tested pre-Home runtime: commit `22bec9a185bb4cbd9940b0e74da439a1d6f3e3b0`. Previous isolated CI: https://github.com/GavinOLearyGH/TIPOS_V3.0/actions/runs/50196471002 (20/20 successful jobs).

- Phase 7 ordered stable section navigation suite passed at 320×568, 375×667, 390×844, 430×932, 390×600 and 667×375 touch viewports: five ordered links, every target focused and in viewport when tapped; exactly one matching selected link throughout forward/reverse scroll, boundary dead-band checks, and preservation of the leaders-summary Yesterday filter/full board link. No horizontal page overflow or forbidden live writes in these tests.
- Phase 2 mobile-hub tests passed for those six sizes: bottom bar within viewport, each of five rendered tap targets at least 48 × 48 CSS px, original homepage/card order, short landscape, original published TIPmas fixture states, desktop removal and 200% text reflow. Phase 7 confirmed desktop bar absence at 768×1024 and 1363×936. Phase 5 challenge/practice/fullscreen tests confirmed unobstructed HUD/ball interaction; the bottom nav script is scoped to `main.daily-home` on the homepage.
- Safe-area CSS, dynamic content reservation and gameplay exclusion are source-verified. Physical iPhone Safari/installed PWA and Android Chrome checks are still outstanding: real notch/home-indicator clearance, toolbar expansion/collapse, touch scroll feel, reachability of the final homepage item, 200% accessibility text, rotation and navigation to gameplay/fullscreen/back. These are required before production release.
- Source files: `daily-challenge/daily/tipdaily-home-v1.1.js`, `daily-challenge/daily/tipdaily-home-v1.1.css`, `tests/tipdaily-phase7.browser.spec.mjs`, `tests/tipdaily-phase2.browser.spec.mjs`. The final Home-shortcut refinement changes only the mobile section-navigation script and its cache version; the previous runtime evidence is retained and the updated Phase 2/7 regression suites verify the replacement.

The Home shortcut keeps the active state during scrolling through the conditions, winners and published notices; Play is the next permanent scroll anchor. The revised regression suite tests the five-link order, scroll-to-zero and focus, temporary published/unpublished event states, and unchanged original card order.

Production remains deferred until after TIPmas and explicit approval, including reconciliation with the current live release. No production ZIP or deployment.
