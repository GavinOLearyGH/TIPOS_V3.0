/* Phase 3B/3C references and Phase 3D.1 Swing, 3D.2 Skill, 3D.3 Stretch and 3D.4 Strength libraries: presentation-only overlays keyed by original immutable catalog IDs.
 * These are editorial DEVELOPMENT previews, NOT professionally reviewed or approved.
 * Original library, persistence, ranking, dose and historical IDs remain unchanged.
 */
import {PILOT_DRILLS} from './pilot-drills.js';
import {SWING_ORIGINALS} from './swing-originals.js';
import {SWING_FAMILIES_01_04} from './swing-families-01-04.js';
import {SWING_FAMILIES_05_08} from './swing-families-05-08.js';
import {SWING_FAMILIES_09_12} from './swing-families-09-12.js';
import {SKILL_ORIGINALS} from './skill-originals.js';
import {SKILL_FAMILIES_01_03} from './skill-families-01-03.js';
import {SKILL_FAMILIES_04_06} from './skill-families-04-06.js';
import {SKILL_FAMILIES_07_09} from './skill-families-07-09.js';
import {SKILL_FAMILIES_10_12} from './skill-families-10-12.js';
import {SKILL_FAMILIES_13_15} from './skill-families-13-15.js';
import {SKILL_FAMILIES_16_18} from './skill-families-16-18.js';
import {STRETCH_ORIGINALS} from './stretch-originals.js';
import {STRETCH_TIP7_MOVEMENTS} from './stretch-tip7-movements.js';
import {STRETCH_FAMILIES_01_03} from './stretch-families-01-03.js';
import {STRETCH_FAMILIES_04_07} from './stretch-families-04-07.js';
import {STRENGTH_ORIGINALS} from './strength-originals.js';
import {STRENGTH_TIP7_MOVEMENTS} from './strength-tip7-movements.js';
import {STRENGTH_FAMILIES_01_04} from './strength-families-01-04.js';
import {STRENGTH_FAMILIES_05_08} from './strength-families-05-08.js';
export const DEVELOPED_DRILLS=Object.freeze({
 ...PILOT_DRILLS,
 ...SWING_ORIGINALS,
 ...SWING_FAMILIES_01_04,
 ...SWING_FAMILIES_05_08,
 ...SWING_FAMILIES_09_12,
 ...SKILL_ORIGINALS,
 ...SKILL_FAMILIES_01_03,
 ...SKILL_FAMILIES_04_06,
 ...SKILL_FAMILIES_07_09,
 ...SKILL_FAMILIES_10_12,
 ...SKILL_FAMILIES_13_15,
 ...SKILL_FAMILIES_16_18,
 ...STRETCH_ORIGINALS,
 ...STRETCH_TIP7_MOVEMENTS,
 ...STRETCH_FAMILIES_01_03,
 ...STRETCH_FAMILIES_04_07,
 ...STRENGTH_ORIGINALS,
 ...STRENGTH_TIP7_MOVEMENTS,
 ...STRENGTH_FAMILIES_01_04,
 ...STRENGTH_FAMILIES_05_08,
 'v2:SW-021':{
  id:'v2:SW-021',revision:'3B.2',status:'Developed preview',
  summary:'Build more consistent iron contact by learning to brush the grass just after the ball.',
  recommendation:'Find out whether your club is brushing the grass before or after the ball.',
  purpose:'With an iron, you generally want to strike the ball before the club brushes the ground. This drill gives you a simple way to check where that happens. A fat or thin shot can have several causes, so use the mark as feedback rather than a diagnosis.',
  location:'Grass practice range',duration:'10 min',practice:[{label:'Balls',value:'9'},{label:'Sets',value:'3 × 3 balls'},{label:'Rehearsals',value:'3 without a ball'},{label:'Goal',value:'6 of 9'}],
  equipment:['A 7-iron or 8-iron.','Nine golf balls.','A visible line on the grass (where permitted) and a clear target.'],
  setup:[
   {title:'Choose the practice area',text:'Find a safe spot on a grass range, with room to swing and a clear target.'},
   {title:'Make the reference',text:'Choose or make a short line across the grass, at right angles to your target line. The side nearest the target is where you want the club to brush the grass. Use only a permitted visible mark, never a hard object.'},
   {title:'Address the ball',text:'Imagine a ball sitting on the line. Take your normal iron stance, with the centre of the clubface just behind that spot.'}
  ],
  execution:[
   {title:'Rehearse without a ball',text:'Make three slow half swings without a ball. Look for where the club first brushes the grass: before the line, on it or beyond it.'},
   {title:'Hit the first ball',text:'Place a ball on the line. Make the same controlled half swing. Try to strike the ball cleanly, then brush the grass just beyond it.'},
   {title:'Check the evidence',text:'After each shot, look at the first mark in the grass. Was it before the line, on it, beyond it or unclear? Did the strike feel clean?'},
   {title:'Repeat and reset',text:'Hit three sets of three balls (nine in total). Move to fresh turf on the same line or recreate the line if needed. Take a short break between sets.'}
  ],
  cue:'Brush the grass beyond the ball. Don’t force a divot.',
  successTarget:'6 of 9',successLabel:'Clean strikes with the first grass mark beyond the ball',
  success:['Give yourself one point for a clean strike with the first visible turf contact beyond the line.','If the first mark is before or on the line, or you cannot tell, note it but don’t score a point.','Try for six out of nine during this practice. A light brush is enough; you don’t need a deep divot.'],
  notice:['Focus on contact, not distance or direction.','Notice whether your turf marks move beyond the line as you repeat the drill.'],
  reset:[{title:'Ground contact before the ball',text:'Rehearse one slow half swing without a ball, then try again with a smaller motion. Don’t force the club down.'},{title:'Little or no visible turf contact',text:'Mark that shot as unclear. Don’t dig a divot just to score a point. If the contact problem continues, get a coach to watch your swing.'}],
  easier:'Start with smaller swings without a ball. Add the ball once the motion feels comfortable.',
  harder:'Choose a different safe target for each set. Reset your line and keep the same scoring rule.',
  transfer:'On the course, choose your target and take just one thought with you: brush the grass after the ball.',
  safety:'Use a suitable grass range and a permitted visible reference. Keep hard objects out of your swing path and check that the area is clear. Stop for pain, dizziness or loss of control.',
  journalPrompt:'How many of nine shots were clean with the mark beyond the ball? What did you notice?'
 },
 'v2:SK-001':{
  id:'v2:SK-001',revision:'3B.2',status:'Developed preview',
  summary:'Train your short putts to start on the line you choose.',
  recommendation:'Check your start line without judging the putt by whether it goes in.',
  purpose:'When a short putt misses, it can be hard to tell if the problem was direction, pace or read. The gate gives you immediate feedback on one thing: did the ball start where you intended?',
  location:'Practice putting green',duration:'5 min',practice:[{label:'Putts',value:'15'},{label:'Sets',value:'3 × 5 putts'},{label:'Distance',value:'4–6 ft'},{label:'Goal',value:'12 of 15'}],
  equipment:['A putter and five golf balls.','Two low-profile markers or tees, if permitted.','A practice hole or target on a clear green.'],
  setup:[
   {title:'Pick a relatively straight putt',text:'Find a fairly straight putt from 4–6 feet. Pick your intended starting line.'},
   {title:'Place the ball gate',text:'Place two markers 6–12 inches in front of the ball, one on each side of your line. Leave just enough room for the ball to roll through with a little clearance on each side. This is a gate for the ball, not the putter head.'},
   {title:'Check the gap',text:'Check that the ball fits through the gate without touching either marker. Keep the rest of the putting line clear.'}
  ],
  execution:[
   {title:'Choose your start line',text:'Place the ball at your starting spot. Aim along your chosen line through the centre of the gate.'},
   {title:'Roll through the gate',text:'Make your normal putting stroke at a comfortable pace. Let the ball roll through the gate without touching either marker.'},
   {title:'Record each result',text:'Score one point if the ball goes cleanly through the gate. Note the finish separately, even if you miss the hole.'},
   {title:'Complete three sets',text:'Roll five putts from the same spot, then repeat for two more sets (15 putts total). Reset the markers if they move.'}
  ],
  cue:'Roll the ball through the gate. Don’t steer the putter.',
  successTarget:'12 of 15',successLabel:'Clean starts through the gate, not holes made',
  success:['One point each time the ball rolls between the markers without touching them.','A putt can miss the hole and still earn a point if it passes cleanly through the gate.','Aim for 12 clean starts out of 15 putts today.'],
  notice:['If the ball hits a marker, notice which side.','If it passes through but misses the hole, consider whether pace or read played a part.'],
  reset:[{title:'Ball repeatedly clips the markers',text:'Widen the gate slightly and check your alignment. Change one thing at a time.'},{title:'Clean gate starts but missed putts',text:'Keep your gate score. Check your pace and green read rather than narrowing the gate.'}],
  easier:'Shorten the putt or widen the gate. Keep the same scoring rule.',
  harder:'Once you’re consistently passing through, narrow the gap a little or try another putt. Make sure the ball still fits.',
  transfer:'On the course, pick a small spot on your chosen line and roll the ball over it at the right pace. No markers needed.',
  safety:'Use only permitted markers and leave room for other golfers. Remove the markers when you finish, and stop if you feel pain or lose control.',
  journalPrompt:'How many of fifteen putts went through the gate? What did you notice about direction and pace?'
 }
});
export function getDevelopedDrill(id){return Object.prototype.hasOwnProperty.call(DEVELOPED_DRILLS,id)?DEVELOPED_DRILLS[id]:null;}
