
/* Read-only reuse of the original 477-item curriculum. No legacy execution engines. */
import {TIP_LIBRARY_ITEMS,TIP_LIBRARY_DIMENSIONS} from '../js/coach/library.js';
import {getDrillSearchMetadata} from './drill-search-metadata.js';
export const DRILLS=TIP_LIBRARY_ITEMS;
export const DIMENSIONS=TIP_LIBRARY_DIMENSIONS;
export const countByDimension=Object.fromEntries(DIMENSIONS.map(d=>[d,DRILLS.filter(x=>x.dimension===d).length]));
export const LOCATIONS=[['','Any location'],['range','Driving range'],['green','Putting green'],['short','Short game area'],['home','Home / no ball'],['gym','Gym'],['bay','Indoor bay / simulator']];
const normal=s=>String(s??'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const words=s=>new Set(normal(s).split(' ').filter(Boolean));
const STOP=new Set('i im ive my me we our you your the a an to in on at of for and or but with from is are was were be been being it this that these those as so very really want need help drill drills practice practices exercise exercises looking find tell coach can could would should what how why do does did have has had keep keeps get getting hit hitting shots shot ball balls golf golfer today always still struggling struggle having issue issues problem problems some more much little just after before during around really'.split(' '));
const variant={slicing:'slice',sliced:'slice',slices:'slice',hooking:'hook',hooks:'hook',hooked:'hook',putting:'putting',putts:'putt',putted:'putt',chipping:'chip',chips:'chip',chipped:'chip',pitching:'pitch',wedges:'wedge',irons:'iron',drivers:'driver',rushing:'rushed',hips:'hip',stiffness:'stiff',heavily:'heavy',shanking:'shank',shanks:'shank',bunkers:'bunker',pulling:'pull',pushing:'push',blading:'blade',chunking:'chunk',starts:'start',starting:'start',started:'start',misses:'miss',missing:'miss',missed:'miss',drives:'driver',driving:'driver',putter:'putt',putting:'putt',putted:'putt',pitching:'pitch',chipping:'chip',curving:'curve',curves:'curve',rolls:'roll',rolling:'roll',lengths:'length',distances:'distance',strikes:'strike',striking:'strike',stiffer:'stiff',tightness:'tight',shoulders:'shoulder',wrists:'wrist',ankles:'ankle',legs:'leg',stronger:'strength',strengthen:'strength',weights:'weight',minutes:'minute',mins:'minute',feet:'foot',ft:'foot',yardages:'yardage',yards:'yard',toes:'toe',heels:'heel',offline:'off-line'};
const terms=s=>normal(s).split(' ').map(w=>variant[w]||w).filter(w=>w&&!STOP.has(w));
const has=(hay,needle)=>(' '+hay+' ').includes(' '+normal(needle)+' ');
const RULES=[
 {label:'Controlled swing speed',pattern:/\b(?:swing speed|clubhead speed|club head speed|max speed|maximum speed|more distance off the tee|swing faster)\b/,dims:['Swing'],skills:['Speed Without Chaos','Driver','Tempo'],titles:['Tempo Ladder','Fairway Window Drill'],keys:['controlled swing effort','speed without chaos','tempo','driver']},
 {label:'Spine mobility',pattern:/\b(?:spine|lower back|back)\b.*\b(?:stiff|tight|mobility|stretch|warm up)\b|\b(?:stiff|tight|mobility|stretch)\b.*\b(?:spine|lower back)\b/,dims:['Stretch'],skills:['Pelvis','Thoracic'],titles:['Cat Cow','Standing Torso Turns'],keys:['spine','pelvic','torso','thoracic']},
 {label:'Strike location',pattern:/\b(?:heel|toe|shank(?:s|ing|ed)?|middle of the club|off cent(?:er|re)|centered contact|centred contact|sweet spot|face contact|high on the face|low on the face)\b/,dims:['Swing'],skills:['Strike','Contact','Driver','Centered Contact'],titles:['Strike Ladder','Heel/Toe Spray','Driver Contact Drill'],keys:['strike','face contact','centered contact','driver contact']},
 {label:'Green reading',pattern:/\b(?:misread|green reading|read (?:the )?green|reading (?:the )?break|breaking putt|putt breaks|read the break)\b/,dims:['Skill'],skills:['Green Reading','Putting Pace'],titles:['High/Low Read Drill','Breaking Clock','Clock Drill Breaking Putts'],keys:['green reading','break','reading']},
 {label:'Recovery & trouble',pattern:/\b(?:behind (?:a |the )?trees?|punch out|punch shot|recovery shot|bailout|trouble shot)\b/,dims:['Skill'],skills:['Recovery','Recovery and Trouble'],titles:['Punch Out Drill','Low Punch','Trouble to Number'],keys:['recovery','punch','trouble']},
 {label:'Wind & trajectory',pattern:/\b(?:headwind|crosswind|windy|into (?:a |the )?wind|flight(?:ed|ing)? (?:the )?(?:ball|shot|wedge)|low flight|wind management|wedge flight|iron flight|flight window)\b/,dims:['Skill','Swing'],skills:['Wind and Flight Management','Trajectory','Shot Shape'],titles:['Flighted Wedge Ladder','Low Punch'],keys:['wind','flight','trajectory']},
 {label:'Upper-back & shoulder mobility',pattern:/\b(?:upper back|thoracic|shoulder blades?|shoulders?)\b.*\b(?:tight|stiff|mobility|stretch|rotation|extension|warm up)\b|\b(?:tight|stiff|mobility|stretch|rotation|extension)\b.*\b(?:upper back|thoracic|shoulder blades?|shoulders?)\b/,dims:['Stretch'],skills:['Thoracic','Shoulders','Thoracic Rotation','Shoulder Mobility'],titles:[],keys:['thoracic','shoulder','upper back']},
 {label:'Ankle & foot mobility',pattern:/\b(?:ankles?|feet|foot)\b.*\b(?:tight|stiff|mobility|stretch|rotation|warm up)\b|\b(?:tight|stiff|mobility|stretch)\b.*\b(?:ankles?|feet|foot)\b/,dims:['Stretch'],skills:[],titles:[],keys:['ankle','foot','dorsiflexion']},
 {label:'Golf strength & control',pattern:/\b(?:core strength|core stability|core endurance|trunk control|trunk strength|stronger (?:legs|hips|glutes|core|grip|back)|(?:leg|hip|glute|grip|forearm|lower body|upper body|upper back|rotational) (?:strength|power|capacity|control)|strengthen (?:the side of )?(?:my )?(?:legs|hips|glutes|core|grip)|split squat|push up|wall push up|bodyweight strength|no weight strength|walking capacity|golf endurance|strength (?:drills?|exercises?|workout|at home)|(?:drills?|exercises?) for (?:golf )?strength)\b/,dims:['Strength'],skills:[],titles:[],keys:['core','strength','stability','grip','capacity','power']},
 {label:'Strike & low point',pattern:/\b(fat|thin|heavy|chunk(?:ed|ing|s)?|low point|ground before|ground first|behind the ball|before the ball|topp(?:ed|ing)|top(?:s)? the ball)\b/,dims:['Swing'],skills:['Strike','Low Point','Contact'],titles:['Brush After Ball','Tee Forward Drill','Strike Ladder'],keys:['low point','strike','contact']},
 {label:'Putting pace & distance',pattern:/\b(?:three|3)[ -]?(?:putt(?:s|ing|ed)?)\b|\b(lag putt(?:ing)?|downhill putt(?:s)?|uphill putt(?:s)?|long putt(?:s)?|putting pace|putt(?:s)? (?:pace|speed|distance|short|long)|(?:short|long) (?:on|with) (?:my )?putt(?:s)?|distance control on the green)\b/,dims:['Skill'],skills:['Lag Putting','Putting Pace'],titles:['Lag Ladder','Leave Inside 3ft','One Ball Putting','Speed Match Drill','Downhill Lag','Long Putt Random','Pre-Round Speed Finder'],keys:['lag putting','putting pace']},
 {label:'Short-putt start line',pattern:/\b(short putt(?:s|ing)?|miss(?:ed|ing)? (?:my )?(?:short|3 foot|three foot|4 foot|four foot) putt(?:s)?|putting start line|putt start line|push(?:es|ing)? (?:my )?putts?|pull(?:s|ing)? (?:my )?putts?|putts? start(?:s)? (?:off line|offline|left|right)|yips)\b/,dims:['Skill'],skills:['Short-Putt Reliability','Putting Start Line','Putting'],titles:['Gate Putting Narrow','3ft Circle','Chalk Line Drill','3-6-9 Ladder'],keys:['short putt','putting start line']},
 {label:'Face & path awareness',pattern:/\b(slice|slicing|sliced|slices|hook|hooking|hooked|hooks|push|pushing|pull|pulling|over the top|miss(?:es|ing)? (?:to the )?(?:right|left)|two way miss|clubface|swing path|ball curv(?:e|es|ing))\b/,dims:['Swing','Skill'],skills:['Path','Face','Clubface Control','Swing Path','Playable Tee Ball'],titles:['Barrier Drill','Driver Start Line','Start Line Gate','Path Gate'],keys:['swing path','clubface control','start direction','shot shape']},
 {label:'Tempo & transition',pattern:/\b(tempo|rhythm|rushed|rush(?:ing)?|transition|quick from the top|yank the club down|rush the downswing|too fast|casting)\b/,dims:['Swing'],skills:['Tempo','Transition','Sequence'],titles:['Rope Swing Drill','Pause at Top','Smooth 7i Tempo','Tempo Ladder'],keys:['tempo','transition','rhythm']},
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
 const negated=/\b(?:no longer|dont|don't|do not|not)\s+(?:miss\w*|slice\w*|slicing|hook\w*|struggl\w*|three.putt\w*)\b/i;
 const parts=raw.split(/\b(?:but|however|although|except)\b|[;.!?]+/i).map(s=>s.trim()).filter(Boolean).filter(s=>!negated.test(s));
 if(!parts.length)return '';
 if(parts.length===1)return parts[0];
 const problem=/\b(?:struggl\w*|miss\w*|fat|thin|heavy|chunk\w*|slice\w*|slicing|hook\w*|three.putt\w*|3.putt\w*|short putt\w*|rush\w*|inconsisten\w*|tight|stiff|poor|bad|difficult|problem|penalt\w*)\b/i;
 const negative=parts.filter(s=>problem.test(s)&&!/^\s*(?:no|not)\b/i.test(s)&&!/\b(?:no longer|dont|don't|not)\s+(?:miss\w*|slice\w*|slicing|hook\w*|struggl\w*)\b/i.test(s));
 return negative.length?negative.join(' '):raw;
}
export function getIssueTopics(query){
 const q=normal(issueText(query));
 // More specific symptoms precede general club/area cues.
 let matches=RULES.filter(r=>r.pattern.test(q));
 if(matches.some(r=>['Hip mobility','Upper-back & shoulder mobility','Ankle & foot mobility','Spine mobility'].includes(r.label)))matches=matches.filter(r=>r.label!=='Mobility & preparation');
 if(matches.some(r=>r.label==='Upper-back & shoulder mobility'))matches=matches.filter(r=>r.label!=='Spine mobility');
 if(matches.some(r=>r.label==='Golf strength & control'))matches=matches.filter(r=>!['Hip mobility','Mobility & preparation','Balance & stability','Upper-back & shoulder mobility','Spine mobility','Face & path awareness','Ankle & foot mobility'].includes(r.label));
 if(matches.some(r=>r.label==='Strike location')&&!/\b(?:driver|iron|club|face|strike|contact|swing|ball|shank(?:s|ing|ed)?)\b/.test(q))matches=matches.filter(r=>r.label!=='Strike location');
 const putting=/\b(?:putt(?:s|ing|ed|er)?|green reading)\b/.test(q),swing=/\b(?:slice|slicing|hook|hooking|driver|iron|swing|tee shot)\b/.test(q);
 if(putting&&!swing)matches=matches.filter(r=>!['Face & path awareness','Tempo & transition','Strike location','Strike & low point'].includes(r.label));
 if(matches.some(r=>r.label==='Green reading'))matches=matches.filter(r=>r.label!=='Putting');
 if(matches.some(r=>r.label==='Strike location'))matches=matches.filter(r=>!['Tee game','Approach play'].includes(r.label));
 if(/\b(?:pitch(?:es|ing)?|chip(?:s|ping)?|wedge shots?)\b/.test(q)&&!/\b(?:driver|iron|swing)\b/.test(q))matches=matches.filter(r=>!['Strike & low point','Strike location','Face & path awareness'].includes(r.label));
 if(matches.some(r=>['Putting pace & distance','Short-putt start line'].includes(r.label)))matches=matches.filter(r=>r.label!=='Putting');
 if(matches.some(r=>['Strike & low point','Face & path awareness','Tempo & transition','Controlled swing speed'].includes(r.label)))matches=matches.filter(r=>!['Tee game','Approach play'].includes(r.label));
 return matches;
}
// Positive metadata only. Never index avoidWhen, safety wording or homePolicy as match text.
const GENERIC=new Set('feel feels feeling make making use using try trying improve improvement better good great bad poor cannot cant dont doesn not no never without only easy simple best beginner beginners beginner friendly beginnerfriendly need want control consistent consistency repeatable repeatability comfortable movement move get time minute min exercise workout focus train training practice range home gym indoors indoor outdoors outside today round golf club target ball shot position motion starts start line right left side change more less very really session score scored available equipment weights weight bodyweight support supported body easy gentle normal controlled level appropriate suitable area'.split(' '));
const signalTerms=s=>[...new Set(terms(s).filter(t=>!GENERIC.has(t)&&!/^\d+$/.test(t)))];
const queryNormalize=s=>normal(s).replace(/\b(?:three|3) putt(?:s|ing|ed)?\b/g,'three putt').replace(/\b(?:off line|offline)\b/g,'offline').replace(/\b(?:upper back|upperback)\b/g,'upper back').replace(/\b(?:no longer|not anymore)\b/g,'');
export function healthConcern(query){
 return /\b(pain|painful|sore|injur(?:y|ed|ies)|dizz(?:y|iness)|numb(?:ness)?|tingl(?:ing|es)|swelling|hurt(?:s|ing)?|fracture|torn|surgery|rehab(?:ilitation)?|chest tightness|shortness of breath|unusual breathlessness|faint(?:ing|ed)?|unstable (?:footing|balance)|medical (?:condition|diagnosis|restriction))\b/i.test(String(query||''));
}
const timeWords={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,sixty:60};
export function getAskContext(query,filters={}){
 const q=normal(query);
 const time=q.match(/\b(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|sixty)\s*(?:minute(?:s)?|min(?:s)?)\b/);
 const statedMinutes=time?Number(timeWords[time[1]]??time[1]):0;
 const explicitMinutes=Number(filters.maxMinutes)||0;
 const maxMinutes=statedMinutes&&explicitMinutes?Math.min(statedMinutes,explicitMinutes):statedMinutes||explicitMinutes;
 const places=[];
 if(/\b(?:at home|from home|in (?:my |the |a )?(?:house|living room|garage|apartment)|home (?:practice|drill|exercise|workout)|no access to (?:a |the )?range)\b/.test(q))places.push('home');
 if(/\b(?:at|on|in|only have access to) (?:a |the |my )?(?:driving |practice |grass )?range\b/.test(q)&&!/\bno access to (?:a |the )?range\b/.test(q))places.push('range');
 if(/\b(?:at|on|in) (?:a |the |my )?(?:putting|practice) green\b/.test(q))places.push('green');
 if(/\b(?:at|in) (?:a |the |my )?(?:gym|weight room)\b/.test(q))places.push('gym');
 if(/\b(?:at|in|on) (?:a |the |my )?(?:short game area|practice bunker|chipping area)\b/.test(q))places.push('short');
 if(/\b(?:simulator|hitting bay|indoor bay|hitting mat|range mat|off (?:a |the )?mat|on (?:a |the )?mat)\b/.test(q))places.push('bay');
 if(filters.location)places.push(filters.location);
 const locations=[...new Set(places)];
 const noBall=/\b(?:no balls?|without (?:a |any |hitting |striking )?balls?|no ball(?:s)? practice|no club(?:s)?|without (?:a |any )?club(?:s)?)\b/.test(q);
 const noLoad=/\b(?:no (?:weights|weight|load|dumbbells|resistance|equipment)|without (?:any )?(?:weights|weight|load|dumbbells|resistance|equipment)|bodyweight|body weight)\b/.test(q);
 const noEquipment=/\b(?:no equipment|without (?:any )?equipment|equipment free)\b/.test(q);
 const clubs=[...new Set((q.match(/\b(?:driver|drives|irons?|wedges?|putt(?:s|ing|er)?|hybrids?|fairway woods?|woods?)\b/g)||[]).map(c=>/^driv/.test(c)?'driver':/^iron/.test(c)?'iron':/^wedge/.test(c)?'wedge':/^putt/.test(c)?'putter':/^hybrid/.test(c)?'hybrid':'fairway wood'))];
 return {locations,maxMinutes,noBall,noLoad,noEquipment,clubs,mat:/\b(?:hitting mat|range mat|off (?:a |the )?mat|on (?:a |the )?mat)\b/.test(q),forcedDivot:/\b(?:force|forcing|forced) (?:a |the )?divot\b/.test(q),rigidBarrier:/\b(?:rigid|hard|metal|wooden) barrier\b/.test(q),beginner:/\b(?:beginner|new to golf|just starting|first time|simple|easy|basic)\b/.test(q),labels:[...locations.map(l=>({home:'At home',range:'Driving range',green:'Putting green',short:'Short-game area',gym:'Gym',bay:'Indoor bay / mat'}[l]||l)),...(maxMinutes?[maxMinutes+' min or less']:[]),...(noBall?['No ball practice']:[]),...(noLoad?['No added weight']:[]),...(noEquipment?['No equipment']:[])]};
}
function compatibleContext(row,ctx){
 const {item,m}=row;if(!m)return false;const c=m.context||{},ball=normal(c.ballPractice),scored=normal(c.scoredLocation||c.displayLocation||c.ballPractice);
 const movement=['Stretch','Strength'].includes(item.dimension);
 // A supervised or advanced preparation remains discoverable manually in Explore, but not a self-directed recommendation.
 if(c.originalAdvanced||c.supervisionRequired)return false;
 if(ctx.mat&&c.grassRequired)return false;
 if(ctx.forcedDivot&&/forced divot|forcing a divot|force a divot/.test(normal(m.avoidWhen)))return false;
 if(ctx.rigidBarrier&&/rigid barrier/.test(normal(m.avoidWhen)))return false;
 const planning=/no ball tabletop planning/.test(ball)&&/no ball decision planning/.test(normal(c.homePolicy));
 if(ctx.noBall&&!movement&&!planning)return false;
 if(ctx.noLoad&&item.dimension==='Strength'&&!/bodyweight|no load|no ball|no equipment|soft towel|unloaded/.test(normal(c.equipmentMode)))return false;
 if(ctx.noEquipment&&(m.equipment||item.equipment||[]).some(v=>{
   const gear=normal(v);if(/^(?:none|no (?:equipment|load|ball|club|weight)|optional)\b/.test(gear))return false;
   // Ordinary household support may be used; do not assume a band, implements or gym apparatus.
   if(/\b(?:band|dumbbell|kettlebell|plate|medicine ball|dowel|towel|step|roller|strap|weights?|rack)\b/.test(gear))return true;
   return !/\b(?:floor|space|wall|countertop|counter|chair|rail|footwear|shoes|fixed support|mat or)\b/.test(gear);
 }))return false;
 if(ctx.maxMinutes&&Number(c.durationMinutes??minutes(item))>ctx.maxMinutes)return false;
 for(const loc of ctx.locations){
   if(loc==='home'&&!((movement&&c.locationsAvailable?.some(l=>/home|anywhere/i.test(l)))||planning))return false;
   if(loc==='gym'&&!(movement&&c.locationsAvailable?.some(l=>/gym|anywhere/i.test(l))))return false;
   if(loc==='green'&&!/putting green|practice green/.test(scored))return false;
   if(loc==='range'&&!(movement?c.locationsAvailable?.some(l=>/range|anywhere/i.test(l)):/range/.test(scored)))return false;
   if(loc==='short'&&!/short game|bunker|chipping|pitching/.test(scored))return false;
   if(loc==='bay'&&(movement||c.grassRequired||!/range|bay|simulator/.test(scored)))return false;
 }
 // A sole explicit club should not return drills for a different club or physical movement
 // unless the golfer explicitly asked for movement/strength (handled by the intent gate).
 if(ctx.clubs.length===1&&['Swing','Skill'].includes(item.dimension)&&m.clubTypes?.length&&!m.clubTypes.some(c=>normal(c).includes(ctx.clubs[0])||ctx.clubs[0]==='iron'&&/mid iron|short iron/.test(normal(c))))return false;
 if(ctx.clubs.includes('driver')&&/not suitable for driver/.test(normal(m.avoidWhen)))return false;
 return true;
}
const positiveIndex=indexed.map(row=>{
 const m=getDrillSearchMetadata(row.item.id);
 const phrases=(m?.symptomPhrases||[]).map(p=>({text:queryNormalize(p),words:signalTerms(queryNormalize(p))}));
 const fields=[row.title,m?.topic,m?.skill,m?.family,m?.recommendedWhen,...(m?.aliases||[])].filter(Boolean).join(' ');
 const signals=new Set(signalTerms(fields));
 return {...row,m,phrases,signals,positiveWords:new Set(terms(fields)),topicWords:new Set(signalTerms([m?.topic,m?.skill,m?.family,row.title].join(' ')))};
});
const freq=new Map();for(const row of positiveIndex)for(const w of row.signals)freq.set(w,(freq.get(w)||0)+1);
const weight=w=>Math.max(1,Math.log((DRILLS.length+1)/((freq.get(w)||0)+1)));
function metadataMatch(row,q,signals){
 let phraseScore=0,bestOverlap=0;
 for(const p of row.phrases){
   const matched=p.words.filter(w=>signals.includes(w));
   let score=matched.reduce((sum,w)=>sum+weight(w)*8,0);
   if(p.words.length&&matched.length===p.words.length&&matched.length>=2)score+=35;
   if(p.text.length>=6&&has(q,p.text))score+=75;
   if(score>phraseScore){phraseScore=score;bestOverlap=matched.length;}
 }
 const overlap=signals.filter(w=>row.signals.has(w)),topicOverlap=overlap.filter(w=>row.topicWords.has(w));
 const positiveScore=overlap.reduce((sum,w)=>sum+weight(w)*5,0)+topicOverlap.reduce((sum,w)=>sum+weight(w)*6,0);
 const significant=bestOverlap>=2||overlap.length>=2||signals.length===1&&overlap.some(w=>weight(w)>2.5&&row.topicWords.has(w));
 return {score:Math.min(230,phraseScore+positiveScore),significant,overlap:overlap.length,exactPhrase:phraseScore>=75};
}
function locationMatches(item,location){
 if(!location)return true;
 const labels=(item.locations||[]).map(normal).join(' ');
 return ({range:/\brange\b|practice facility/,green:/\bgreen\b/,short:/short game|bunker|chipping|pitching/,home:/\bhome\b|no ball|anywhere/,gym:/\bgym\b/,bay:/\bbay\b|simulator|indoor|\bnet\b/}[location]||/$a/).test(labels);
}
function minutes(item){return Number(item.dose?.totalMinutes??item.duration??(item.dose?.seconds!==undefined?item.dose.seconds/60:NaN));}
export function searchDrills({query='',dimension='All',location='',maxMinutes='',favorites=null,issue=false}={}){
 const searchText=issue?issueText(query):query;
 const q=queryNormalize(searchText),termsQ=[...new Set(terms(searchText))],intents=getIssueTopics(searchText),signals=signalTerms(q);
 const context=getAskContext(query,{location,maxMinutes});
 if(context.clubs.length===1&&context.clubs[0]==='putter'&&intents.some(r=>r.dims.includes('Swing')))context.clubs=[];
 if(issue&&healthConcern(query))return [];
 const favoriteSet=Array.isArray(favorites)?new Set(favorites):null;
 const available=positiveIndex.filter(row=>{const {item}=row;return (dimension==='All'||item.dimension===dimension)&&(!favoriteSet||favoriteSet.has(item.id))&&(issue?compatibleContext(row,context):locationMatches(item,location)&&(!maxMinutes||(Number.isFinite(minutes(item))&&minutes(item)<=Number(maxMinutes))));});
 if(!q)return issue?[]:available.map(x=>x.item);
 if(!termsQ.length&&!intents.length)return [];
 const scores=available.map(row=>{
   const {item,title,skill,area,primary,primaryWords,secondary,m}=row;
   if(title===normal(searchText))return {item,score:10000};
   let rank=has(title,q)?170:has(skill,q)?135:has(area,q)?115:0;
   let intentScore=0;
   for(const r of intents){
     if(!r.dims.includes(item.dimension)) continue;
     const specific=r.titles.findIndex(t=>normal(t)===title);
     let s=specific>=0?(issue?145:170)-specific*8:0;
     if(r.skills.some(k=>normal(k)===skill))s=Math.max(s,85);
     else if(r.keys.some(k=>has(skill,k)||has(title,k)||has(normal(m?.topic),k)))s=Math.max(s,78);
     else if(r.keys.some(k=>has(primary,k)))s=Math.max(s,35);
     intentScore=Math.max(intentScore,s);
   }
   const matched=termsQ.filter(t=>primaryWords.has(t)).length;
   const titleTerms=termsQ.filter(t=>words(title).has(t)).length;
   const secondaryMatched=termsQ.filter(t=>secondary.has(t)).length;
   const match=metadataMatch(row,q,signals);
   if(!issue){
     rank+=matched*12+titleTerms*15+match.score;
     if(termsQ.length>1&&matched===termsQ.length)rank+=18;
     if(!rank&&!intentScore&&(!secondaryMatched||termsQ.length>1))return {item,score:0};
     if(!rank&&!intentScore)rank=secondaryMatched*3;
     return {item,score:rank+intentScore};
   }
   // A recognized topic restricts candidates to the plausible dimensions; metadata expands
   // beyond curated titles only when positive evidence supports the topic.
   if(intents.length&&!intents.some(r=>r.dims.includes(item.dimension)))return {item,score:0};
   if(!intentScore&&!match.significant&&!match.exactPhrase&&rank<115)return {item,score:0};
   if(!intentScore&&match.overlap===0&&!match.exactPhrase&&rank<115)return {item,score:0};
   if(!signals.length&&!intentScore&&!match.exactPhrase&&rank<115)return {item,score:0};
   const base=intentScore+match.score+Math.min(30,matched*4+titleTerms*5)+rank*.35;
   const foundation=/foundation|individual|supported mobility|controlled strength|isometric foundation|baseline|feedback/i.test([m?.progression,m?.practiceFormat].join(' '));
   const advanced=/pressure|transfer|power|variation|random|capacity/i.test([m?.progression,m?.practiceFormat].join(' '));
   // Specific physical focus and shot-context evidence must beat generic "strength" or "driver" words.
   const specificStrength=intents.some(r=>r.label==='Golf strength & control');
   if(item.dimension==='Strength'&&specificStrength){
     const focus=/\b(?:rotational|rotation) (?:power|strength)\b/.test(q)?/rotational|rotation|anti rotation/:/\b(?:grip|forearm)\b/.test(q)?/grip|forearm/:/\b(?:core|trunk)\b/.test(q)?/core|trunk|anti rotation/:/\b(?:leg|legs|lower body|glute|glutes|hips|hip)\b/.test(q)?/leg|lower body|glute|hip|squat|hinge|lunge|calf/:/\b(?:upper back|upper body|shoulder)\b/.test(q)?/upper back|upper body|shoulder|scapular/:null;
     if(focus&&!focus.test(normal([m?.topic,m?.skill,m?.family,row.title].join(' '))))return {item,score:0};
   }
   const score=base+(foundation?15:0)-(advanced?12:0)+(context.beginner?(foundation?20:-18):0);
   return {item,score};
 });
 const ranked=scores.filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.item.title.localeCompare(b.item.title)||a.item.id.localeCompare(b.item.id));
 if(!issue)return ranked.map(x=>x.item);
 // Show different starting options before repeating six variants of a single family.
 const first=[],later=[],seen=new Set();
 const cutoff=ranked[0]?.score>=10000?10000:Math.max(30,(ranked[0]?.score||0)*.36);
 for(const r of ranked.filter(x=>x.score>=cutoff)){const family=getDrillSearchMetadata(r.item.id)?.familyId;if(family&&seen.has(family))later.push(r);else{first.push(r);if(family)seen.add(family);}}
 return [...first,...later].slice(0,36).map(r=>r.item);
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
