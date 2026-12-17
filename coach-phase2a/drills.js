
/* Read-only reuse of the original 477-item curriculum. No legacy execution engines. */
import {TIP_LIBRARY_ITEMS,TIP_LIBRARY_DIMENSIONS} from '../js/coach/library.js';
export const DRILLS=TIP_LIBRARY_ITEMS;
export const DIMENSIONS=TIP_LIBRARY_DIMENSIONS;
export const countByDimension=Object.fromEntries(DIMENSIONS.map(d=>[d,DRILLS.filter(x=>x.dimension===d).length]));
export const LOCATIONS=[['','Any location'],['range','Driving range'],['green','Putting green'],['short','Short game area'],['home','Home / no ball'],['gym','Gym'],['bay','Indoor bay / simulator']];
const normal=s=>String(s??'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const words=s=>new Set(normal(s).split(' ').filter(Boolean));
const STOP=new Set('i im ive my me we our you your the a an to in on at of for and or but with from is are was were be been being it this that these those as so very really want need help drill drills practice practices exercise exercises looking find tell coach can could would should what how why do does did have has had keep keeps get getting hit hitting shots shot ball balls golf golfer today always still struggling struggle having issue issues problem problems some more much little just after before during around really'.split(' '));
const variant={slicing:'slice',sliced:'slice',slices:'slice',hooking:'hook',hooks:'hook',hooked:'hook',putting:'putting',putts:'putt',putted:'putt',chipping:'chip',chips:'chip',chipped:'chip',pitching:'pitch',wedges:'wedge',irons:'iron',drivers:'driver',rushing:'rushed',hips:'hip',stiffness:'stiff',heavily:'heavy',shanking:'shank',shanks:'shank',bunkers:'bunker',pulling:'pull',pushing:'push',blading:'blade',chunking:'chunk'};
const terms=s=>normal(s).split(' ').map(w=>variant[w]||w).filter(w=>w&&!STOP.has(w));
const has=(hay,needle)=>(' '+hay+' ').includes(' '+normal(needle)+' ');
const RULES=[
 {label:'Strike & low point',pattern:/\b(fat|thin|heavy|chunk(?:ed|ing|s)?|low point|ground before|ground first|topp(?:ed|ing)|top(?:s)? the ball)\b/,dims:['Swing'],skills:['Strike','Low Point','Contact'],titles:['Brush After Ball','Tee Forward Drill','Strike Ladder'],keys:['low point','strike','contact']},
 {label:'Putting pace & distance',pattern:/\b(?:three|3)[ -]?(?:putt(?:s|ing|ed)?)\b|\b(lag putt(?:ing)?|putting pace|putt(?:s)? (?:pace|speed|distance|short|long)|(?:short|long) (?:on|with) (?:my )?putt(?:s)?|distance control on the green)\b/,dims:['Skill'],skills:['Lag Putting','Putting Pace'],titles:['Downhill Lag','Speed Match Drill','Long Putt Random','Pre-Round Speed Finder'],keys:['lag putting','putting pace']},
 {label:'Short-putt start line',pattern:/\b(short putt(?:s|ing)?|miss(?:ed|ing)? (?:my )?(?:short|3 foot|three foot|4 foot|four foot) putt(?:s)?|putting start line|putt start line|yips)\b/,dims:['Skill'],skills:['Short-Putt Reliability','Putting Start Line','Putting'],titles:['Gate Putting Narrow','3ft Circle','Chalk Line Drill','3-6-9 Ladder'],keys:['short putt','putting start line']},
 {label:'Face & path awareness',pattern:/\b(slice|slicing|sliced|slices|hook|hooking|hooked|hooks|push|pushing|pull|pulling|over the top|miss(?:es|ing)? (?:to the )?(?:right|left)|two way miss|clubface|swing path|ball curv(?:e|es|ing))\b/,dims:['Swing','Skill'],skills:['Path','Face','Clubface Control','Swing Path','Playable Tee Ball'],titles:['Barrier Drill','Driver Start Line','Start Line Gate','Path Gate'],keys:['swing path','clubface control','start direction','shot shape']},
 {label:'Tempo & transition',pattern:/\b(tempo|rhythm|rushed|rush(?:ing)?|transition|quick from the top|too fast|casting)\b/,dims:['Swing'],skills:['Tempo','Transition','Sequence'],titles:['Rope Swing Drill','Pause at Top','Smooth 7i Tempo','Tempo Ladder'],keys:['tempo','transition','rhythm']},
 {label:'Chipping & landing spot',pattern:/\b(chip(?:ping|s)?|landing spot|landing zone|chip and run|short game)\b/,dims:['Skill'],skills:['Chipping','Chipping Landing Zone','Chip & Run','Chipping Landing Spot'],titles:['Landing Spot Towel Basic','Landing Spot Towel Multi-Zone','Landing Zone Ladder','Chip & Run Ladder'],keys:['chipping','landing spot','landing zone']},
 {label:'Pitching & wedge distance',pattern:/\b(wedge(?:s)?|pitch(?:ing|es)?|partial shot|carry distance|yardage gapping)\b/,dims:['Skill'],skills:['Pitching','Pitching Contact','Wedge Distance Matrix','Partial Wedge Feel','Wedge'],titles:[],keys:['wedge distance','partial wedge','pitching contact']},
 {label:'Bunker play',pattern:/\b(bunker(?:s)?|sand shot|buried lie)\b/,dims:['Skill'],skills:['Bunker','Bunker Escape'],titles:['Bunker Entry Line','Bunker Carry Ladder','Bunker Dollar Bill'],keys:['bunker']},
 {label:'Hip mobility',pattern:/\b(?:tight|stiff|sore) (?:in (?:my )?)?hips?\b|\bhips? (?:feel |are )?(?:tight|stiff)\b|\bhip (?:mobility|rotation|flexor)\b|\bhips\b/,dims:['Stretch'],skills:['Hips','Hip Mobility','Pelvis','Hip Rotation'],titles:['90/90 Hips','Hip Flexor Stretch','Hip Crossovers'],keys:['hip mobility','hip rotation','hip flexor']},
 {label:'Mobility & preparation',pattern:/\b(stiff|tight|mobility|warm up|stretch|rotation|shoulders|thoracic)\b/,dims:['Stretch'],skills:[],titles:[],keys:['mobility','rotation','stretch','pre round','shoulder','thoracic']},
 {label:'Balance & stability',pattern:/\b(balance|stability|stable|wobble)\b/,dims:['Strength','Swing'],skills:['Balance','Stability','Core','Single Leg Stability'],titles:[],keys:['balance','stability']},
 {label:'Tee game',pattern:/\b(driver|off the tee|tee shot|fairway|tee ball)\b/,dims:['Swing','Skill'],skills:['Driver','Playable Tee Ball','Tee Control'],titles:['Driver Start Line','Driver Contact Drill','Fairway Window Drill'],keys:['driver','tee control','playable tee ball']},
 {label:'Approach play',pattern:/\b(approach(?:es)?|irons?|green in regulation)\b/,dims:['Swing','Skill'],skills:['Approach','Approach Start Line','Approach Distance Control','Strike'],titles:['Start Line Window Approach','Brush After Ball'],keys:['approach','iron']},
 {label:'Putting',pattern:/\b(putt(?:s|ing|ed)?|putter)\b/,dims:['Skill'],skills:['Putting','Putting Pace','Lag Putting','Short-Putt Reliability'],titles:[],keys:['putting','putt']}
];
const indexed=DRILLS.map(item=>{
 const title=normal(item.title),skill=normal(item.skill),area=normal(item.area),summary=normal(item.summary),purpose=normal(item.purpose);
 const primary=[title,skill,area,summary,purpose].join(' ');
 const secondary=normal([...(item.instructions||[]),...(item.notice||[]),item.coachNote,...(item.equipment||[])].join(' '));
 return {item,title,skill,area,primary,primaryWords:new Set(terms(primary)),secondary: new Set(terms(secondary))};
});
export function getDrill(id){return DRILLS.find(x=>x.id===id)||null}
export function issueText(query){
 const raw=String(query||'');
 const parts=raw.split(/\b(?:but|however|although|except)\b|[;.!?]+/i).map(s=>s.trim()).filter(Boolean);
 if(parts.length<2)return raw;
 const problem=/\b(?:struggl\w*|miss\w*|fat|thin|heavy|chunk\w*|slice\w*|slicing|hook\w*|three.putt\w*|3.putt\w*|short putt\w*|rush\w*|inconsisten\w*|tight|stiff|poor|bad|difficult|problem|penalt\w*)\b/i;
 const negative=parts.filter(s=>problem.test(s)&&!/^\s*(?:no|not)\b/i.test(s)&&!/\b(?:no longer|dont|don't|not)\s+(?:miss\w*|slice\w*|slicing|hook\w*|struggl\w*)\b/i.test(s));
 return negative.length?negative.join(' '):raw;
}
export function getIssueTopics(query){
 const q=normal(issueText(query));
 // More specific symptoms precede general club/area cues.
 let matches=RULES.filter(r=>r.pattern.test(q));
 if(matches.some(r=>r.label==='Hip mobility'))matches=matches.filter(r=>r.label!=='Mobility & preparation');
 if(matches.some(r=>['Putting pace & distance','Short-putt start line'].includes(r.label)))matches=matches.filter(r=>r.label!=='Putting');
 if(matches.some(r=>['Strike & low point','Face & path awareness','Tempo & transition'].includes(r.label)))matches=matches.filter(r=>!['Tee game','Approach play'].includes(r.label));
 return matches;
}
function locationMatches(item,location){
 if(!location)return true;
 const labels=(item.locations||[]).map(normal).join(' ');
 return ({range:/\brange\b|practice facility/,green:/\bgreen\b/,short:/short game|bunker|chipping|pitching/,home:/\bhome\b|no ball|anywhere/,gym:/\bgym\b/,bay:/\bbay\b|simulator|indoor|\bnet\b/}[location]||/$a/).test(labels);
}
function minutes(item){return Number(item.dose?.totalMinutes??item.duration??(item.dose?.seconds!==undefined?item.dose.seconds/60:NaN));}
export function searchDrills({query='',dimension='All',location='',maxMinutes='',favorites=null,issue=false}={}){
 const searchText=issue?issueText(query):query;
 const q=normal(searchText),termsQ=[...new Set(terms(searchText))],intents=getIssueTopics(searchText);
 const favoriteSet=Array.isArray(favorites)?new Set(favorites):null;
 const available=indexed.filter(({item})=>(dimension==='All'||item.dimension===dimension)&&locationMatches(item,location)&&(!maxMinutes||(Number.isFinite(minutes(item))&&minutes(item)<=Number(maxMinutes)))&&(!favoriteSet||favoriteSet.has(item.id)));
 if(!q)return available.map(x=>x.item);
 if(!termsQ.length&&!intents.length)return [];
 const scores=available.map(row=>{
   const {item,title,skill,area,primary,primaryWords,secondary}=row;
   if(title===q)return {item,score:1000};
   let rank=has(title,q)?170:has(skill,q)?135:has(area,q)?115:0;
   let intentScore=0;
   for(const r of intents){
     if(!r.dims.includes(item.dimension)) continue;
     const specific=r.titles.findIndex(t=>normal(t)===title);
     let s=specific>=0?170-specific*5:0;
     if(r.skills.some(k=>normal(k)===skill))s=Math.max(s,105);
     else if(r.keys.some(k=>has(skill,k)||has(title,k)))s=Math.max(s,90);
     else if(r.keys.some(k=>has(primary,k)))s=Math.max(s,45);
     intentScore=Math.max(intentScore,s);
   }
   const matched=termsQ.filter(t=>primaryWords.has(t)).length;
   const titleTerms=termsQ.filter(t=>words(title).has(t)).length;
   const secondaryMatched=termsQ.filter(t=>secondary.has(t)).length;
   rank+=matched*12+titleTerms*15;
   if(termsQ.length>1&&matched===termsQ.length)rank+=18;
   // For recognized issue phrases, require a relevant practice theme, not just a generic club match.
   if(intents.length&&issue&&intentScore===0&&rank<115)return {item,score:0};
   if(!rank&&!intentScore&&(!secondaryMatched||issue||termsQ.length>1))return {item,score:0};
   if(!rank&&!intentScore)rank=secondaryMatched*3;
   return {item,score:rank+intentScore};
 });
 return scores.filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.item.title.localeCompare(b.item.title)||a.item.id.localeCompare(b.item.id)).map(x=>x.item);
}
export function getFavorites(state){return Array.isArray(state?.coachDrillFavorites)?state.coachDrillFavorites.filter(id=>typeof id==='string'):[]}
export function toggleFavorite(store,id){
 if(!getDrill(id))throw new Error('Drill not found.');
 let added=false;
 store.update(state=>{
   if(state.coachDrillFavorites!=null&&!Array.isArray(state.coachDrillFavorites))throw new Error('Saved drill data needs recovery. Export a backup before restoring.');
   const current=getFavorites(state);
   added=!current.includes(id);
   state.coachDrillFavorites=added?[...current,id]:current.filter(x=>x!==id);
   return state;
 });
 return added;
}
