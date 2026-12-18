/* Curated, local educational answers; never a swing diagnosis or an AI service. */
import {getIssueTopics,DRILLS} from './drills.js';
import {topics} from './topics.js';

const guidance={
 'Strike & low point':['Fat and thin strikes can both be related to how the club meets the ground and ball. Start by observing where the club brushes the turf rather than assuming a particular swing fault.','Focus on consistent low point and clean contact.'],
 'Putting pace & distance':['Three-putts often involve the distance left after the first putt. Notice whether your first putts finish short, long or consistently on one side.','Work on finishing long putts near the hole, then practise the shorter return putts.'],
 'Short-putt start line':['Short putts involve direction, pace and read. Separate these so you can see what is happening, rather than changing your entire stroke.','Choose a clear start line and observe whether the ball starts on it.'],
 'Face & path awareness':['With a curved shot, the clubface and swing path both matter. Observe the starting direction and curve of the ball before trying to change your motion.','Use a simple start-line and contact task; change one variable at a time.'],
 'Tempo & transition':['A rushed feeling can make it harder to repeat your motion. A slower-feeling practice swing may help you notice your rhythm without forcing a particular speed.','Practise a comfortable, repeatable transition with one club.'],
 'Chipping & landing spot':['A chip is a combination of carry and roll. The lie, landing surface and slope affect what happens after the ball lands.','Choose a landing spot and observe how far the ball rolls from it.'],
 'Pitching & wedge distance':['Partial wedge shots benefit from repeatable contact and an understanding of how different shot lengths carry.','Pick a target distance and compare the carry of several comfortable swings.'],
 'Bunker play':['Bunker shots vary with the lie, sand and required carry. Start with a safe practice bunker and an uncomplicated target.','Observe where the club enters the sand and where the ball lands.'],
 'Hip mobility':['Comfortable hip movement is one element of golf preparation. Stiffness alone does not identify a swing fault.','Explore gentle, comfortable movement; stop if anything hurts.'],
 'Mobility & preparation':['Preparation is an opportunity to move comfortably before playing. Avoid forcing range of motion or treating a warm-up as a test of flexibility.','Choose gentle movements suitable for you and build up gradually.'],
 'Balance & stability':['A stable, comfortable stance can support consistent movement. Avoid assuming balance is the only cause of a missed shot.','Practise controlled movement at a comfortable pace, with support if needed.'],
 'Tee game':['A playable tee shot starts with a realistic target and an awareness of your usual miss. Distance is only one part of the task.','Observe strike, start line and dispersion with one club.'],
 'Approach play':['Approach shots combine contact, carry distance, direction and target choice. Notice which part is least predictable.','Choose one target and observe both strike and finishing distance.'],
 'Putting':['Putting combines starting direction, pace and reading the green. Practise one part at a time so you can observe what changes.','Start with a clear target and notice both the start line and finishing distance.']
};
const normal=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const generalTopics=[
 ['strategy',/\b(course management|course decisions|decisions on the course|play smarter|club selection|choose a target)\b/],
 ['equipment',/\b(equipment|different clubs|new clubs|club fitting|fitter|change my clubs|buy a (?:new )?driver)\b/],
 ['skill',/\b(purposeful practice|practice plan|practice routine|make practice more purposeful)\b/],
 ['strength',/\b(strength|strength training|physical capacity|golf fitness)\b/],
 ['reflection',/\b(remember after a round|journal|reflect on (?:a|my) round)\b/],
 ['stretch',/\b(prepare before a round|warm up before)\b/]
];
export function askSafety(query){
 return /\b(pain|painful|sore|injur(?:y|ed|ies)|dizz(?:y|iness)|numbness|swelling|hurt(?:s|ing)?|fracture|torn)\b/i.test(query);
}
export function getAskGuidance(query,results=[]){
 if(askSafety(query))return {kind:'safety'};
 const q=normal(query);
 const exact=topics.find(t=>normal(t.question)===q);
 const exactDrill=DRILLS.find(d=>normal(d.title)===q);
 if(exactDrill)return {kind:'drill',body:exactDrill.summary||exactDrill.purpose||'This is a practice from the original TIPCoach curriculum.',focus:'Open the drill for the setup, instructions and success criteria.'};
 const intents=getIssueTopics(query);
 const general=exact||(!intents.length?topics.find(t=>generalTopics.some(([id,pattern])=>id===t.id&&pattern.test(q))):null);
 if(general)return {kind:'topic',body:general.body,focus:general.step,topicId:general.id};
 const first=intents.find(t=>guidance[t.label]);
 if(first){const [body,focus]=guidance[first.label];return {kind:'issue',body,focus,multiple:intents.length>1}}
 if(results.length)return {kind:'related',body:'I found practices related to the words you entered, but there isn’t enough information to identify a specific issue.',focus:'Open a relevant drill or describe the shot, miss or skill you want to improve.'};
 return {kind:'unknown',body:'I don’t have a specific answer to that question yet.',focus:'Try describing what happens to the ball, the shot you struggle with, or the skill you want to improve.'};
}
