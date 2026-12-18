/* Phase 3B pilot: presentation-only content overlay keyed by original immutable catalog IDs.
 * These are editorial DEVELOPMENT previews, NOT professionally reviewed or approved.
 * Original library, persistence, ranking, dose and historical IDs remain unchanged.
 */
export const DEVELOPED_DRILLS=Object.freeze({
 'v2:SW-021':{
  id:'v2:SW-021',revision:'3B.1',status:'Developed preview',
  summary:'Learn to brush the turf on the target side of the ball for more predictable iron contact.',
  recommendation:'Observe where your iron first touches the turf, rather than guessing why you hit it fat or thin.',
  purpose:'A fat shot occurs when the club contacts the ground before the ball. Thin strikes may have different causes. This drill lets you observe first turf contact and the ball strike; it does not diagnose your swing. Your low point is the bottom of the clubhead’s swing arc.',
  location:'Grass practice range',duration:'10 min',practice:[{label:'Balls',value:'9'},{label:'Sets',value:'3 × 3 balls'},{label:'Rehearsals',value:'3 without a ball'},{label:'Goal',value:'6 of 9'}],
  equipment:['A 7-iron or 8-iron.','Nine golf balls.','A permitted turf reference line or an existing visible mark and a safe target.'],
  setup:[
   {title:'Choose the practice area',text:'Use a grass range with permission to use a turf reference. Check your swing clearance and choose a clear target.'},
   {title:'Make the reference',text:'Use a visible line running across the target line, perpendicular to the direction you want the ball to travel. The target side is the side of the line nearer your chosen target. Do not use a hard object in the club’s path.'},
   {title:'Address the ball',text:'Imagine a ball resting on the reference line. Set up as you normally would for a comfortable iron shot, with the middle of the clubface behind that point.'}
  ],
  execution:[
   {title:'Rehearse without a ball',text:'Make three slow, comfortable half swings. Notice where the sole of the club first brushes the grass in relation to the reference line.'},
   {title:'Hit the first ball',text:'Place a ball on the reference line. Repeat the same controlled motion, aiming for clean ball contact and a brush of grass on the target side of the line.'},
   {title:'Check the evidence',text:'After each shot, look for the first turf-contact mark. Record before, beyond, or unclear, as well as whether the strike felt clean.'},
   {title:'Repeat and reset',text:'Hit three sets of three balls (nine balls total). Reset the reference and ball position between shots. Rest as needed between sets.'}
  ],
  cue:'Brush the grass beyond the ball. Don’t force a divot.',
  successTarget:'6 of 9',successLabel:'Clean strikes with first turf contact beyond the ball',
  success:['Score one point only when the strike is clean and the first visible turf contact is on the target side of the line.','If the mark is before the line, on the line or unclear, record it rather than awarding a point.','Aim for six of nine. This is a practice target, not a universal performance standard. You do not need a deep divot.'],
  notice:['Look at the first turf mark and ball contact before judging how far or straight the shot travels.','Keep the same reference for each shot so your results are comparable.'],
  reset:[{title:'Ground contact before the ball',text:'Return to one slow no-ball rehearsal, then try a smaller swing. Avoid trying to force the club down.'},{title:'Little or no visible turf contact',text:'Record the result as unclear. Do not dig a divot just to score a point. Ask a coach if the strike pattern is persistent.'}],
  easier:'Make smaller swings without a ball on the same reference line. Add a ball only when the movement is comfortable.',
  harder:'Use a different safe target between sets while keeping the same reference and scoring rule. Keep the swing controlled.',
  transfer:'On your next similar iron shot on the course, choose your target and remember the one contact cue. Do not add several new swing thoughts.',
  safety:'Only use a suitable grass practice range. Use a permitted soft or visible reference, not a rigid obstacle in the swing path. Check clearance before swinging; stop for pain, dizziness or loss of control.',
  journalPrompt:'How many of nine shots had clean contact and a target-side turf mark? What did the misses look like?'
 },
 'v2:SK-001':{
  id:'v2:SK-001',revision:'3B.1',status:'Developed preview',
  summary:'Learn to start short putts on the line you choose, with a simple ball-width gate.',
  recommendation:'Check whether your short putts start on the intended line, separately from how far they roll or where they finish.',
  purpose:'A short putt can miss because of the initial direction, pace or read. A ball gate lets you observe just the start direction. It does not tell you that your stroke, aim or green read is the cause of every miss.',
  location:'Practice putting green',duration:'5 min',practice:[{label:'Putts',value:'15'},{label:'Sets',value:'3 × 5 putts'},{label:'Distance',value:'4–6 ft'},{label:'Goal',value:'12 of 15'}],
  equipment:['Putter and five golf balls (reuse them for each set).','Two low-profile permitted markers or tees if the facility allows them.','A practice hole or finish target on a clear putting green.'],
  setup:[
   {title:'Pick a relatively straight putt',text:'Choose a 4–6 foot putt on a practice green. Read it and choose the line you intend the ball to start on.'},
   {title:'Place the ball gate',text:'Place two markers about 6–12 inches in front of the ball, one on each side of the intended start line. Leave a gap slightly wider than the ball. This is a gate for the ball, not the putter head.'},
   {title:'Check the gap',text:'Start with a comfortable gap. Leave the path clear beyond the gate and use your usual putting setup and routine.'}
  ],
  execution:[
   {title:'Choose your start line',text:'Read the putt, then commit to the starting direction. Set the ball back at the same starting position.'},
   {title:'Roll through the gate',text:'Make your usual stroke with comfortable pace. Watch whether the ball starts between the markers without touching either one.'},
   {title:'Record each result',text:'Score one point for a clean pass through the gate. Note where the ball finishes separately; a ball can pass the gate and miss the hole.'},
   {title:'Complete three sets',text:'Roll five putts from 4–6 feet in each set. Reset the ball and markers if they move. Complete three sets (15 putts total).'}
  ],
  cue:'Watch the ball start through the chosen window. Don’t steer the putter.',
  successTarget:'12 of 15',successLabel:'Clean ball-gate starts, not holes made',
  success:['Award one point when the ball rolls between the markers without touching either one.','Record the finish separately. A putt that starts through the gate but misses the hole still earns the gate point.','Aim for twelve of fifteen clean starts. This is a proposed practice target, not a universal standard.'],
  notice:['Notice whether misses start to the left or right of the intended line.','Compare starting direction with where the ball finishes to separate start line from pace or read.'],
  reset:[{title:'Ball repeatedly clips the markers',text:'Widen the gate slightly and double-check your chosen line. Do not change several parts of your stroke at once.'},{title:'Clean gate starts but missed putts',text:'Keep the gate score separate and consider pace or green read. Do not narrow the gate just because the ball misses the hole.'}],
  easier:'Shorten the putt or widen the ball gate while keeping the same scoring rule.',
  harder:'Once starts are consistent, narrow the gap slightly or select a different putt. Keep a clear, measurable starting window.',
  transfer:'On the course, select a small visible spot on your intended start line. Commit to rolling the ball over it with suitable pace, without using any markers.',
  safety:'Use markers permitted by the practice facility. Keep the green clear for others; do not place an obstacle where a golfer could step on it. Stop if you experience pain or loss of control.',
  journalPrompt:'How many of fifteen putts passed through the gate? Did your misses start off line, or did pace or read seem to affect the finish?'
 }
});
export function getDevelopedDrill(id){return Object.prototype.hasOwnProperty.call(DEVELOPED_DRILLS,id)?DEVELOPED_DRILLS[id]:null;}
