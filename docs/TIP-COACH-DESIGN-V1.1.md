# TIPCoach — Design System 1.1.0 reference implementation

17 December 2026 · GitHub Pages preview · TIPOS / Development.

Scope: only the root Coach shell, its presentation, browser identity, disclosure and validation. Master crest as favicon/install identity, unchanged product outline in lime. Public name TIPCoach. Universal normal-mode 64px minimum header (divider included), 36px crest slot, 20px/800 title, 12px descriptor, 16px gutter and 48px Products button; 24px main entry gap. Header can grow for enlarged text. Settings remains in product bottom nav. Products disclosure includes home + five products and identifies TIPCoach as Current; no shared login, storage or runtime dependency. Unsaved reflection changes are protected when leaving via the menu.

Manifest id/scope/start_url unchanged. Worker retains its explicit Coach-only allowlist and restricts cache cleanup to old Coach/known prior root caches; version bump precaches new CSS, menu JS and identity assets. Legacy source, Journal/state/import code, storage keys, saved records, other application paths, gameplay and database not modified.

Run `node tests/coach-phase2a-source.mjs` (54 checks passed locally). Dedicated Playwright suite adds exact header geometry at 320×568, 375×667, 390×844, 430×932, 768×1024, 1363×936, 390×600, 667×375, menu keyboard/open/close, current product, unsaved draft protection and identity asset response checks; existing journal and backup journeys retained. Local Chromium unavailable, so browser matrix must run in GitHub Actions or on a device. Confirm Pages deployment, pixel measurements, accessibility zoom/focus, cache upgrade and installed icon before approval. Do not represent preview as production-ready.
