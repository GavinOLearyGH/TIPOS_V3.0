import {clubs,groundGradient} from '../core/physics.mjs';

function clearRunUp(course,ball,pin,distance){
    if(course.number!==9||ball.x>=course.greenBounds.minX)return false;
    const steps=Math.ceil(distance);
    for(let i=1;i<=steps;i++){
        const x=ball.x+(pin.x-ball.x)*i/steps;
        const z=ball.z+(pin.z-ball.z)*i/steps;
        const surface=course.surface(x,z);
        if(surface==='green')return true;
        if(surface!=='fairway'&&surface!=='surround')return false;
    }
    return false;
}

const readableGrade=.002;
function readPutt(course,ball,pin){
    const dx=pin.x-ball.x,dz=pin.z-ball.z,length=Math.hypot(dx,dz);
    if(length<.07)return 'Mostly level';
    const grade=(course.ground(pin.x,pin.z)-course.ground(ball.x,ball.z))/length;
    const pace=Math.abs(grade)<readableGrade?'Mostly level':grade>0?'Uphill':'Downhill';
    if(length<.61)return pace;

    const alongX=dx/length,alongZ=dz/length;
    const crossGrades=[];
    for(const progress of [.1,.25,.4,.55,.7,.85,.95]){
        const x=ball.x+dx*progress,z=ball.z+dz*progress;
        if(course.surface(x,z)!=='green')return pace;
        const slope=groundGradient(course.ground,x,z);
        crossGrades.push(-slope.x*alongZ+slope.z*alongX);
    }
    const average=grades=>grades.reduce((sum,value)=>sum+value,0)/grades.length;
    const clearDirection=(grades,minimum)=>{
        const mean=average(grades);
        if(Math.abs(mean)<.004)return 0;
        const direction=Math.sign(mean);
        return grades.filter(grade=>grade*direction>=readableGrade).length>=minimum?direction:0;
    };
    const first=clearDirection(crossGrades.slice(0,3),3);
    const last=clearDirection(crossGrades.slice(-3),3);
    if(first&&last===-first)return pace+' · Double breaker';

    const overall=clearDirection(crossGrades,5);
    return overall?pace+(overall>0?' · Right to left':' · Left to right'):pace;
}

function readTexasWedge(course,ball,pin,startingLie){
    if(startingLie==='rough')return 'Rough slows the roll';
    if(startingLie==='sand')return 'Sand slows the roll sharply';
    const dx=pin.x-ball.x,dz=pin.z-ball.z,length=Math.hypot(dx,dz);
    const steps=Math.max(1,Math.ceil(length/.3));
    for(let i=1;i<=steps;i++){
        const point={x:ball.x+dx*i/steps,z:ball.z+dz*i/steps};
        const lie=course.surface(point.x,point.z);
        if(lie==='green'){
            const grade=(course.ground(point.x,point.z)-course.ground(ball.x,ball.z))/(length*i/steps||1);
            const approach=grade>.01?'Uphill to the green':grade<-.01?'Downhill to the green':'Allow for slower grass';
            const [,greenBreak]=readPutt(course,point,pin).split(' · ');
            return greenBreak?approach+' · '+greenBreak:approach;
        }
        if(lie==='sand')return 'Bunker in the direct line';
        if(lie==='water')return 'Water in the direct line';
        if(lie==='rough')return 'Rough in the direct line';
        if(lie!=='fairway'&&lie!=='surround')return 'Check the route to the green';
    }
    return 'Allow for slower grass';
}

export function caddieMessage(course,{ball,pin,club,firmness,nearGreen,lastShot,shortShot,texasWedge}){
    const lie=course.surface(ball.x,ball.z);
    if(club==='Putter')return texasWedge?readTexasWedge(course,ball,pin,lie):lie==='green'?readPutt(course,ball,pin):'';
    const distance=Math.hypot(pin.x-ball.x,pin.z-ball.z);
    if(nearGreen&&['run','chip-roll'].includes(shortShot)&&(lie==='fairway'||lie==='surround')&&clearRunUp(course,ball,pin,distance)){
        return 'Play the run-up between the bunkers.';
    }
    if(nearGreen&&lie==='rough')return 'From rough, allow for less check on landing.';
    if(firmness>0&&(lie==='fairway'||lie==='surround'||lie==='tee')&&distance<=(clubs[club]?.carry??0)*.9144+4){
        return clubs[club].roll>=.84?'Firm green · Leave room for roll':
            'Firm green · Expect more bounce';
    }
    const first=lastShot?.firstContact;
    if(nearGreen&&first&&course.surface(first.x,first.z)==='surround'){
        return 'Last shot landed on the fringe and released '+(lastShot.bounceRoll/.9144).toFixed(1)+' yd.';
    }
    return '';
}
