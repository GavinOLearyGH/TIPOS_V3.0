
import {DRILLS,DIMENSIONS,LOCATIONS,countByDimension,searchDrills,getIssueTopics,getDrill} from './drills.js';
import {askSafety,getAskGuidance} from './ask-guidance.js';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options=(items,selected)=>items.map(([v,l])=>'<option value="'+escape(v)+'" '+(v===selected?'selected':'')+'>'+escape(l)+'</option>').join('');
const path=(id,source)=>'#/drill/'+encodeURIComponent(id)+'/'+source;
const duration=item=>item.dose?.seconds&&item.duration<1?item.dose.seconds+' sec':item.duration?item.duration+' min':'';
const meta=item=>[item.dimension,item.skill,duration(item)].filter(Boolean).join(' · ');
function row(item,source,favorites){
 return '<a class="drill-row" href="'+path(item.id,source)+'"><div class="drill-row-content"><span class="topic-tag">'+escape(meta(item))+'</span><strong>'+escape(item.title)+'</strong><small>'+escape((item.locations||[]).join(' · '))+'</small>'+(favorites.includes(item.id)?'<small class="favorite-label">★ Saved</small>':'')+'</div><span class="chevron" aria-hidden="true">›</span></a>';
}
function filterControls(s,showDimension=true){
 return '<div class="drill-filters">'+(showDimension?'<label>Dimension<select name="dimension" aria-label="Dimension" class="tip-input">'+options([['All','All dimensions'],...DIMENSIONS.map(d=>[d,d+' ('+countByDimension[d]+')'])],s.dimension)+'</select></label>':'')+
 '<label>Location<select class="tip-input" name="location" aria-label="Location">'+options(LOCATIONS,s.location)+'</select></label><label>Time available<select class="tip-input" name="maxMinutes" aria-label="Time available">'+options([['','Any duration'],['5','5 minutes or less'],['10','10 minutes or less'],['15','15 minutes or less'],['30','30 minutes or less']],s.maxMinutes)+'</select></label></div>';
}
const examples=['Why am I slicing?','Improve my putting','I hit my irons fat','I keep three-putting'];
export function renderAskCard(s,home=false){
 return '<form id="askTipForm" class="tip-card ask-tip-card" data-mode="ask">'+(home?'<h2>Ask TIP</h2>':'')+
 '<label for="askTipQuery">What’s on your mind about your golf?</label><textarea id="askTipQuery" class="tip-input ask-tip-input" name="query" rows="2" maxlength="300" required placeholder="I’m struggling with…">'+escape(s.query)+'</textarea>'+
 '<button class="tip-button tip-button--primary" type="submit">Ask TIP</button>'+
 (!s.query?'<div class="ask-examples"><span class="muted">Try asking</span><div class="example-queries">'+examples.slice(0,home?2:4).map(text=>'<button type="button" data-action="example-query" data-query="'+escape(text)+'" class="small-button">'+escape(text)+'</button>').join('')+'</div></div>':'')+
 (!home?'<details class="ask-filter-details" '+(s.dimension!=='All'||s.location||s.maxMinutes?'open':'')+'><summary>Refine drill results</summary>'+filterControls(s)+'</details>':'')+
 '</form>';
}
export function renderDrillResults(s,favorites,mode,source=mode){
 const issue=mode==='ask',saved=mode==='favorites';
 const q=s.query.trim();
 if(issue&&askSafety(q))return '<section class="tip-card ask-answer" aria-labelledby="askAnswerHeading"><h2 id="askAnswerHeading" tabindex="-1">Start with professional advice</h2><p>TIPCoach cannot assess pain or injury. Do not work through pain; seek advice from a qualified health professional before choosing exercises.</p><a href="#/explore" class="arrow-link">Browse the catalog separately <span aria-hidden="true">→</span></a></section>';
 if(issue&&!q)return '';
 let results=issue&&!/[a-z0-9]/i.test(q)?[]:searchDrills({...s,issue,favorites:saved?favorites:null});
 const advice=issue?getAskGuidance(q,results):null;
 // Curated general questions are answered without loosely matched drill recommendations.
 if(advice?.kind==='topic')results=[];
 const hints=issue&&advice.kind!=='topic'?getIssueTopics(q).map(x=>x.label):[];
 const visible=results.slice(0,s.limit);
 const answer=issue?'<section class="tip-card ask-answer" aria-labelledby="askAnswerHeading"><div class="card-title"><span class="ask-answer-mark" aria-hidden="true">TIP</span><h2 id="askAnswerHeading" tabindex="-1">TIP Says</h2></div><p>'+escape(advice.body)+'</p><p><strong>Your next step</strong><br>'+escape(advice.focus)+'</p>'+
 (advice.multiple?'<p class="info">Start with one focus area at a time.</p>':'')+
 (hints.length?'<p class="topic-tag">Related topics: '+escape(hints.join(' · '))+'</p>':'')+
 (advice.topicId?'<a class="arrow-link" href="#/ask/'+escape(advice.topicId)+'">Read more <span aria-hidden="true">→</span></a>':'')+
 '<p class="info">Curated guidance, not a swing diagnosis. Professional review pending.</p></section>':'';
 const title=issue?'Recommended drills':saved?'Saved drills':'Drill Catalog';
 const result=(!results.length&&advice?.kind==='topic')?'':'<section class="tip-card drill-results"><div class="drill-results-heading"><h2>'+title+'</h2><span class="muted" role="status">'+results.length+' '+(results.length===1?'match':'matches')+'</span></div>'+
 (!results.length?'<p class="muted">'+(saved?'No saved drills match these filters.':'No drills match this search. Try a shorter or more specific golf term, or change the filters.')+'</p>':visible.map(item=>row(item,source,favorites)).join(''))+
 (results.length>s.limit?'<button type="button" class="tip-button tip-button--secondary" data-action="more-drills">'+(issue?'See more related drills':'Show more')+' ('+visible.length+' of '+results.length+')</button>':'')+'</section>';
 return answer+result;
}
export function renderDrills(s,favorites,mode){
 const issue=mode==='ask',saved=mode==='favorites';
 if(issue)return '<section class="intro"><h1>Ask TIP</h1></section>'+renderAskCard(s)+'<div id="drillResults">'+renderDrillResults(s,favorites,'ask')+'</div><a class="arrow-link" href="#/favorites">Saved drills ('+favorites.length+') <span aria-hidden="true">→</span></a><a class="arrow-link" href="#/ask/topics">Common golf questions <span aria-hidden="true">→</span></a>';
 return '<section class="intro"><h1>'+(saved?'Saved drills':'Explore')+'</h1><p class="subtitle">'+(saved?'Your favourite drills, ready when you need them.':'Browse all '+DRILLS.length+' practices across Stretch, Strength, Swing and Skill.')+'</p></section>'+
 '<form id="drillSearchForm" class="tip-card" data-mode="'+mode+'"><label for="drillQuery">Search drills</label><input type="search" id="drillQuery" name="query" class="tip-input" value="'+escape(s.query)+'" maxlength="300" placeholder="Drill, skill or issue">'+
 filterControls(s)+'<button class="tip-button tip-button--primary" type="submit">Search catalog</button>'+(s.query||s.dimension!=='All'||s.location||s.maxMinutes?'<button class="small-button" type="button" data-action="clear-drills">Clear search & filters</button>':'')+'</form>'+
 '<div id="drillResults">'+renderDrillResults(s,favorites,mode)+'</div>'+
 (saved?'':'<a class="arrow-link" href="#/favorites">Saved drills ('+favorites.length+') <span aria-hidden="true">→</span></a><a class="arrow-link" href="#/explore/topics">Golf development topics <span aria-hidden="true">→</span></a>')+
 '<p class="review-note">Curriculum preview · Professional review pending.</p>';
}
const list=values=>'<ul>'+values.map(v=>'<li>'+escape(v)+'</li>').join('')+'</ul>';
const section=(title,values)=>Array.isArray(values)&&values.length?'<section class="tip-card drill-detail-section"><h2>'+title+'</h2>'+list(values)+'</section>':'';
const doseLabels={balls:'Balls',sets:'Sets',reps:'Reps',repsPerSet:'Reps per set',seconds:'Seconds',restSeconds:'Rest (seconds)',totalMinutes:'Total minutes'};
export function renderDrillDetail(id,source,favorites){
 const item=getDrill(id);
 if(!item)return '<section class="tip-card"><h1>Drill unavailable</h1><a class="tip-button tip-button--secondary" href="#/explore">Back to catalog</a></section>';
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
 '<section class="tip-card"><h2>Reflect on your practice</h2>'+(item.journalPrompt?'<p>'+escape(item.journalPrompt)+'</p>':'<p>What did you notice? What would you work on next?</p>')+'<a class="tip-button tip-button--primary" href="#/tell/'+encodeURIComponent(id)+'">Record a practice reflection</a></section>'+
 '<p class="info">Original curriculum · '+escape(item.source||'TIP')+' · '+escape(item.id)+'</p>';
}
