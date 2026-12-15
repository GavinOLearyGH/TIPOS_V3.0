function cell(tag,text,scope){
    const element=document.createElement(tag);
    element.textContent=text;
    if(scope)element.scope=scope;
    return element;
}
const total=(holes,key)=>holes.reduce((sum,hole)=>sum+hole[key],0);

function nineTable(holes,label,direction){
    const wrap=document.createElement('div');
    wrap.className='tgn-scorecard-scroll';
    const table=document.createElement('table');
    const caption=table.createCaption();
    caption.textContent=label;
    const header=table.createTHead().insertRow();
    header.append(cell('th','Hole','col'),...holes.map(({hole})=>cell('th',hole,'col')),cell('th',direction,'col'));
    const body=table.createTBody();
    const par=body.insertRow();
    par.append(cell('th','Par','row'),...holes.map(hole=>cell('td',hole.par)),cell('td',total(holes,'par')));
    const score=body.insertRow();
    score.append(cell('th','Score','row'));
    for(const hole of holes){
        const entry=cell('td','');
        const value=cell('span',hole.strokes);
        const relative=hole.strokes-hole.par;
        if(relative){
            value.className=relative<0?'tgn-score-under':'tgn-score-over';
            value.append(cell('span',relative<0?' under par '+Math.abs(relative):' over par '+relative));
            value.lastElementChild.className='tipsn-sr';
        }
        entry.append(value);
        score.append(entry);
    }
    score.append(cell('td',total(holes,'strokes')));
    wrap.append(table);
    return wrap;
}

export function roundScorecard(leaders){
    const details=document.createElement('div');
    details.className='tgn-shot-details tgn-round-scorecard';
    for(const {name,scorecard:holes} of leaders){
        if(leaders.length>1)details.append(cell('p',name));
        details.append(nineTable(holes.slice(0,9),'Front nine','Out'));
        if(holes.length>9){
            details.append(nineTable(holes.slice(9),'Back nine','In'));
            const finish=cell('p','Total '+total(holes,'strokes')+' · Par '+total(holes,'par'));
            finish.className='tgn-scorecard-total';
            details.append(finish);
        }
    }
    return details;
}
