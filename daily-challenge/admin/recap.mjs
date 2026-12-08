import {MODES,presentEntry,shiftDay} from './model.mjs';

const roundModes=['three','nine','eighteen'];
const number=new Intl.NumberFormat('en-US');
const date=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const fmtDate=day=>date.format(new Date(day+'T12:00:00Z'));
const within=(day,from,through)=>typeof day==='string'&&day>=from&&day<=through;
const measured=row=>row.outcome==='in-play'&&(row.ace===true||(Number.isFinite(row.distanceMm)&&row.distanceMm>=0));
export const feet=mm=>mm==null?'—':mm>0&&mm<15.24?'<0.1 ft':(mm/304.8).toFixed(1)+' ft';
const relative=value=>value===0?'E':value>0?'+'+value:String(value);
const parDifference=value=>value===0?'even par':Math.abs(value).toFixed(2)+(value>0?' over par':' under par');

export function summarizeRecap(data,state,scope,period=7){
    const event=data.events?.find(event=>event.id===scope);
    if(scope!=='daily'&&!event)throw new Error('Unknown recap scope.');
    const through=event?.endsOn??data.today;
    const from=event?.startsOn??shiftDay(through,1-period);
    const dateLabel=from===through?fmtDate(through):fmtDate(from)+' – '+fmtDate(through);
    if(event){
        // Match the configured event, not just the same course hole or calendar day.
        const eligible=(data.eventAttempts??[]).filter(row=>row.eventId===event.id&&row.mode===event.mode&&
            row.hole===event.hole&&within(row.date,from,through)&&row.eligible===true);
        const official=eligible.filter(row=>row.status==='confirmed');
        const publicResults=official.map(row=>presentEntry(state,row)).filter(row=>!row.hidden&&measured(row));
        const aces=publicResults.filter(row=>row.ace);
        const misses=publicResults.filter(row=>!row.ace).sort((a,b)=>a.distanceMm-b.distanceMm);
        const closest=misses.filter(row=>row.distanceMm===misses[0]?.distanceMm);
        const first=new Map();
        for(const row of [...official].sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id))){
            if(row.participantId&&!first.has(row.participantId))first.set(row.participantId,row);
        }
        const distances=[...first.values()].filter(measured).map(row=>row.ace?0:row.distanceMm).sort((a,b)=>a-b);
        const n=distances.length;
        return {event,from,through,dateLabel,attempts:official.length,pending:eligible.filter(row=>row.status==='pending').length,
            participants:official.length&&official.every(row=>row.participantId)?first.size:null,
            firstMeasured:n,firstCount:first.size,medianFirst:n?(distances[n>>1]+distances[(n-1)>>1])/2:null,
            aces,closest};
    }
    const days=data.activity.filter(day=>!day.eventId&&within(day.date,from,through));
    const modes=Object.entries(MODES).map(([mode,{label}])=>{
        const total=key=>days.reduce((sum,day)=>sum+(day.byMode[mode]?.[key]??0),0);
        return {mode,label,starts:total('starts'),finished:total('finished')};
    });
    const pars=new Map(data.course.map(({hole,par})=>[hole,par]));
    const holes=new Map();
    let birdies=0,rounds=0;
    for(const day of days)for(const round of day.rounds){
        if(!roundModes.includes(round.mode)||round.eventId)continue;
        rounds+=Number(round.complete);
        for(const row of round.card){
            if(!pars.has(row.hole))continue;
            const diff=row.strokes-pars.get(row.hole);
            const total=holes.get(row.hole)??{hole:row.hole,plays:0,toPar:0};
            total.plays++;
            total.toPar+=diff;
            birdies+=Number(diff===-1);
            holes.set(row.hole,total);
        }
    }
    const toughest=[...holes.values()].filter(row=>row.plays>=5).map(row=>({...row,average:row.toPar/row.plays}))
        .sort((a,b)=>b.average-a.average||b.plays-a.plays||a.hole-b.hole)[0];
    const visible=data.results.filter(row=>!row.eventId&&within(row.date,from,through))
        .map(row=>presentEntry(state,row)).filter(row=>!row.hidden);
    const aces=visible.filter(row=>row.mode==='ace'&&(row.ace??row.distanceMm===0));
    const lowRounds=roundModes.flatMap(mode=>{
        // Play 3 lineups can have different pars. Compare to the actual card's par.
        const entries=visible.filter(row=>row.mode===mode&&row.holes?.length==={three:3,nine:9,eighteen:18}[mode]&&
            row.holes.every(hole=>pars.has(hole))).map(row=>({...row,toPar:row.strokes-row.holes.reduce((sum,hole)=>sum+pars.get(hole),0)}))
            .sort((a,b)=>a.toPar-b.toPar);
        return entries.length?[{label:MODES[mode].label,toPar:entries[0].toPar,
            entries:entries.filter(row=>row.toPar===entries[0].toPar)}]:[];
    });
    return {event:null,from,through,dateLabel,modes,birdies,rounds,toughest,aces,lowRounds};
}

export function buildRecap(report){
    const {event,dateLabel,aces}=report;
    const players=rows=>[...new Set(rows.map(row=>row.displayName).filter(Boolean))].join(', ');
    const n=value=>number.format(value);
    const noun=(value,singular,plural)=>value===1?singular:plural;
    const lines=[event?event.title:'Springhaven Daily Challenge Recap',dateLabel,''];
    if(event){
        if(!report.attempts)return null;
        lines.push('Thanks for taking on Springhaven No. '+event.hole+'!');
        const count=report.participants;
        lines.push(n(report.attempts)+' official '+noun(report.attempts,'tee shot','tee shots')+
            (count===null?'':(' from '+n(count)+' '+noun(count,'participant','participants')))+'.');
        lines.push(aces.length?n(aces.length)+' '+noun(aces.length,'ace','aces')+(players(aces)?' — congratulations to '+players(aces):'')+'.':'No aces this time.');
        if(report.closest.length){
            const tied=report.closest.length>1;
            lines.push('Closest to the pin'+(tied?' (tie)':'')+' — '+[players(report.closest),feet(report.closest[0].distanceMm)].filter(Boolean).join(' · ')+'.');
        }
    }else{
        if(!report.rounds&&!report.birdies&&!aces.length&&!report.lowRounds.length&&!report.modes.some(mode=>mode.finished))return null;
        lines.push('Springhaven players finished '+n(report.rounds)+' multi-hole '+noun(report.rounds,'round','rounds')+
            ' and made '+n(report.birdies)+' '+noun(report.birdies,'birdie','birdies')+' across saved holes.');
        const playOne=report.modes.find(mode=>mode.mode==='ace').finished;
        if(playOne)lines.push('Play 1 saw '+n(playOne)+' completed '+noun(playOne,'attempt','attempts')+
            (aces.length?', with '+n(aces.length)+' posted '+noun(aces.length,'ace','aces')+
                (players(aces)?' from '+players(aces):''):'')+'.');
        if(report.toughest?.average>0)lines.push('Toughest test — No. '+report.toughest.hole+' averaged '+
            parDifference(report.toughest.average)+' across '+n(report.toughest.plays)+' hole scores.');
        for(const low of report.lowRounds)lines.push(low.label+' low score — '+relative(low.toPar)+
            (players(low.entries)?' · '+players(low.entries):'')+'.');
    }
    return lines.join('\n');
}
