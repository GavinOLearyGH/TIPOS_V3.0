import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dayAt,buildSheets,rehearsalSpeeds,balanceRules} from '../daily-challenge/pin-review/rotation.mjs';

const data=JSON.parse(readFileSync(new URL('../daily-challenge/pin-review/data.json',import.meta.url)));
const {holes,days,first,seed,criteria}=data;
const picks=new Map(holes.map(h=>[h.number,new Map(h.candidates.map(p=>[p.id,p]))]));
assert.deepEqual(holes.map(h=>h.number),Array.from({length:18},(_,i)=>i+1));
assert.equal(holes.reduce((n,h)=>n+h.audit.length,0),46);
assert.equal(days.length,14);
assert.equal(days[0].date,first);
assert.equal(dayAt('2026-10-31',2),'2026-11-02');
assert.throws(()=>dayAt('2026-02-30',0));
assert.deepEqual(holes.filter(h=>h.audit.length===1).map(h=>h.number),[1,2,4,5,7,8,9]);
for(const h of holes){
    assert.equal(picks.get(h.number).size,h.candidates.length);
    assert.ok(h.candidates.filter(p=>p.maxStimp===14).length>=3);
    assert.ok(h.candidates.some(p=>p.source==='Proposed'));
    for(const [i,p] of h.candidates.entries()){
        assert.ok(p.edge>=criteria.edgeFloor);
        assert.ok(p.landing>=(h.par===3?criteria.approachRoomPar3:criteria.approachRoomOther));
        assert.ok(p.hazard===null||p.hazard>5);
        assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z));
        for(const q of h.candidates.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.z-q.z)/.9144>=criteria.minSpacing);
    }
}
const old17=holes[16].audit.find(p=>p.id==='front');
assert.equal(old17.shortlisted,false);
assert.equal(old17.maxStimp,null);
assert.ok(old17.issue.includes('Cup area too steep'));
assert.ok(holes.some(h=>h.candidates.some(p=>p.maxStimp<14)));
assert.deepEqual(holes.filter(h=>h.candidates.some(p=>p.edgeReview)).map(h=>h.number),[1,3,7,10]);

function validate(list){
    const featured=new Map();
    list.forEach((d,i)=>{
        assert.equal(Object.keys(d.pins).length,18);
        assert.equal(holes[d.play1-1].par,3);
        assert.equal(d.play3.length,3);
        assert.notEqual(d.pins[d.play1],featured.get(d.play1));
        featured.set(d.play1,d.pins[d.play1]);
        if(i) assert.equal(d.date,dayAt(list[i-1].date,1));
        const tucked=[0,0];
        let tuckedThree=0;
        const balance={left:0,center:0,right:0,front:0,middle:0,back:0};
        for(const h of holes){
            const p=picks.get(h.number).get(d.pins[h.number]);
            assert.ok(p&&p.maxStimp>=d.stimp&&!p.edgeReview);
            balance[p.side]++;balance[p.depth]++;
            if(i)assert.notEqual(d.pins[h.number],list[i-1].pins[h.number]);
            if(p.style==='Tucked'){
                tucked[h.number<=9?0:1]++;
                if(d.play3.includes(h.number))tuckedThree++;
            }
        }
        assert.deepEqual(tucked,d.tucked);
        assert.ok(tucked.every(n=>n<=3));
        assert.ok(tuckedThree<=1);
        assert.deepEqual(balance,d.balance);
        for(const key of ['left','right','front','middle','back'])assert.ok(balance[key]>=balanceRules[key]);
        assert.ok(balance.center<=balanceRules.centerMaximum);
    });
}
validate(days);
const parThrees=holes.filter(h=>h.par===3).map(h=>h.number);
for(const speeds of [rehearsalSpeeds,[9],[14]]){
    const setup=(_date,i)=>({stimp:speeds[i%speeds.length],play1:parThrees[i%5],play3:[17,2,parThrees[(i+1)%5]]});
    const config={holes,start:first,length:365,setup,seed};
    const result=buildSheets(config);
    validate(result);
    assert.deepEqual(result,buildSheets(config));
}
console.log('Verified 18 green shortlists and 14 preview sheets, plus three year-long rotation checks.');
