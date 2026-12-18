# TIP Coaching Content Standard v1.0 — Phase 3A (proposed)
The Irish Par · TIPOS — Build the Player · TIPCoach
Status: editorial proposal, pending Gavin's approval and qualified coaching/fitness review. No product or curriculum changes in this branch.
Audited baseline: 62f4847a43e5fb87f141ea621daa3c52a3b48d3d (Phase 2C).

## Purpose
TIPCoach answers a golfer's question, offers an actionable practice recommendation, and builds understanding over time. A drill must be understandable without a photograph, GIF, animation, demonstration, or coach standing beside the golfer. This is a companion, not a diagnosis, medical service or replacement for qualified coaching.

## The catalog audit
All 477 current read-only inventory IDs were reviewed programmatically for structural completeness; representative records and 22 real-language questions were inspected. Content correctness for all 477 has NOT yet been individually reviewed.
| Dimension | Original drill | Template variation | TIP7 movement | Total |
|---|---:|---:|---:|---:|
| Swing | 30 | 72 | 0 | 102 |
| Skill | 75 | 108 | 0 | 183 |
| Stretch | 33 | 42 | 18 | 93 |
| Strength | 32 | 48 | 19 | 99 |
| Total | 170 | 270 | 37 | 477 |

270 records across 45 families (six entries per family) share generic success, cue and easier/harder content. The 37 TIP7 movement records have one instruction entry and no standalone safety/observation/equipment fields (some legitimately require no equipment). One duplicate title (Tee Height Ladder, two original IDs) must remain distinct. 144 records match a deliberately limited list of short/generic summaries; other vague summaries can exist. These are structural flags, not proof of coaching inaccuracy. No record is approved by this audit. See TIP-COACH-PHASE-3A-INVENTORY.csv.

## Required golfer-facing sequence
1. **Purpose / why:** one specific observable goal, how it relates to the golfer's question, and applicable conditions. No promised cure, guaranteed outcome, unsupported diagnosis or assertion that one cue works for everyone.
2. **What you need:** exact club, ball/rep count, equipment, location, surface, space and alternatives; explicitly state none where applicable. Distinguish no-ball from ball striking; never imply full swings or shots at home without an appropriate enclosure and safe clearance.
3. **Setup:** short numbered steps, starting position, reference line, distances, facing direction, handedness where relevant and a diagram-free description of where objects go. Use a clear target and safe soft markers; avoid rigid swing-path objects in strike zone.
4. **Execution:** action verbs in sequence, one action per step, how to start and finish, repetitions/sets/balls/rest, what to do on each attempt and between sets. Distinguish warm-up and scored repetitions. Terms such as low point, start line, carry, face/path, 9-to-3 must be explained in everyday language on first use. Do not mix multiple incompatible versions.
5. **TIP Says:** one simple, relevant external-task cue or comfortable movement cue. Avoid vague motivational filler, body-position overload, or treating a sensation as a universal fact.
6. **Feedback and success:** define exactly what to observe, where to observe it and how to score it. Give a meaningful attainable target if appropriate; not arbitrary precision or a claim of evidence-based threshold. Movement quality, comfort and control may be more appropriate than a score. State common mistakes and what to do if they occur. Dose must match the instructions and the success denominator.
7. **Adjust and transfer:** one easier version and one harder version of the SAME task; progress only with control and comfort. Specific transfer to another club/lie/target/round or movement goal. One optional short reflection question tied to the measured task.
8. **Safety:** relevant practical warnings beside the action; where to stop or seek qualified guidance. Golf instruction must not require an unsafe range setup; mobility and strength entries must specify appropriate support, load suitability, breathing, controlled pain-free range and stopping conditions where relevant. No generic exercise copied into a physical restriction or injury query. The app's pain/injury escalation remains.

## Content fields and data contract (proposed, not implemented)
| Field | Requirement |
|---|---|
| id | Original immutable ID (including v2 / v3 prefixes); never recycle. |
| title / dimension / skill / familyId | Distinct names, stable classifications; retain original title aliases and record links. |
| purpose / recommendedWhen / avoidWhen | Clear outcome, matching conditions, exclusions and uncertainty. |
| context / equipment / setup | Actual suitable locations, explicit equipment/none, ordered setup. |
| execution / dose | Exact numbered actions with coherent count, timing and rest. |
| cue / observations / commonMistakes | Concrete task cue, observable feedback, correction/reset. |
| successCriteria / easier / harder / transfer | Observable scoring or quality, controlled progressions and specific on-course use. |
| journalPrompt / safety | Optional lightweight reflection, practice-specific safety and stop conditions. |
| provenance / contentRevision / status | Source ID, original content version, developed content revision, editor, review role, reviewer/date/decision only when real. |
| media | Optional owned/licensed visual or video tied to a setup or action. Never a dependency for the core instructions. |
Prefer an additive content overlay keyed by original ID, validated and merged for presentation. Keep originals read-only and retained, no change to Journal or favorites keys, IDs, backup compatibility, TIP7/TIP9, or other products. An editorial state must not silently delete a practice; Browse inventory and approval for recommendations are separate. A future editorial UI is not required for Phase 3B.

## Review and publication gate
Score each of eight criteria independently: purpose/relevance, setup/equipment, execution/sequence, coherent dose, observable feedback, appropriate cue, adjustments/transfer, and safety. 0 = absent/contradictory, 1 = present but ambiguous or generic, 2 = actionable, consistent and specific. Maximum 16. Score is an editorial signal, not clinical validation; threshold for Developed is 16/16 with no blockers. Keep reviewer notes and revisions.
Hard blockers: wrong practice context; contradictory instructions or dose; undefined scoring window; unsafe obstacle, unsupported medical claim or exercise for unresolved pain; invented approval; change/loss of original ID; dependency on missing media; mismatch between query and recommendation. A blocker prevents approval regardless of score.

Statuses:
- Original: existing catalog, not professionally reviewed. Visible in Explore; not represented as approved.
- Developed: editorial draft meeting standard, awaiting professional sign-off; preview/test with explicit wording, not represented as approved.
- Reviewed: named appropriate qualified golf coach or qualified movement/fitness professional signs off actual revised content, context, scoring and safety. Changes affecting instruction reset the review.
- Published: product owner authorizes the reviewed revision for recommendation use. UI distinguishes reviewed from legacy when appropriate.
Do NOT mark the 30 pilot items reviewed or published during drafting. If no published match exists, provide a safe useful explanation/clarifying question and optionally explicitly labelled catalog matches; no fabricated "best" recommendation. Until Phase 3C, current Pages behavior stays unchanged.

## Ask TIP recommendation contract for Phase 3C (planned)
- Parse sport/task context before symptom. Distinguish driver vs iron vs wedge vs putter; full swing vs short game vs putting. Distinguish speed of club or green; grip orientation vs grip capacity; heel/toe strike vs foot anatomy; target choice vs mechanical swing change.
- Match observable issue, eligible practice location, equipment and time; rank specificity and editorial status ahead of loose word overlap. Do not infer exact cause from a one-sentence question. If ambiguity would alter recommendation, ask one short follow-up before recommending.
- Provide concise "TIP Says": acknowledge issue, possible factors without diagnosis, one next focus, 1–3 genuinely relevant drills with one sentence explaining WHY each is selected. Separate optional more catalog results.
- Clear subject-specific safety gate for pain, injury or medical concerns; never diagnose or prescribe exercise based on pain. Unknown/off-topic question: clarify or acknowledge scope instead of dumping keyword matches.
- No automatic Journal analysis yet; Phase 3E requires explicit design and privacy review. User-entered Ask text must not silently become a Journal entry.

## First 30 flagship drills — Phase 3B queue
The order is an editorial proposal, not evidence of usage demand (no usage analytics were consulted). All 30 IDs already exist in the catalog. 12 Swing, 12 Skill, 3 Stretch, 3 Strength. Selection deliberately covers common golf questions, one template and one native movement pattern to exercise the standard.
| Priority | Dimension | Original title | ID | Focus | Editorial task |
|---:|---|---|---|---|---|
| 1 | Swing | Brush After Ball | `v2:SW-021` | Fat or thin iron strikes | Define exact low-point reference, club, observation and measurable contact result. |
| 2 | Swing | Tee Forward Drill | `v2:SW-022` | Fat irons; low-point progression | Clarify tee position, whether brush/clip is intended and safe setup; distinguish from Brush After Ball. |
| 3 | Swing | Heel/Toe Spray | `v2:SW-024` | Heel or toe strikes | Specify face marking method, safe equipment and center-contact assessment. |
| 4 | Swing | Barrier Drill | `v2:SW-015` | Outside-in path / slicing | Specify soft barrier, handedness, spacing and observable result; do not prescribe it for every slice. |
| 5 | Swing | Start Line Gate | `v2:SW-018` | Ball starts off line | Explain target and start-line reference safely; distinguish direction and curve. |
| 6 | Swing | Driver Start Line | `v2:SW-026` | Driver starts off line | Define safe distant target window, score start line separately from final dispersion. |
| 7 | Swing | Driver Contact Drill | `v2:SW-027` | Driver face contact | Specify golf-appropriate face marker, tee setup and strike-location feedback. |
| 8 | Swing | Tee Height Ladder | `v2:SW-025` | Driver launch / tee height | Differentiate swing record from Skill version; define height comparison, no universal optimum. |
| 9 | Swing | Smooth 7i Tempo | `v2:SW-003` | Rushed iron tempo | Describe rehearsal, pace and observable consistency using the same club. |
| 10 | Swing | Alignment Stick Box | `v2:SW-006` | Setup and alignment | Clarify target line versus feet/shoulder line, left/right handedness and safe stick placement. |
| 11 | Swing | 9-to-3 Drill | `v2:SW-011` | Controlled partial swing | Define 9-to-3 positions in plain language, controlled range and contact feedback. |
| 12 | Swing | Speed Without Chaos — Baseline Rehearsal | `v2:SWX-12-01` | Clubhead speed / controlled baseline | Develop one named and measurable practice from generic template; no unsafe maximum-speed prescription. |
| 13 | Skill | Gate Putting Narrow | `v2:SK-001` | Short putt start direction | Resolve contradictory putter-head vs ball gate setup; make ball gate the primary scored task. |
| 14 | Skill | 3ft Circle | `v2:SK-004` | Short putt reliability | Specify radius, number of stations, routine, scoring and adaptation. |
| 15 | Skill | Lag Ladder | `v2:SK-009` | Lag putting / distance control | Define distances, finish zone, repetitions and score. |
| 16 | Skill | Downhill Lag | `v2:SK-012` | Downhill first-putt pace | Define slope/target, distance sequence and leave zone; distinguish lag variants. |
| 17 | Skill | High/Low Read Drill | `v2:SK-016` | Green read and pace | Clarify high/low target and planned start line; do not conflate pace with read. |
| 18 | Skill | Landing Spot Towel Basic | `v2:SK-041` | Chipping landing spot | Define towel placement/size, club/lie and first bounce vs final roll. |
| 19 | Skill | Chip & Run Ladder | `v2:SK-027` | Chip and run | Reconcile multiple rollout targets with one landing spot; specify dose and score. |
| 20 | Skill | Pitch Flight Windows | `v2:SK-045` | Pitch height/control | Define safe target windows and what to observe; avoid assuming strike problem is loft choice. |
| 21 | Skill | Wedge Matrix | `v2:SK-047` | Wedge distance gaps | Define carry measurement, club/target sequence and record format. |
| 22 | Skill | Bunker Entry Line | `v2:SK-061` | Greenside bunker escape | Clarify sand line positioning, no-ball rehearsals vs balls, and entry/exit measures. |
| 23 | Skill | Center Green Challenge | `v2:SK-053` | Approach/course decisions | Define playable target, dispersion and scoring without treating target choice as mechanics. |
| 24 | Skill | Driver 3W Hybrid Choice Test | `v2:SK-070` | Tee club choice / 3-wood comparison | Define comparable attempts with each club; distinguish equipment selection from strike diagnosis. |
| 25 | Stretch | 90/90 Hips | `v2:MB-005` | Comfortable hip mobility | Describe starting position and side changes in ordinary language; use pain-free option and qualified movement review. |
| 26 | Stretch | Open Books | `v2:MB-002` | Thoracic mobility | Specify supported setup, range and breathing; qualified movement review. |
| 27 | Stretch | Ankle Rocks | `v3:movement:ankle-rocks` | Ankle mobility / warm-up | Expand one-line TIP7 cue into standalone instructions, support, time and movement-specific safety. |
| 28 | Strength | Dead Bug | `v2:ST-001` | Trunk control | Describe setup, alternating limbs, controlled range and observable endpoint; qualified fitness review. |
| 29 | Strength | Glute Bridge | `v2:ST-010` | Hip strength | Define setup, comfortable movement, breathing and quality criteria; qualified fitness review. |
| 30 | Strength | Pallof Press | `v2:ST-004` | Resisted rotation control | Specify equipment, support, load selection and no forced resistance; qualified fitness review. |

## Family redevelopment
For every one of the 45 six-entry families, develop a single coherent foundational task, then verify each variant is a meaningful distinct iteration: baseline, feedback, constraint, variable/decision, one-ball/transfer, scored pressure where appropriate. Movement families may instead use controlled range, support, tempo/load and capacity progressions; never force ball-practice language onto exercise entries. Keep all six original IDs and links; if two variants are materially equivalent, link them in family navigation and mark the distinction rather than deleting them. Review time/space data and ensure a "home" label does not imply hitting balls indoors.

## Phase 3B delivery acceptance
30 draft content overlays keyed to existing IDs; each has clear named goal, complete setup, numbered instructions, dose, cue, feedback, adaptations, transfer and safety. Run consistency/ID/duplicate/required-field checks and manual read-aloud test using each drill without images. Preserve all 477 records in Explore and existing saved drill/Journal links. Start with two reference drafts, obtain coaching feedback, then finish the remaining 28. Only after owner approves scope should a separate Pages preview be built. Phase 3C test cases are in TIP-COACH-PHASE-3A-SEARCH-REVIEW.md. No physical-device or in-person instructional validation is implied.

## Later work
3C recommendation intelligence and quality gate; 3D complete family redevelopment and remaining movement/individual text; 3E optional personal history/context; 3F original media that adds instructional value. Future admin catalog can expose content status, source ID/version, reviewer notes, family relationships and search test outcomes without altering the player experience.
