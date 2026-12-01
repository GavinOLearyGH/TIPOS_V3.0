import {clubs} from '../core/physics.mjs';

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

export function caddieMessage(course,{ball,pin,club,heading,firmness,nearGreen,lastShot,shortShot}){
    const lie=course.surface(ball.x,ball.z);
    if(club==='Putter'){
        if(lie!=='green')return '';
        const sample=.1,dx=Math.cos(heading)*sample,dz=Math.sin(heading)*sample;
        const height=course.ground(ball.x,ball.z);
        const rise=(course.ground(ball.x+dx,ball.z+dz)-height)/sample;
        const across=(course.ground(ball.x-dz,ball.z+dx)-height)/sample;
        const grade=Math.abs(rise*100).toFixed(1);
        const pace=grade==='0.0'?'Level here':grade+'% '+(rise>0?'uphill':'downhill');
        return pace+(Math.abs(across)<.002?' · Minimal break':across>0?' · Starts left':' · Starts right');
    }
    const distance=Math.hypot(pin.x-ball.x,pin.z-ball.z);
    if(nearGreen&&shortShot==='run'&&(lie==='fairway'||lie==='surround')&&clearRunUp(course,ball,pin,distance)){
        return 'Play the run-up between the bunkers.';
    }
    if(nearGreen&&lie==='rough')return 'From rough, allow for less check on landing.';
    if(firmness>0&&(lie==='fairway'||lie==='surround'||lie==='tee')&&distance<=(clubs[club]?.carry??0)*.9144+4){
        return clubs[club].roll>=.84?'Firm green. Leave room for the '+club.toLowerCase()+' to release.':
            'Firm green. Allow for a livelier first bounce.';
    }
    const first=lastShot?.firstContact;
    if(nearGreen&&first&&course.surface(first.x,first.z)==='surround'){
        return 'Last shot landed on the fringe and released '+(lastShot.bounceRoll/.9144).toFixed(1)+' yd.';
    }
    return '';
}
