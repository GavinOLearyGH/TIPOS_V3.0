import {highlightModes,selectHighlights} from './highlights-data.mjs?v=1';
import {highlightLabels} from '../core/scoring-highlights.mjs';

const count=new Intl.NumberFormat('en-US');
const pct=new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:2});
const date=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const pretty=day=>date.format(new Date(day+'T12:00Z'));
const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
};

export function mountHighlights(root,data,{snapshot=false,sharedPeriod=false}={}){
    if(!root)return;
    const mode=node('select'),period=node('select'),modeWrap=node('label','Play type'),periodWrap=node('label','Period');
    const heading=node('h3','Scoring highlights');
    heading.id='scoring-highlights-title';root.setAttribute('aria-labelledby',heading.id);
    for(const [value,label] of Object.entries({daily:'Daily Challenge · all modes',...highlightModes,all:'All recorded play'}))
        mode.add(new Option(label,value));
    for(const [value,label] of [[1,'Today'],[7,'Last 7 days'],[30,'Last 30 days'],[0,'All time']])
        period.add(new Option(label,value,false,value===0));
    modeWrap.append(mode);periodWrap.append(period);
    const filters=node('div',undefined,'filters highlight-filters');filters.append(modeWrap);
    if(!sharedPeriod)filters.append(periodWrap);
    if(sharedPeriod)period.value='7';
    const header=node('div',undefined,'card-head performance-head');
    const title=node('div');title.append(node('p','Aces and low scores','eyebrow'),heading);header.append(title,filters);
    const context=node('p',snapshot?'Export snapshot through '+pretty(data.through)+' Eastern · Player names anonymized.':'Saved results · Eastern time','footnote');
    const metrics=node('div',undefined,'performance-metrics');
    const coverage=node('p',undefined,'footnote');coverage.setAttribute('role','status');
    const recent=node('h4','Saved Scoring Results');recent.id='saved-scoring-results-title';
    const table=node('table',undefined,'compact');table.setAttribute('aria-labelledby',recent.id);
    const head=table.createTHead().insertRow();
    for(const key of ['Date','Player','Play type','Hole','Score']){
        const th=node('th',key);th.scope='col';head.append(th);
    }
    const body=table.createTBody(),scroll=node('div',undefined,'highlight-scroll');
    scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Saved Scoring Results');
    scroll.append(table);
    const empty=node('p','No saved highlights in this selection.','footnote');
    root.replaceChildren(header,context,metrics,coverage,recent,scroll,empty);
    function stat(label,value,detail){
        const item=node('div',undefined,'performance-metric');
        item.append(node('p',label,'label'),node('strong',value),node('p',detail,'footnote'));
        return item;
    }
    function render(){
        const r=selectHighlights(data,{period:Number(period.value),mode:mode.value});
        metrics.replaceChildren(
            stat('Ace attempts',count.format(r.attempts),'Recorded par-3 tee shots'),
            stat('Aces',count.format(r.aces),'Clean one-stroke hole-outs'),
            stat('Par-3 ace rate',r.rate===null?'—':pct.format(r.rate),count.format(r.rateAces)+' of '+count.format(r.attempts)+' attempts'),
            stat('Eagles',count.format(r.eagles),'Exactly 2 under · includes par-3 aces'),
            stat('Albatrosses',count.format(r.albatrosses),'Exactly 3 under · includes par-4 aces'));
        const notes=[r.first?'Rate coverage '+pretty(r.first)+(r.first===r.last?'':' – '+pretty(r.last))+'.':'No verified tee shots in this selection.'];
        if(r.withoutReplay)notes.push(count.format(r.withoutReplay)+' confirmed results without a shot log included.');
        if(r.ambiguous)notes.push(count.format(r.ambiguous)+' ambiguous legacy records excluded.');
        if(r.missing)notes.push(count.format(r.missing)+' records without enough tee-shot detail excluded.');
        coverage.textContent=notes.join(' ');
        body.replaceChildren(...r.highlights.slice(0,25).map(h=>{
            const row=node('tr');
            for(const value of [pretty(h.date),h.name??'Not posted',highlightModes[h.mode]+(h.event?' · '+h.event:''),
                h.hole==null?'Not recorded':(typeof h.hole==='number'?'No. '+h.hole:h.hole),
                highlightLabels[h.card]+' · '+h.strokes+' on a par '+h.par])row.append(node('td',value));
            return row;
        }));
        empty.hidden=r.highlights.length>0;scroll.hidden=r.highlights.length===0;
    }
    mode.onchange=period.onchange=render;
    render();
    return {setPeriod(value){period.value=String(value);render();}};
}
