# TIPCoach Phase 3B — two flagship drill instruction previews
GitHub Pages preview only. Design System 1.1.0; baseline 62f4847a43e5fb87f141ea621daa3c52a3b48d3d.
## Scope
- Brush After Ball (`v2:SW-021`) and Gate Putting Narrow (`v2:SK-001`) get text-first, mobile-friendly developed instructions using the Phase 3A [proposed standard and reference drafts](https://github.com/GavinOLearyGH/TIPOS_V3.0/tree/tipcoach-phase3a-content-standard/docs).
- Original curriculum and search/ranking are untouched. A presentation-only module, `coach-phase2a/developed-drills.js`, maps exactly two existing IDs to content revision 3B.1. It does not replace data in the catalog, add drills, migrate Journal entries or change saved-drill IDs.
- Result rows identify the two updated instructions and a short reason to open them. Detail separates purpose, consistent dose, equipment, safety before setup, numbered setup/execution, one TIP cue, specific success criterion, observations, troubleshooting, easier/harder, transfer, and optional linked reflection prompt. There are no media dependencies or new state fields.
- Brush uses nine balls in three sets of three, with three no-ball rehearsals and a proposed 6/9 low-point/contact goal. Gate uses fifteen putts in three sets of five, a ball-width gate (not a putter-head gate), separate start/finish scoring and proposed 12/15 clean gate starts. Distances/criteria are editorial draft practice parameters, not guarantees or verified professional advice.
- Both carry explicit Developed preview / Professional review pending. No claim of professional review, publication approval, or actual instructional outcome. The other 475 entries render using the existing content. Search intelligence and expanded content development are future phases.
- Existing Journal practice reflections receive a more specific placeholder for these two IDs; the actual storage, edit/save handlers, and backup format remain unmodified. Existing links and favorites use original IDs. Full catalog still has 477 entries.
- Service worker cache version updated and new presentation module explicitly precached; other product paths remain excluded. If older cache is still active, refresh or reopen the preview.
## Verification
153 source checks passed in the pre-push runner; CI re-runs those checks plus independent nav check and Chromium/iPhone-sized WebKit browser tests. The suite tests detailed instruction, original IDs, mobile layout, safety, previous history intact, pilot linked practice save, legacy drill fallback, catalog count, and offline access. Confirm actual workflows for this release. Actual physical device and professional instructional review remain pending.
## Release limits
No change to TIPDaily, TIP7, TIP9, TIPWars, the production website or deployment there. Only the TIPCoach Pages preview. Remaining 28 pilot records and Phase 3C relevance improvements intentionally deferred.

## Preview polish following golfer feedback

- The two reference drills use shorter, more direct coach-style wording; numbered layout, equipment, dose, targets and safety checks retained. Content revision 3B.2; professional review remains pending.
- The user-facing action is **Add note**, including the original curriculum renderer, Tell Coach, and My Golf. This does not rename the stored `reflection` field or change any historical record.
- Primary navigation: Home, My Golf, Saved drills. Saved drill detail and its note form retain the originating navigation tab and back link. Settings and all backup/recovery actions remain under My Golf.
- All 477 catalog records, the favorite IDs, original V3 state, Coach Journal structure and other products remain unchanged. No changes to ranking or automatic Journal analysis.
