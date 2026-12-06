# Daily Challenge admin preview

This static GitHub Pages demo uses generated results and browser-local changes. It does not load public or private scoring data, authenticate real admins, or write to the live API. There is no link from the game to this preview.

To exercise it, open Leaderboards, view a result, and choose Hide this result. The selected board, Today’s Leaders, and Yesterday’s Winners all use the same filtered rankings. Restore returns the original score and tie-break to the public views. Editing a display name only changes that sample result's label. None of these actions resets or removes an attempt.

For a production implementation, keep moderation, authorization, audit records, and filtering on the scoring server. The sample browser state is not a production data store or access control. Count browser IDs as browsers, not people, and only display metrics that the live service actually records.

Run `node tests/admin-preview.mjs` from the repository root for the preview model and UI smoke checks.
