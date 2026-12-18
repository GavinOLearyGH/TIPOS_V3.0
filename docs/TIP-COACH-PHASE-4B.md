# TIPCoach Phase 4B — metadata-informed recommendations

## Scope
Phase 4A navigation, universal TIPClubhouse menu, drill details and storage keys are unchanged. All 477 original drill records, developed instruction overlays and structured search metadata remain byte-identical. No new Journal ingestion or data migration. Other products are unchanged.

## Recommendation design
- Exact title lookup, curated golfer-language intent and positive metadata (symptom phrases, aliases, topic, family, recommendedWhen) combine with weighted matching. Frequently repeated words are less useful than distinctive terms. The original catalog remains fully browseable and saved-only filtering remains intact.
- Ask TIP prioritises a relevant initial practice and diverse families before additional variants. It shows up to three initially with a Start here practice goal; expansion is limited to 36 recommendations selected by relative relevance. Explore retains the complete catalog and pagination.
- Natural-language location, time limit, no-ball/no-load/no-equipment, club and surface context constrain automatic recommendations. Home searches do not return full range/green practices marked rehearsal-only; grass-required practice does not match a mat request. The user's explicit Ask filters further constrain the results.
- 23 strength items flagged as supervised or originally advanced remain in Explore but are not recommended automatically. The safety wording and negative/exclusion metadata are not indexed for positive matches. Explicit health red flags block recommendations. These are conservative rule-based constraints, not complete semantic interpretation, clinical assessment or individualized training clearance.
- Curated answers retain original professional-review notices and clarify when constraints prevent a match. No LLM, accounts, cross-product sync or medical diagnosis.

## Targeted QA comparison
The following developer-authored scenarios were used during tuning and are not a blind or independent accuracy benchmark. A pass means the top result is in the expected dimension and at least one of the first three has an expected title. Phase 4A 14/33; Phase 4B 33/33. A further metadata-derived coverage check evaluates the first symptom phrase for all 454 records not flagged for supervision or advanced preparation, requiring the intended dimension among the first three suggestions. Exact-title Explore lookup covers all 477 original IDs.

| Golfer question | 4A first result | 4B first result | 4A / 4B scenario |
| --- | --- | --- | --- |
| I hit my irons fat and thin | Brush After Ball | Brush After Ball | Pass / Pass |
| I hit behind the ball | Step Behind Throw | Tee Forward Drill | Miss / Pass |
| I miss short putts | Gate Putting Narrow | Gate Putting Narrow | Pass / Pass |
| I keep three-putting | Downhill Lag | Lag Ladder | Miss / Pass |
| My downhill putts go too far | Downhill Lag | Downhill Lag | Pass / Pass |
| I keep slicing my driver to the right | Driver Start Line | Driver Start Line | Pass / Pass |
| Why am I slicing? | Barrier Drill | Barrier Drill | Pass / Pass |
| I hit the toe of my driver | Driver Start Line | Driver Contact Drill | Pass / Pass |
| I cannot find the middle of the club | Approach Distance Control — Club or Lie Choice | Strike Ladder | Miss / Pass |
| I yank the club down | Approach Distance Control — Club or Lie Choice | Pause at Top | Miss / Pass |
| My swing feels rushed | Rope Swing Drill | Rope Swing Drill | Pass / Pass |
| My chips roll too far | Chip & Run Ladder | Landing Spot Towel Basic | Pass / Pass |
| I pitch the ball heavy | Brush After Ball | Tee Peg Pitch | Miss / Pass |
| I push my putts | Barrier Drill | Gate Putting Narrow | Miss / Pass |
| I misread breaks | No matches | High/Low Read Drill | Miss / Pass |
| I get stuck behind trees | Step Behind Throw | Recovery & Trouble — Landing or Start Window | Miss / Pass |
| I miss short putts on the practice green | Gate Putting Narrow | Gate Putting Narrow | Pass / Pass |
| I drove well but I miss short putts | Gate Putting Narrow | Gate Putting Narrow | Pass / Pass |
| I no longer slice but I miss short putts | Gate Putting Narrow | Gate Putting Narrow | Pass / Pass |
| My hips feel stiff | Hip Flexor Stretch | 90/90 Hips | Pass / Pass |
| I want upper back extension | Upper-Back Strength — Carry or Capacity Set | Foam Roller Ext | Miss / Pass |
| I want gentle spine mobility at home | Ankle & Foot Mobility — Breathing Mobility | Cat Cow | Miss / Pass |
| I want controlled core strength at home without weights in five minutes | Core Anti-Rotation — Controlled Strength | Dead Bug | Miss / Pass |
| I want stronger legs for golf | Wall Sit | Lower-Body Strength — Controlled Strength | Miss / Pass |
| I want more grip strength | Grip & Forearm Capacity — Controlled Strength | Plate Pinch | Pass / Pass |
| I want better rotational power | Rotational Power — Carry or Capacity Set | Rotational Power — Controlled Strength | Pass / Pass |
| I have 5 mins at home to improve my balance | Single-Leg Stability — Carry or Capacity Set | Balance Reach | Miss / Pass |
| I want max speed | Green Speed Calibration Circuit | Tempo Ladder | Miss / Pass |
| I want no equipment core strength at home | Core Anti-Rotation — Controlled Strength | Dead Bug | Miss / Pass |
| I don't know my normal wedge flight | Pitch Flight Windows | Trajectory Control — Baseline Rehearsal | Miss / Pass |
| I want to strengthen the side of my hips | Hip Flexor Stretch | Band Walks | Miss / Pass |
| I want a short split squat rotation | Ankle & Foot Mobility — Controlled Rotation | Split Squat + Rotation | Miss / Pass |
| I want an easy push-up | Barrier Drill | Wall Push-Up | Miss / Pass |

## Review
Recommendation wording and professional review remain pending. The approach is deterministic and limited to supported phrases and context. More independent user questions and coach/qualified movement-professional feedback should be used to refine the ranking before production.
