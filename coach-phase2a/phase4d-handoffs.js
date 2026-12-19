/* Pages-only TIPOS handoff contract v1.
 * Reviewed technical mappings from original Coach IDs to existing target content.
 * No personal text, Journal, scores, identities, state or completion data in URLs.
 */
import {getDrillSearchMetadata} from './drill-search-metadata.js';
const TIP7='https://gavinolearygh.github.io/TIP7_v0.1/';
const TIP9='https://gavinolearygh.github.io/TIP9_v0.1/';
export const MOVEMENT_MAP=Object.freeze({
  "v3:movement:90-90-hip-switches": {
    "key": "90-90-hip-switches",
    "name": "90/90 Hip Switches",
    "days": [
      1,
      3,
      5,
      7
    ]
  },
  "v2:MB-005": {
    "key": "90-90-hip-switches",
    "name": "90/90 Hip Switches",
    "days": [
      1,
      3,
      5,
      7
    ]
  },
  "v2:MB-010": {
    "key": "adductor-rock-back",
    "name": "Adductor Rock-Back",
    "days": [
      3
    ]
  },
  "v2:MB-018": {
    "key": "ankle-rocks",
    "name": "Ankle Rocks",
    "days": [
      3,
      7
    ]
  },
  "v3:movement:ankle-rock": {
    "key": "ankle-rock",
    "name": "Ankle Rock",
    "days": [
      5
    ]
  },
  "v2:MB-024": {
    "key": "ankle-rocks",
    "name": "Ankle Rocks",
    "days": [
      3,
      7
    ]
  },
  "v3:movement:ankle-rocks": {
    "key": "ankle-rocks",
    "name": "Ankle Rocks",
    "days": [
      3,
      7
    ]
  },
  "v2:MB-001": {
    "key": "cat-cow",
    "name": "Cat-Cow",
    "days": [
      1,
      3,
      5,
      7
    ]
  },
  "v3:movement:child-s-pose-reach": {
    "key": "child-s-pose-reach",
    "name": "Child's Pose Reach",
    "days": [
      5
    ]
  },
  "v3:movement:figure-4-glute-stretch": {
    "key": "figure-4-glute-stretch",
    "name": "Figure-4 Glute Stretch",
    "days": [
      5
    ]
  },
  "v3:movement:full-golf-turn": {
    "key": "full-golf-turn",
    "name": "Full Golf Turn",
    "days": [
      1,
      7
    ]
  },
  "v3:movement:golf-posture-separation": {
    "key": "golf-posture-separation",
    "name": "Golf Posture Separation",
    "days": [
      7
    ]
  },
  "v3:movement:half-kneeling-hip-flexor": {
    "key": "half-kneeling-hip-flexor",
    "name": "Half-Kneeling Hip Flexor",
    "days": [
      1,
      5
    ]
  },
  "v2:MB-006": {
    "key": "hip-crossovers",
    "name": "Hip Crossovers",
    "days": [
      3
    ]
  },
  "v2:MB-009": {
    "key": "half-kneeling-hip-flexor",
    "name": "Half-Kneeling Hip Flexor",
    "days": [
      1,
      5
    ]
  },
  "v3:movement:open-book": {
    "key": "open-book",
    "name": "Open Book",
    "days": [
      3,
      7
    ]
  },
  "v2:MB-002": {
    "key": "open-book",
    "name": "Open Book",
    "days": [
      3,
      7
    ]
  },
  "v3:movement:shoulder-circles": {
    "key": "shoulder-circles",
    "name": "Shoulder Circles",
    "days": [
      5
    ]
  },
  "v3:movement:slow-golf-turn": {
    "key": "slow-golf-turn",
    "name": "Slow Golf Turn",
    "days": [
      5
    ]
  },
  "v3:movement:standing-side-bend": {
    "key": "standing-side-bend",
    "name": "Standing Side Bend",
    "days": [
      5
    ]
  },
  "v3:movement:standing-torso-rotation": {
    "key": "standing-torso-rotation",
    "name": "Standing Torso Rotation",
    "days": [
      5
    ]
  },
  "v2:MB-025": {
    "key": "standing-torso-rotation",
    "name": "Standing Torso Rotation",
    "days": [
      5
    ]
  },
  "v2:MB-003": {
    "key": "thread-the-needle",
    "name": "Thread the Needle",
    "days": [
      1
    ]
  },
  "v3:movement:thread-the-needle": {
    "key": "thread-the-needle",
    "name": "Thread the Needle",
    "days": [
      1
    ]
  },
  "v3:movement:world-s-greatest-stretch": {
    "key": "world-s-greatest-stretch",
    "name": "World's Greatest Stretch",
    "days": [
      1,
      5,
      7
    ]
  },
  "v2:MB-028": {
    "key": "world-s-greatest-stretch",
    "name": "World's Greatest Stretch",
    "days": [
      1,
      5,
      7
    ]
  },
  "v3:movement:wrist-forearm-stretch": {
    "key": "wrist-forearm-stretch",
    "name": "Wrist + Forearm Stretch",
    "days": [
      5
    ]
  },
  "v3:movement:wrist-rocks": {
    "key": "wrist-rocks",
    "name": "Wrist Rocks",
    "days": [
      1
    ]
  },
  "v3:movement:balance-reach": {
    "key": "balance-reach",
    "name": "Balance Reach",
    "days": [
      6
    ]
  },
  "v2:ST-003": {
    "key": "bird-dog",
    "name": "Bird Dog",
    "days": [
      2,
      4,
      7
    ]
  },
  "v3:movement:bird-dog-pause": {
    "key": "bird-dog-pause",
    "name": "Bird Dog + Pause",
    "days": [
      6
    ]
  },
  "v3:movement:bodyweight-squat": {
    "key": "bodyweight-squat",
    "name": "Bodyweight Squat",
    "days": [
      4
    ]
  },
  "v3:movement:calf-raise": {
    "key": "calf-raise",
    "name": "Calf Raise",
    "days": [
      4,
      6
    ]
  },
  "v2:ST-001": {
    "key": "dead-bug",
    "name": "Dead Bug",
    "days": [
      2,
      6
    ]
  },
  "v3:movement:forearm-plank": {
    "key": "forearm-plank",
    "name": "Forearm Plank",
    "days": [
      2,
      4
    ]
  },
  "v2:ST-023": {
    "key": "forearm-plank",
    "name": "Forearm Plank",
    "days": [
      2,
      4
    ]
  },
  "v2:ST-010": {
    "key": "glute-bridge",
    "name": "Glute Bridge",
    "days": [
      2,
      7
    ]
  },
  "v3:movement:glute-bridge-march": {
    "key": "glute-bridge-march",
    "name": "Glute Bridge March",
    "days": [
      4
    ]
  },
  "v3:movement:golf-posture-balance": {
    "key": "golf-posture-balance",
    "name": "Golf Posture Balance",
    "days": [
      6
    ]
  },
  "v3:movement:golf-posture-ground-press": {
    "key": "golf-posture-ground-press",
    "name": "Golf Posture Ground Press",
    "days": [
      4
    ]
  },
  "v3:movement:golf-posture-squat": {
    "key": "golf-posture-squat",
    "name": "Golf Posture Squat",
    "days": [
      2,
      7
    ]
  },
  "v3:movement:lateral-lunge": {
    "key": "lateral-lunge",
    "name": "Lateral Lunge",
    "days": [
      4
    ]
  },
  "v3:movement:march-in-place": {
    "key": "march-in-place",
    "name": "March in Place",
    "days": [
      4
    ]
  },
  "v3:movement:side-plank-knees": {
    "key": "side-plank-knees",
    "name": "Side Plank — Knees",
    "days": [
      6
    ]
  },
  "v2:ST-026": {
    "key": "single-leg-glute-bridge",
    "name": "Single-Leg Glute Bridge",
    "days": [
      6
    ]
  },
  "v3:movement:single-leg-glute-bridge": {
    "key": "single-leg-glute-bridge",
    "name": "Single-Leg Glute Bridge",
    "days": [
      6
    ]
  },
  "v3:movement:single-leg-hinge": {
    "key": "single-leg-hinge",
    "name": "Single-Leg Hinge",
    "days": [
      4
    ]
  },
  "v3:movement:sit-to-stand": {
    "key": "sit-to-stand",
    "name": "Sit-to-Stand",
    "days": [
      6
    ]
  },
  "v3:movement:split-squat-rotation": {
    "key": "split-squat-rotation",
    "name": "Split Squat + Rotation",
    "days": [
      2,
      6
    ]
  },
  "v2:ST-024": {
    "key": "split-squat-rotation",
    "name": "Split Squat + Rotation",
    "days": [
      2,
      6
    ]
  },
  "v3:movement:standing-y-t-i": {
    "key": "standing-y-t-i",
    "name": "Standing Y-T-I",
    "days": [
      2,
      4
    ]
  },
  "v3:movement:wall-push-up": {
    "key": "wall-push-up",
    "name": "Wall Push-Up",
    "days": [
      2,
      4,
      6,
      7
    ]
  },
  "v3:movement:wall-sit": {
    "key": "wall-sit",
    "name": "Wall Sit",
    "days": [
      2,
      6
    ]
  },
  "v2:ST-013": {
    "key": "standing-y-t-i",
    "name": "Standing Y-T-I",
    "days": [
      2,
      4
    ]
  }
});
export const PRACTICE_TARGETS=Object.freeze({
  "SW02": {
    "name": "Tempo",
    "contexts": [
      "range",
      "bay",
      "noball"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Mid-iron"
  },
  "SW03": {
    "name": "Low Point",
    "contexts": [
      "range"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Mid-iron · ground line"
  },
  "SW04": {
    "name": "Start Direction",
    "contexts": [
      "range",
      "bay"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Mid-iron · two range landmarks"
  },
  "SW05": {
    "name": "Balance & Finish",
    "contexts": [
      "range",
      "bay",
      "noball"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Any iron"
  },
  "SW06": {
    "name": "Face Awareness",
    "contexts": [
      "range",
      "bay"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Short or mid-iron"
  },
  "SW08": {
    "name": "Transition",
    "contexts": [
      "range",
      "bay",
      "noball"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Mid-iron"
  },
  "SK01": {
    "name": "Start Line",
    "contexts": [
      "green"
    ],
    "clubs": [
      "putter"
    ],
    "need": "Putter · straight 5–6 ft putt · optional gate"
  },
  "SK02": {
    "name": "Lag Putting",
    "contexts": [
      "green"
    ],
    "clubs": [
      "putter"
    ],
    "need": "Putter · 20/30/40 ft space"
  },
  "SK03": {
    "name": "Short Putting",
    "contexts": [
      "green"
    ],
    "clubs": [
      "putter"
    ],
    "need": "Putter · 3–6 ft putts"
  },
  "SK04": {
    "name": "Speed Ladder",
    "contexts": [
      "green"
    ],
    "clubs": [
      "putter"
    ],
    "need": "Putter · 10–40 ft space"
  },
  "SK05": {
    "name": "Read & Commit",
    "contexts": [
      "green"
    ],
    "clubs": [
      "putter"
    ],
    "need": "Putter · varied 5–15 ft putts"
  },
  "SK06": {
    "name": "Playable Tee Ball",
    "contexts": [
      "range",
      "bay"
    ],
    "clubs": [
      "driver",
      "fairway wood",
      "hybrid"
    ],
    "need": "Driver or tee club · define a fairway corridor"
  },
  "SK07": {
    "name": "Wedge Distance",
    "contexts": [
      "range",
      "bay"
    ],
    "clubs": [
      "wedge"
    ],
    "need": "Wedges · known targets"
  },
  "SK08": {
    "name": "Approach Window",
    "contexts": [
      "range",
      "bay"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Three irons · targets"
  },
  "SK09": {
    "name": "Trajectory",
    "contexts": [
      "range",
      "bay"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Mid-iron"
  },
  "SK10": {
    "name": "Curve Awareness",
    "contexts": [
      "range",
      "bay"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Mid-iron"
  },
  "SK13": {
    "name": "Recovery Window",
    "contexts": [
      "range",
      "bay"
    ],
    "clubs": [
      "iron"
    ],
    "need": "Mid or short iron · landmarks"
  },
  "SK14": {
    "name": "Basic Chip",
    "contexts": [
      "short"
    ],
    "clubs": [
      "wedge",
      "iron"
    ],
    "need": "Wedge or short iron · fringe"
  },
  "SK15": {
    "name": "Pitch Control",
    "contexts": [
      "short",
      "range"
    ],
    "clubs": [
      "wedge"
    ],
    "need": "Wedge · suitable targets"
  },
  "SK16": {
    "name": "Bunker Exit",
    "contexts": [
      "short"
    ],
    "clubs": [
      "wedge"
    ],
    "need": "Sand wedge · practice bunker"
  },
  "SK17": {
    "name": "Landing Spot",
    "contexts": [
      "short"
    ],
    "clubs": [
      "wedge",
      "iron"
    ],
    "need": "Wedge or short iron · green"
  },
  "SK18": {
    "name": "Up & Down",
    "contexts": [
      "short"
    ],
    "clubs": [
      "wedge",
      "putter"
    ],
    "need": "Wedge + putter"
  }
});
const GROUPS={
  "SW03": [
    "v2:SW-021",
    "v2:SW-022",
    "v2:SWX-04-01",
    "v2:SWX-04-03",
    "v2:SWX-04-02",
    "v2:SWX-04-05",
    "v2:SWX-04-06",
    "v2:SWX-04-04"
  ],
  "SW02": [
    "v2:SW-001",
    "v2:SW-003",
    "v2:SW-030",
    "v2:SWX-01-01",
    "v2:SWX-01-03",
    "v2:SWX-01-02",
    "v2:SWX-01-05",
    "v2:SWX-01-06",
    "v2:SWX-01-04"
  ],
  "SW08": [
    "v2:SW-002",
    "v2:SWX-07-01",
    "v2:SWX-07-03",
    "v2:SWX-07-02",
    "v2:SWX-07-05",
    "v2:SWX-07-06",
    "v2:SWX-07-04"
  ],
  "SW05": [
    "v2:SW-005",
    "v2:SWX-08-01",
    "v2:SWX-08-03",
    "v2:SWX-08-02",
    "v2:SWX-08-05",
    "v2:SWX-08-06",
    "v2:SWX-08-04"
  ],
  "SW04": [
    "v2:SW-018",
    "v2:SK-067",
    "v2:SKX-02-03",
    "v2:SKX-02-01",
    "v2:SKX-02-05",
    "v2:SKX-02-06",
    "v2:SKX-02-04",
    "v2:SKX-02-02"
  ],
  "SW06": [
    "v2:SWX-05-01",
    "v2:SWX-05-03",
    "v2:SWX-05-02",
    "v2:SWX-05-05",
    "v2:SWX-05-06",
    "v2:SWX-05-04"
  ],
  "SK10": [
    "v2:SWX-11-01",
    "v2:SWX-11-03",
    "v2:SWX-11-02",
    "v2:SWX-11-05",
    "v2:SWX-11-06",
    "v2:SWX-11-04"
  ],
  "SK09": [
    "v2:SWX-10-01",
    "v2:SWX-10-03",
    "v2:SWX-10-02",
    "v2:SWX-10-05",
    "v2:SWX-10-06",
    "v2:SWX-10-04",
    "v2:SKX-16-03",
    "v2:SKX-16-01",
    "v2:SKX-16-05",
    "v2:SKX-16-06",
    "v2:SKX-16-04",
    "v2:SKX-16-02"
  ],
  "SK06": [
    "v2:SW-028",
    "v2:SK-054",
    "v2:SK-056",
    "v2:SK-068",
    "v2:SK-069",
    "v2:SKX-01-03",
    "v2:SKX-01-01",
    "v2:SKX-01-05",
    "v2:SKX-01-06",
    "v2:SKX-01-04",
    "v2:SKX-01-02"
  ],
  "SK01": [
    "v2:SK-001",
    "v2:SK-002",
    "v2:SK-003",
    "v2:SK-024",
    "v2:SKX-12-03",
    "v2:SKX-12-01",
    "v2:SKX-12-05",
    "v2:SKX-12-06",
    "v2:SKX-12-04",
    "v2:SKX-12-02"
  ],
  "SK02": [
    "v2:SK-009",
    "v2:SK-011",
    "v2:SK-012",
    "v2:SK-014",
    "v2:SK-019",
    "v2:SKX-11-03",
    "v2:SKX-11-01",
    "v2:SKX-11-05",
    "v2:SKX-11-06",
    "v2:SKX-11-04",
    "v2:SKX-11-02"
  ],
  "SK03": [
    "v2:SK-004",
    "v2:SK-005",
    "v2:SK-006",
    "v2:SK-008",
    "v2:SK-021",
    "v2:SKX-14-03",
    "v2:SKX-14-01",
    "v2:SKX-14-05",
    "v2:SKX-14-06",
    "v2:SKX-14-04",
    "v2:SKX-14-02"
  ],
  "SK04": [
    "v2:SK-010",
    "v2:SK-017",
    "v2:SK-020",
    "v2:SK-023"
  ],
  "SK05": [
    "v2:SK-015",
    "v2:SK-016",
    "v2:SK-022",
    "v2:SKX-13-03",
    "v2:SKX-13-01",
    "v2:SKX-13-05",
    "v2:SKX-13-06",
    "v2:SKX-13-04",
    "v2:SKX-13-02"
  ],
  "SK07": [
    "v2:SK-047",
    "v2:SK-048",
    "v2:SK-049",
    "v2:SK-062",
    "v2:SK-063",
    "v2:SK-064",
    "v2:SKX-06-03",
    "v2:SKX-06-01",
    "v2:SKX-06-05",
    "v2:SKX-06-06",
    "v2:SKX-06-04",
    "v2:SKX-06-02",
    "v2:SKX-05-03",
    "v2:SKX-05-01",
    "v2:SKX-05-05",
    "v2:SKX-05-06",
    "v2:SKX-05-04",
    "v2:SKX-05-02"
  ],
  "SK08": [
    "v2:SK-050",
    "v2:SK-051",
    "v2:SK-052",
    "v2:SK-053",
    "v2:SK-065",
    "v2:SK-066",
    "v2:SKX-04-03",
    "v2:SKX-04-01",
    "v2:SKX-04-05",
    "v2:SKX-04-06",
    "v2:SKX-04-04",
    "v2:SKX-04-02"
  ],
  "SK13": [
    "v2:SK-057",
    "v2:SK-058",
    "v2:SK-060",
    "v2:SKX-10-03",
    "v2:SKX-10-01",
    "v2:SKX-10-05",
    "v2:SKX-10-06",
    "v2:SKX-10-04",
    "v2:SKX-10-02"
  ],
  "SK14": [
    "v2:SK-027",
    "v2:SK-030"
  ],
  "SK15": [
    "v2:SK-031",
    "v2:SK-032",
    "v2:SK-045",
    "v2:SKX-07-03",
    "v2:SKX-07-01",
    "v2:SKX-07-05",
    "v2:SKX-07-06",
    "v2:SKX-07-04",
    "v2:SKX-07-02"
  ],
  "SK16": [
    "v2:SK-061",
    "v2:SK-073",
    "v2:SK-074",
    "v2:SKX-09-03",
    "v2:SKX-09-01",
    "v2:SKX-09-05",
    "v2:SKX-09-06",
    "v2:SKX-09-04",
    "v2:SKX-09-02"
  ],
  "SK17": [
    "v2:SK-026",
    "v2:SK-041",
    "v2:SK-042",
    "v2:SKX-08-03",
    "v2:SKX-08-01",
    "v2:SKX-08-05",
    "v2:SKX-08-06",
    "v2:SKX-08-04",
    "v2:SKX-08-02"
  ],
  "SK18": [
    "v2:SK-035",
    "v2:SK-036",
    "v2:SK-037"
  ]
};
export const PRACTICE_MAP=Object.freeze(Object.fromEntries(Object.entries(GROUPS).flatMap(([target,ids])=>ids.map(id=>[id,target]))));
const contextNames={range:'Driving range',bay:'Hitting bay',green:'Putting green',short:'Short-game area',noball:'Safe no-ball rehearsal space'};
export function getHandoff(item,ctx={}){
 if(!item)return null;
 const m=getDrillSearchMetadata(item.id);
 if(!m||m.context.originalAdvanced||m.context.supervisionRequired)return null;
 const locations=ctx.locations||[],clubs=ctx.clubs||[];
 const movement=MOVEMENT_MAP[item.id];
 if(movement){
  if(!['Stretch','Strength'].includes(item.dimension)||ctx.maxMinutes&&ctx.maxMinutes<8||locations.some(l=>!['home','gym'].includes(l)))return null;
  return {product:'TIP7',name:movement.name,href:TIP7+'#coach='+encodeURIComponent(movement.key),body:'Foundation includes '+movement.name+'. See the matching days in your daily programme (8 min including preparation). Your progression stays the same.'};
 }
 const target=PRACTICE_MAP[item.id],p=PRACTICE_TARGETS[target];
 if(!p||!['Swing','Skill'].includes(item.dimension)||ctx.maxMinutes||ctx.noEquipment||locations.length>1||clubs.length&&clubs.some(c=>!p.clubs.includes(c)))return null;
 // No-ball is valid only for real no-ball variants. Grass-required Coach
 // practices do not suggest an indoor bay. Never present a time guarantee.
 let selected=locations[0]||p.contexts[0];
 if(ctx.noBall||selected==='home')selected='noball';
 if((locations.includes('home')||ctx.noBall)&&selected!=='noball')return null;
 if(ctx.mat||locations.includes('bay')){if(m.context.grassRequired)return null;selected='bay';}
 if(ctx.noBall&&selected!=='noball'||!p.contexts.includes(selected))return null;
 return {product:'TIP9',name:p.name,href:TIP9+'#coach='+encodeURIComponent(target)+'&context='+encodeURIComponent(selected),body:(selected==='noball'?'9 rehearsals':'9-ball practice')+' · '+contextNames[selected]+'. '+p.need+'.'};
}
