/* Phase 4C: lightweight, optional, in-session clarification.
 * Keep the original question and its practice constraints. No personal profile,
 * storage, diagnosis or AI service; only explicit golfer choices refine search.
 */
import {DRILLS,getIssueTopics} from './drills.js';
import {askSafety} from './ask-guidance.js';
import {getDevelopedDrill} from './developed-drills.js';
import {getDrillSearchMetadata} from './drill-search-metadata.js';
const normal=s=>String(s??'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const knownTitles=new Set(DRILLS.map(d=>normal(d.title)));
const questions={
 putting:{id:'putting',question:'What is costing you the most on the green?',choices:[
  {id:'pace',label:'Long putts finish too far from the hole',phrase:'I struggle with long putt distance control and putting pace'},
  {id:'short',label:'I miss short putts',phrase:'I miss short putts'},
  {id:'read',label:'I struggle to read the break',phrase:'I misread breaks on the green'}]},
 irons:{id:'irons',question:'What do you notice with your iron shots?',choices:[
  {id:'ground',label:'I hit the ground before the ball or hit it thin',phrase:'I hit my irons fat and thin'},
  {id:'face',label:'I miss the middle of the clubface',phrase:'I struggle with iron strike location and heel or toe contact'},
  {id:'line',label:'Shots start off target',phrase:'I struggle with iron start direction and approach start line'},
  {id:'distance',label:'My carry distance is unpredictable',phrase:'I struggle with approach distance control and inconsistent iron distance'}]},
 driver:{id:'driver',question:'How does the ball travel with your driver?',choices:[
  {id:'straight',label:'Starts off target and stays fairly straight',phrase:'My driver start line is off target'},
  {id:'curve',label:'Curves away from the target',phrase:'My driver ball curves away from the target'},
  {id:'strike',label:'Contact varies across the clubface',phrase:'I struggle with heel or toe contact on my driver'}]}
};
export function getClarification(query){
 const q=normal(query);
 if(!q||knownTitles.has(q)||askSafety(query)||/\b(?:not|never|no longer|dont|doesnt|didnt|without any issue)\b/.test(q))return null;
 const intents=getIssueTopics(query).map(t=>t.label);
 // Only ask when the problem is broad. Explicit symptoms, a different club/skill,
 // safety questions and multiple specific issues already have a useful route.
 const broad=/\b(?:help|struggl\w*|inconsisten\w*|improv\w*|better|poor|bad|problem\w*|difficult\w*|work on|weak|unreliable|trouble)\b/;
 if(intents.length===1&&intents[0]==='Putting'&&broad.test(q)&&!/\b(?:short|long|speed|pace|distance|read|break|line|push|pull|left|right|downhill|uphill|three|3|lag|aim|stroke|overhit|underhit)\b/.test(q))return questions.putting;
 if(intents.length===1&&intents[0]==='Approach play'&&broad.test(q)&&/\birons?\b/.test(q)&&!/\b(?:contact|strike|fat|thin|heavy|top|ground|toe|heel|distance|carry|short|long|left|right|direction|line|flight|low|high|slice|hook|tempo|shank|off target)\b/.test(q))return questions.irons;
 if(intents.length===1&&intents[0]==='Tee game'&&/\bdriver\b/.test(q)&&/\b(?:go(?:es|ing)?|flies|fly|finish(?:es|ing)?|end(?:s|ing)?|keep hitting)\b.*\b(?:left|right)\b/.test(q)&&!/\b(?:curve\w*|slice\w*|hook\w*|start\w*|push\w*|pull\w*|toe|heel|straight|draw|fade)\b/.test(q))return questions.driver;
 return null;
}
export function coachingQuery(state){
 const question=getClarification(state.query);
 const selected=question?.choices.find(c=>c.id===state.clarification);
 const skipped=!!question&&state.clarification==='skip';
 // No rewriting the text box. Appending a known phrase preserves original context
 // and allows the existing metadata ranker to see the golfer's explicit symptom.
 return {question,selected,skipped,needsAnswer:!!question&&!selected&&!skipped,query:selected?state.query+' '+selected.phrase:state.query};
}
export function recommendationDetails(item){
 const d=getDevelopedDrill(item.id),m=getDrillSearchMetadata(item.id);
 return {why:d?.purpose||item.purpose||item.summary||'This practice gives you an observable starting point.',
  action:d?.execution?.[0]?.text||item.instructions?.[0]||'Follow the setup and first instruction in the drill.',
  goal:m?.observableGoal||d?.successLabel||'Observe the result using the drill’s success criteria.'};
}
