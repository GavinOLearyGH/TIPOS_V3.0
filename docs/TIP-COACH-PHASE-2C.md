# TIPCoach Phase 2C — Ask TIP Experience
GitHub Pages preview only · TIP Design System 1.1.0

## Product changes
- Home has one immediately actionable question field and an Ask TIP primary button. Responses render inline, with a concise curated explanation, an actionable focus, three ranked original catalog items, and more results on demand.
- Two example questions submit immediately; direct Ask route, common golf questions, full Explore catalog and combined filters remain available. Exact original practice IDs remain stable. Going back from a recommended drill opened on Home returns to the question, answer and expanded results during the current page session.
- Tell Coach is secondary: Add a note, short prompt, optional structured details. No required journal setup. My Golf, recorded practice, favorites, import, backup, edit and recovery remain as in Phase 2B.
- Answers are determined by explicit golf issue rules and existing curated topics, not AI or swing diagnosis. Unrecognized queries get a clarification prompt; pain/injury queries do not get drills. General curated educational questions that do not identify a practice issue link to their topic instead of showing irrelevant drills. No automatic Journal analysis or new stored fields.
- All 477 original practices, data modules, original storage keys and historical data are unchanged. New answer module is read-only and precached for offline use.
- Header: replace edge-to-edge viewport-fit=cover with contain and default installed iOS status-bar style. Keep normal V1.1 row 64px, crest 36px, 16px horizontal gutters, and safe-area padding outside row. Mobile browser and installed PWA may report different insets; real iPhone review is required. Header product nav retains the current Pages-only TIPDaily link and production fallback.
- No other product or production/cPanel change. Base commit: 4e8a574e6b43184cd39ee055a1d9d6c855090609.

## Verification
Existing migration and 477-catalog checks retained. 100 source assertions passed in a source runner before deployment (plus independent Pages-link check in CI). GitHub browser suite covers previous routes/Journal/favorites/filters/offline/header, direct home question/answer, examples, no state changes from questions, expansion and back navigation, simulated top inset, and iPhone-sized WebKit. Verify actual Actions and Pages deployment for the release commit. Device emulation is not a physical iPhone or Safari status-bar screenshot. 
