
import {DRILLS,DIMENSIONS,LOCATIONS,countByDimension,searchDrills,getIssueTopics,getDrill,getAskContext} from './drills.js';
import {askSafety,getAskGuidance} from './ask-guidance.js';
import {getDevelopedDrill} from './developed-drills.js';
import {getDrillSearchMetadata} from './drill-search-metadata.js';
import {coachingQuery,recommendationDetails} from './coaching-experience.js';
import {getHandoff} from './phase4d-handoffs.js';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options=(items,selected)=>items.map(([v,l])=>'<option value="'+escape(v)+'" '+(v===selected?'selected':'')+'>'+escape(l)+'</option>').join('');
const path=(id,source)=>'#/drill/'+encodeURIComponent(id)+'/'+source;
const duration=item=>item.dose?.seconds&&item.duration<1?item.dose.seconds+' sec':item.duration?item.duration+' min':'';
const meta=item=>[item.dimension,item.skill,duration(item)].filter(Boolean).join(' · ');
function row(item,source,favorites,first=false){
 const developed=getDevelopedDrill(item.id),searchMeta=getDrillSearchMetadata(item.id);
 return '<a class="drill-row" href="'+path(item.id,source)+'"><div class="drill-row-content">'+(first?'<span class="topic-tag">Start here</span>':'')+'<span class="topic-tag">'+escape(meta(item))+'</span><strong>'+escape(item.title)+'</strong><small>'+escape(developed?developed.location:(item.locations||[]).join(' · '))+'</small>'+(developed?'<small class="developed-row-note">'+escape(developed.recommendation)+'</small><span class="developed-status">Updated instructions · Preview</span>':'')+(first&&searchMeta?.observableGoal?'<small class="developed-row-note"><strong>Practice goal:</strong> '+escape(searchMeta.observableGoal)+'</small>':'')+(favorites.includes(item.id)?'<small class="favorite-label">★ Saved</small>':'')+'</div><span class="chevron" aria-hidden="true">›</span></a>';
}
function filterControls(s,showDimension=true){
 return '<div class="drill-filters">'+(showDimension?'<label>Dimension<select name="dimension" aria-label="Dimension" class="tip-input">'+options([['All','All dimensions'],...DIMENSIONS.map(d=>[d,d+' ('+countByDimension[d]+')'])],s.dimension)+'</select></label>':'')+
 '<label>Location<select class="tip-input" name="location" aria-label="Location">'+options(LOCATIONS,s.location)+'</select></label><label>Time available<select class="tip-input" name="maxMinutes" aria-label="Time available">'+options([['','Any duration'],['5','5 minutes or less'],['10','10 minutes or less'],['15','15 minutes or less'],['30','30 minutes or less']],s.maxMinutes)+'</select></label></div>';
}
const examples=['Why am I slicing?','Improve my putting','I hit my irons fat','I keep three-putting'];
export function renderAskCard(s,home=false){
 return '<form id="askTipForm" class="tip-card ask-tip-card" data-mode="ask">'+
 '<label for="askTipQuery">What’s on your mind about your golf?</label><textarea id="askTipQuery" class="tip-input ask-tip-input" name="query" rows="2" maxlength="300" required placeholder="I’m struggling with…">'+escape(s.query)+'</textarea>'+
 '<button class="tip-button tip-button--primary" type="submit">Ask TIP</button>'+
 (!s.query?'<div class="ask-examples"><span class="muted">Try asking</span><div class="example-queries">'+examples.slice(0,home?2:4).map(text=>'<button type="button" data-action="example-query" data-query="'+escape(text)+'" class="small-button">'+escape(text)+'</button>').join('')+'</div></div>':'')+
 (!home?'<details class="ask-filter-details" '+(s.dimension!=='All'||s.location||s.maxMinutes?'open':'')+'><summary>Refine drill results</summary>'+filterControls(s)+'</details>':'')+
 '</form>';
}
function renderHandoff(item,context){
 const handoff=getHandoff(item,context);
 if(!handoff)return '';
 return '<aside class="tipos-handoff" aria-label="Guided practice"><span class="topic-tag">'+escape(handoff.product)+' · Guided practice</span><h3>'+escape(handoff.name+(handoff.product==='TIP7'?' in Foundation':' practice'))+'</h3><p>'+escape(handoff.body)+'</p><a class="tip-button tip-button--secondary" href="'+escape(handoff.href)+'">'+(handoff.product==='TIP7'?'View TIP7 Foundation':'Open TIP9 practice')+' <span aria-hidden="true">→</span></a></aside>';
}
function primaryRecommendation(item,source,favorites){
 const developed=getDevelopedDrill(item.id),details=recommendationDetails(item);
 return '<div class="primary-practice"><a class="drill-row" href="'+path(item.id,source)+'"><div class="drill-row-content"><span class="topic-tag">Start here</span><h3>'+escape(item.title)+'</h3><small>'+escape([item.dimension,developed?.location||(item.locations||[]).join(' · '),developed?.duration||duration(item)].filter(Boolean).join(' · '))+'</small>'+
 '<div class="coaching-reason"><strong>Why this drill?</strong><p>'+escape(details.why)+'</p></div>'+
 '<div class="coaching-next"><strong>Your next step</strong><small>Check the drill’s setup and safety first.</small><p>'+escape(details.action)+'</p></div>'+
 '<small class="coaching-goal"><strong>Practice goal:</strong> '+escape(details.goal)+'</small>'+
 (favorites.includes(item.id)?'<small class="favorite-label">★ Saved</small>':'')+
 '<span class="coaching-view">View drill <span aria-hidden="true">→</span></span><span class="developed-status">Updated instructions · Preview</span></div></a></div>';
}
function clarificationCard(c){
 return '<section class="tip-card ask-answer coaching-clarification" aria-labelledby="askAnswerHeading"><div class="card-title"><span class="ask-answer-mark" aria-hidden="true">TIP</span><h2 id="askAnswerHeading" tabindex="-1">One quick question</h2></div><p class="clarification-question">'+escape(c.question)+'</p><div class="clarification-options">'+
 c.choices.map(choice=>'<button type="button" class="small-button" data-action="clarify-ask" data-choice="'+escape(choice.id)+'">'+escape(choice.label)+'</button>').join('')+
 '</div><button type="button" class="small-button clarification-skip" data-action="clarify-ask" data-choice="skip">Not sure — show me a starting point</button></section>';
}
export function renderDrillResults(s,favorites,mode,source=mode){
 const issue=mode==='ask',saved=mode==='favorites';
 const original=s.query.trim();
 if(issue&&askSafety(original))return '<section class="tip-card ask-answer" aria-labelledby="askAnswerHeading"><h2 id="askAnswerHeading" tabindex="-1">Start with professional advice</h2><p>TIPCoach cannot assess pain or injury. Do not work through pain; seek advice from a qualified health professional before choosing exercises.</p><a href="#/explore" class="arrow-link">Browse the catalog separately <span aria-hidden="true">→</span></a></section>';
 if(issue&&!original)return '';
 const coaching=issue?coachingQuery(s):null;
 if(coaching?.needsAnswer)return clarificationCard(coaching.question);
 const q=coaching?.query||original;
 let results=issue&&!/[a-z0-9]/i.test(q)?[]:searchDrills({...s,query:q,issue,favorites:saved?favorites:null});
 const advice=issue?getAskGuidance(q,results):null;
 if(advice?.kind==='topic')results=[];
 const context=issue?getAskContext(q,s):null;
 const hints=issue&&advice.kind!=='topic'?getIssueTopics(q).map(x=>x.label):[];
 const visible=results.slice(0,s.limit);
 const primary=issue&&visible.length?visible[0]:null;
 const refinement=coaching?.selected||coaching?.skipped?'<div class="coaching-refinement"><span class="info">'+escape(coaching.selected?'Your focus: '+coaching.selected.label:'Starting with a general observation')+'</span><button type="button" class="small-button" data-action="change-clarification">Change</button></div>':'';
 const answer=issue?'<section class="tip-card ask-answer" aria-labelledby="askAnswerHeading"><div class="card-title"><span class="ask-answer-mark" aria-hidden="true">TIP</span><h2 id="askAnswerHeading" tabindex="-1">TIP Says</h2></div>'+refinement+'<p>'+escape(advice.body)+'</p>'+
 (context?.labels.length?'<p class="info">Practice constraints: '+escape(context.labels.join(' · '))+'</p>':'')+
 (primary?primaryRecommendation(primary,source,favorites):'<p><strong>Your next step</strong><br>'+escape(!results.length&&context?.labels.length&&advice.kind!=='topic'?'I couldn’t find a complete drill within those practice constraints. Choose a suitable practice area or describe a different skill.':advice.focus)+'</p>')+
 (primary?renderHandoff(primary,context):'')+
 (hints.length?'<p class="topic-tag">Related topics: '+escape(hints.join(' · '))+'</p>':'')+
 (advice.multiple&&!coaching?.selected?'<p class="info">Start with one focus area at a time.</p>':'')+
 (advice.kind==='restricted'?'<a class="arrow-link" href="#/explore">Browse the catalog <span aria-hidden="true">→</span></a>':'')+
 (advice.topicId?'<a class="arrow-link" href="#/ask/'+escape(advice.topicId)+'">Read more <span aria-hidden="true">→</span></a>':'')+
 '<p class="info">Curated guidance, not a swing diagnosis. Professional review pending.</p></section>':'';
 const title=issue?'Recommended drills':saved?'Saved drills':'Drill Catalog';
 const others=primary?visible.slice(1):visible;
 const result=(!results.length&&advice?.kind==='topic')||(primary&&results.length===1)?'':'<section class="tip-card drill-results"><div class="drill-results-heading"><h2>'+title+'</h2><span class="muted" role="status">'+results.length+' '+(results.length===1?'match':'matches')+'</span></div>'+
 (primary?'<p class="info">Other options to explore if needed.</p>':'')+
 (!results.length?'<p class="muted">'+(saved?(favorites.length?'No saved drills match these filters.':'No saved drills yet. Tap Save drill on any drill you want to revisit.'):issue&&context?.labels.length?'No drills match this search with those practice constraints. Try another suitable location or describe a different skill.':'No drills match this search. Try a shorter or more specific golf term, or change the filters.')+'</p>'+(saved&&!favorites.length?'<a class="arrow-link" href="#/explore">Explore drills <span aria-hidden="true">→</span></a>':''):others.map(item=>row(item,source,favorites)).join(''))+
 (results.length>s.limit?'<button type="button" class="tip-button tip-button--secondary" data-action="more-drills">'+(issue?'See more related drills':'Show more')+' ('+visible.length+' of '+results.length+')</button>':'')+'</section>';
 return answer+result;
}
export function renderDrills(s,favorites,mode){
 const issue=mode==='ask',saved=mode==='favorites';
 if(issue)return '<section class="intro"><h1>Ask TIP</h1></section>'+renderAskCard(s)+'<div id="drillResults">'+renderDrillResults(s,favorites,'ask')+'</div><a class="arrow-link" href="#/explore">Explore drills <span aria-hidden="true">→</span></a><a class="arrow-link" href="#/ask/topics">Common golf questions <span aria-hidden="true">→</span></a>';
 return '<section class="intro"><h1>Explore</h1><p class="subtitle">Browse '+DRILLS.length+' drills across Stretch, Strength, Swing and Skill.</p></section>'+
 '<nav class="explore-tabs" aria-label="Explore drills"><a href="#/explore" '+(!saved?'aria-current="page"':'')+'>All drills</a><a href="#/explore/saved" '+(saved?'aria-current="page"':'')+'>Saved drills ('+favorites.length+')</a></nav>'+
 '<form id="drillSearchForm" class="tip-card" data-mode="'+mode+'"><label for="drillQuery">Search drills</label><input type="search" id="drillQuery" name="query" class="tip-input" value="'+escape(s.query)+'" maxlength="300" placeholder="Drill, skill or issue">'+
 filterControls(s)+'<button class="tip-button tip-button--primary" type="submit">'+(saved?'Search saved drills':'Search catalog')+'</button>'+(s.query||s.dimension!=='All'||s.location||s.maxMinutes?'<button class="small-button" type="button" data-action="clear-drills">Clear search & filters</button>':'')+'</form>'+
 '<div id="drillResults">'+renderDrillResults(s,favorites,mode)+'</div>'+
 (saved?'':'<a class="arrow-link" href="#/explore/topics">Golf development topics <span aria-hidden="true">→</span></a>')+
 '<p class="review-note">Curriculum preview · Professional review pending.</p>';
}
const list=values=>'<ul>'+values.map(v=>'<li>'+escape(v)+'</li>').join('')+'</ul>';
const section=(title,values)=>Array.isArray(values)&&values.length?'<section class="tip-card drill-detail-section"><h2>'+title+'</h2>'+list(values)+'</section>':'';
const doseLabels={balls:'Balls',sets:'Sets',reps:'Reps',repsPerSet:'Reps per set',seconds:'Seconds',restSeconds:'Rest (seconds)',totalMinutes:'Total minutes'};
function developedSteps(title,steps,kind){
 return '<section class="tip-card developed-section"><h2>'+title+'</h2><ol class="developed-steps '+kind+'">'+steps.map(step=>'<li><strong>'+escape(step.title)+'</strong><p>'+escape(step.text)+'</p></li>').join('')+'</ol></section>';
}
function renderDevelopedDetail(item,d,source,favorites,context){
 const saved=favorites.includes(item.id);
 const facts=d.practice.map(f=>'<span><small>'+escape(f.label)+'</small><strong>'+escape(f.value)+'</strong></span>').join('');
 const sectionText=(title,body)=>'<section class="tip-card developed-section"><h2>'+title+'</h2><p>'+escape(body)+'</p></section>';
 return '<a class="back" href="#/'+source+'">← '+({home:'Ask TIP',ask:'Ask TIP',explore:'Explore',favorites:'Saved drills',golfer:'My Golf'}[source])+'</a>'+
 '<section class="intro developed-intro" data-content-revision="'+escape(d.revision)+'"><span class="topic-tag">'+escape([item.dimension,item.skill].filter(Boolean).join(' · '))+'</span><h1>'+escape(item.title)+'</h1><p class="subtitle">'+escape(d.summary)+'</p><div class="developed-meta"><span>'+escape(d.location)+'</span><span>'+escape(d.duration)+'</span></div><p class="info developed-review">'+escape(d.status)+' · Professional review pending.</p></section>'+
 '<button class="tip-button tip-button--secondary" data-action="favorite-drill" data-id="'+escape(item.id)+'" aria-pressed="'+saved+'">'+(saved?'★ Remove from saved drills':'☆ Save drill')+'</button>'+
 sectionText('Why this drill?',d.purpose)+
 '<section class="tip-card developed-section"><h2>Practice plan</h2><div class="dose-grid developed-dose">'+facts+'</div></section>'+
 section('What you need',d.equipment)+
 '<section class="tip-card developed-safety"><h2>Before you start</h2><p>'+escape(d.safety)+'</p></section>'+
 developedSteps('Set up',d.setup,'setup-steps')+
 developedSteps('What to do',d.execution,'execution-steps')+
 '<section class="tip-card drill-cue developed-cue"><span class="topic-tag">TIP Says</span><p>'+escape(d.cue)+'</p></section>'+
 '<section class="tip-card developed-section"><h2>Success criteria</h2><div class="developed-score"><strong>'+escape(d.successTarget)+'</strong><span>'+escape(d.successLabel)+'</span></div>'+list(d.success)+'</section>'+
 section('What to notice',d.notice)+
 '<section class="tip-card developed-section"><h2>If it goes wrong</h2><div class="developed-troubleshoot">'+d.reset.map(r=>'<div><h3>'+escape(r.title)+'</h3><p>'+escape(r.text)+'</p></div>').join('')+'</div></section>'+
 '<section class="tip-card developed-section"><h2>Adjust the practice</h2><div class="developed-adjust"><h3>Make it easier</h3><p>'+escape(d.easier)+'</p><h3>Make it harder</h3><p>'+escape(d.harder)+'</p></div></section>'+
 sectionText('Take it to the course',d.transfer)+renderHandoff(item,context)+
 '<section class="tip-card developed-section"><h2>How did it go?</h2><p>'+escape(d.journalPrompt)+'</p><a class="tip-button tip-button--primary" href="#/tell/'+encodeURIComponent(item.id)+'/'+source+'">Add note</a></section>';
}
export function renderDrillDetail(id,source,favorites,context){
 const item=getDrill(id);
 if(!item)return '<section class="tip-card"><h1>Drill unavailable</h1><a class="tip-button tip-button--secondary" href="#/explore">Back to catalog</a></section>';
 const developed=getDevelopedDrill(id);
 if(developed)return renderDevelopedDetail(item,developed,source,favorites,context);
 const saved=favorites.includes(id);
 const dose=Object.entries(item.dose||{}).filter(([,v])=>v!=null).map(([k,v])=>'<span><small>'+escape(doseLabels[k]||k)+'</small><strong>'+escape(v)+'</strong></span>').join('');
 return '<a class="back" href="#/'+source+'">← '+({home:'Ask TIP',ask:'Ask TIP',explore:'Explore',favorites:'Saved drills',golfer:'My Golf'}[source])+'</a>'+
 '<section class="intro"><span class="topic-tag">'+escape(meta(item))+'</span><h1>'+escape(item.title)+'</h1><p class="subtitle">'+escape(item.summary||item.purpose)+'</p><p class="muted">'+escape((item.locations||[]).join(' · '))+'</p></section>'+
 '<p class="review-note">General practice curriculum · Professional review pending. Choose a suitable practice area and stop for pain or loss of control.</p>'+
 '<button class="tip-button tip-button--secondary" data-action="favorite-drill" data-id="'+escape(id)+'" aria-pressed="'+saved+'">'+(saved?'★ Remove from saved drills':'☆ Save drill')+'</button>'+
 (dose?'<section class="tip-card"><h2>Practice plan</h2><div class="dose-grid">'+dose+'</div></section>':'')+
 section('What you need',item.equipment)+section('What to do',item.instructions)+section('Success criteria',item.success)+section('What to notice',item.notice)+
 (item.coachNote?'<section class="tip-card drill-cue"><h2>Coach cue</h2><p>'+escape(item.coachNote)+'</p></section>':'')+
 ((item.easier||[]).length||(item.harder||[]).length?'<details class="tip-card"><summary>Adjust the practice</summary>'+((item.easier||[]).length?'<h3>Make it easier</h3>'+list(item.easier):'')+((item.harder||[]).length?'<h3>Make it harder</h3>'+list(item.harder):'')+'</details>':'')+
 section('Safety',item.safety)+
 '<section class="tip-card"><h2>How did it go?</h2>'+(item.journalPrompt?'<p>'+escape(item.journalPrompt)+'</p>':'<p>What did you notice? What would you work on next?</p>')+'<a class="tip-button tip-button--primary" href="#/tell/'+encodeURIComponent(id)+'/'+source+'">Add note</a></section>'+
 '<p class="info">Original curriculum · '+escape(item.source||'TIP')+' · '+escape(item.id)+'</p>';
}
