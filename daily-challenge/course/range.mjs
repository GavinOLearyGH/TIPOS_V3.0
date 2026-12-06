import {attachGameFullscreen,fitExpandedPull} from './game-fullscreen.mjs';
import {attachShotHUD,patchmanDistances,patchmanShotDetail} from './patchman-hud.mjs';
import {applyClubTheme,themedURL} from '../core/club-theme.mjs';
import {gameRoot} from '../core/navigation.mjs';
import {challengeKey,challengeWeather,dayKey,practiceConditions,read} from '../core/daily-client.mjs';
import {dailyAceSetup,dailySetup,dailyConditions,sharedConditionsStart} from '../core/competition.mjs';
import {greenFirmness,turfWetness,weatherSummary} from '../core/daily-weather.mjs';
import {precipitationOverlay} from './precipitation.mjs';
import {drawWindIndicator,drawStrikeMeter,drawShotMap,updatePowerRail} from '../core/shot-hud.mjs';
import {advance,clubs,newBall,stepTime,clamp,mix} from '../core/physics.mjs';
import {createWind} from '../core/wind.mjs';
import {fullBag} from '../core/round.mjs';
import {clubLie} from '../core/club-lie.mjs';
import {launchContact,resolveExecution,strikePosition,strikeRate,canDriverOverdrive,isPerfectOverdrive} from '../core/execution.mjs';
import {ballPullPower,dragHeading,shotCamera,startBallPull,pullDepth,shotPower,reserveOverdrivePull,keyboardPower,drawShotPullGuide} from '../core/controls.mjs';
import {turnHeading} from '../core/view-controls.mjs';
import {createRenderer,makeAtlas} from '../core/renderer.mjs';
import {rangeCourse,rangeLength,rangeStart,rangeLies,rangeTargets,netContact,basketContact,bounceOffBasket} from './range-layout.mjs';

applyClubTheme();

const get=id=>document.getElementById(id),$=id=>get('range-'+id);
const warmupCards=new Map([['ace','hole-in-one'],['three','three-holes'],['nine','play-nine-card'],['eighteen','play-eighteen-card']]);
const warmupKind=new URLSearchParams(location.search).get('warmup');
const warmupCard=warmupCards.get(warmupKind);
if(warmupCard){
    const home=gameRoot(location.href);
    home.hash=warmupCard;
    $('home').href=themedURL(home).href;
    $('home').textContent='Back to today’s challenge';
}
const canvas=get('scene'),club=$('club'),lie=$('lie'),result=$('result'),overview=get('flyover');
const stage=$('stage'),faceTarget=$('face-target'),clubRisk=get('club-risk');
const shotHUD=attachShotHUD(get('last-shot-toggle'),get('shot-summary'));
const minimap=get('map'),targetSelect=$('target'),targetMarker=$('target-marker');
for(const {yards} of rangeTargets)targetSelect.add(new Option(yards+' yd',yards));
const weatherControls=$('weather-controls');
const conditionsDialog=$('settings'),changeConditions=$('change-conditions'),restoreConditions=$('restore-conditions');
const windSpeed=$('wind-speed'),windDirection=$('wind-direction'),sky=$('sky'),weatherCanvas=get('weather-effects');
const cardinalDirections={0:'downrange',3:'left to right',6:'toward the mats',9:'right to left'};
for(let hour=0;hour<12;hour++){
    const direction=cardinalDirections[hour];
    windDirection.add(new Option((hour||12)+' o’clock'+(direction?' · '+direction:''),hour*30));
}
for(const name of fullBag.filter(name=>name!=='Putter'))club.add(new Option(name+' · '+clubs[name].carry+' yd',name));
for(const name of Object.keys(rangeLies))lie.add(new Option(name,name));
club.value='7 Iron';lie.value='Mat';
let renderer,atlas;
try{atlas=makeAtlas(rangeCourse);renderer=createRenderer(canvas,rangeCourse,atlas);}
catch(error){$('render-error').textContent=error.message;$('render-error').hidden=false;club.disabled=lie.disabled=overview.disabled=true;}
const ground=rangeCourse.ground,settings={greenSpeed:1,wind:{x:0,z:0}};
let selectedTarget=null,shotCount=0,ball,trail=[],orangeTrail=false,lastMap=-Infinity,gesture=null,turnDrag=null,shot=null,power=0,heading=0,view=false,lastTime=0,accumulator=0;
const active=()=>shot&&!shot.done;
const overdriveReady=()=>canDriverOverdrive(club.value,rangeLies[lie.value].id);
const {exitFallback}=attachGameFullscreen(stage,canvas,get('expand-course'),()=>{
    if(gesture||turnDrag)cancelAim();
});
let todaySetup,officialSetupUnavailable=false,isCustom=false,wind,drawPrecipitation,windTime=0;
function updateWindReading(){
    drawWindIndicator($('wind-arrow'),$('wind-reading'),settings.wind,heading);
}
function applyWeather(){
    const setup=isCustom?{mph:windSpeed.value,windAngle:windDirection.value,windSeed:'range-custom',weather:{sky:sky.value}}:todaySetup;
    const weather=setup.weather;
    wind=isCustom?null:createWind(setup);
    const angle=Number(setup.windAngle)*Math.PI/180,mph=clamp(Number(setup.mph)||0,0,25);
    settings.wind=wind?.sample(windTime)??{x:Math.cos(angle)*mph*.44704,z:Math.sin(angle)*mph*.44704};
    settings.wetness=turfWetness(weather);
    settings.firmness=greenFirmness(weather);
    renderer?.setWeather(weather);
    weatherCanvas.hidden=true;
    drawPrecipitation=precipitationOverlay(weatherCanvas,weather?.sky);
    $('conditions-title').textContent=isCustom?'Custom practice conditions':
        officialSetupUnavailable?'Practice fallback':'Today’s Conditions';
    $('conditions').textContent=isCustom?sky.selectedOptions[0].textContent+
        (mph?' · '+mph+' mph · '+windDirection.selectedOptions[0].textContent:' · Calm'):
        weather?weatherSummary(weather):(officialSetupUnavailable?'Official setup unavailable · ':'')+'Generated wind · '+setup.mph+' mph';
    restoreConditions.hidden=!isCustom;
    updateWindReading();
}
async function loadToday(){
    const day=dayKey();
    const saved=warmupCard?read(challengeKey(warmupKind,day))?.setup:null;
    if(saved)todaySetup=saved;
    else if(day<sharedConditionsStart&&warmupCard){
        const weather=await challengeWeather(day).catch(()=>null);
        todaySetup=warmupKind==='ace'?dailyAceSetup(day,weather):dailySetup(day,warmupKind,weather);
    }else todaySetup=await practiceConditions(day).catch(()=>{
        officialSetupUnavailable=true;
        return dailyConditions(day);
    });
    restoreToday();
    setWeatherControlsDisabled(false);
}
function restoreToday(){
    isCustom=false;
    windSpeed.value=todaySetup.mph;
    windDirection.value=String((Math.round(Number(todaySetup.windAngle)/30)%12)*30);
    sky.value=todaySetup.weather?.sky??'clear';
    applyWeather();
}
function updateRangeTip(message=''){
    $('target-distance').textContent=selectedTarget?'Target '+selectedTarget.yards+' yd':'No target selected';
    $('tip').textContent=message||(selectedTarget?'Stock carry '+clubs[club.value].carry+' yd':'Choose a basket to aim at');
}
function updateClubRisk(){
    const note=clubLie(club.value,rangeLies[lie.value]).note;
    clubRisk.textContent=note;
    clubRisk.hidden=!note;
}
function showShotData(outcome){
    const distances=patchmanDistances({club:shot.club,carry:shot.carry,bounceRoll:shot.roll,total:shot.carry+shot.roll});
    result.textContent='Finish: '+outcome;
    updateRangeTip(outcome);
    $('carry').textContent=distances.carry;
    $('roll').textContent=distances.bounceRoll;
    $('total').textContent=distances.total;
    shotHUD.setLastShot(distances.total);
}
function setWeatherControlsDisabled(disabled){
    weatherControls.disabled=changeConditions.disabled=restoreConditions.disabled=disabled;
}
function cancelAim(){
    if(turnDrag)heading=turnDrag.heading;
    turnDrag=gesture=null;
    power=0;
    get('ball-ring').classList.toggle('grabbed',false);
    updateWindReading();
}
function placeBall(){
    $('lie-label').textContent=lie.value;
    updateClubRisk();
    ball=newBall(rangeStart,ground);
    cancelAim();shot=null;accumulator=0;
    club.disabled=lie.disabled=targetSelect.disabled=false;
    setWeatherControlsDisabled(!todaySetup);
    lastMap=-Infinity;
}
function strikeClock(now){
    return (gesture.elapsed??0)+Math.max(0,now-(gesture.powerAt??gesture.start))*strikeRate(power);
}
function setPower(value,now=performance.now()){
    gesture.elapsed=strikeClock(now);
    gesture.powerAt=now;
    power=shotPower(value,value>1&&overdriveReady());
}
function fire(now){
    if(!gesture)return;
    const timing=strikePosition(strikeClock(now));
    gesture=null;
    get('ball-ring').classList.toggle('grabbed',false);
    if(power<.025){power=0;return;}
    const start={...rangeStart,...rangeLies[lie.value]},name=club.value;
    orangeTrail=isPerfectOverdrive(name,power,start.id,timing);
    trail=orangeTrail?[{x:ball.x,y:ball.y,z:ball.z}]:[];lastMap=-Infinity;
    const contact=resolveExecution(name,power,timing,start.id);
    const feedback=orangeTrail?'Overdrive · Perfect timing':contact.label;
    shot={start,heading,club:name,firstContact:null,carry:0,roll:0,done:false};
    shotHUD.setBlocked(true);
    setWeatherControlsDisabled(true);
    ball=launchContact(rangeStart,ground,name,heading,start,contact);
    $('data-detail').textContent=patchmanShotDetail({count:++shotCount,club:name,power,contact:feedback,startingLie:lie.value});
    power=0;club.disabled=lie.disabled=targetSelect.disabled=true;
    updateRangeTip('Ball in flight');
    $('data-detail').hidden=false;
    for(const field of ['carry','roll','total'])$(field).textContent='—';
    result.textContent='Ball in flight…';
}
function step(now){
    const before={x:ball.x,y:ball.y,z:ball.z},wasAirborne=ball.mode==='air';
    advance(ball,rangeCourse,settings);
    const net=netContact(before,ball),basket=wasAirborne?basketContact(before,ball):null;
    const hitsBasket=basket&&(!net||basket.t<net.t),end=hitsBasket?basket:net??ball;
    shot[shot.firstContact?'roll':'carry']+=Math.hypot(end.x-before.x,end.z-before.z);
    if(hitsBasket){
        if(basket.kind==='rim'){
            bounceOffBasket(ball,basket);
            return;
        }
        shot.done=true;
        shot.catch=basket;
        shot.caughtAt=now;
        shot.returnAt=now+1450;
        Object.assign(ball,{x:basket.x,y:basket.y,z:basket.z,mode:'basket'});
        trail.push({x:ball.x,y:ball.y,z:ball.z});
        lastMap=-Infinity;
        showShotData('In the basket · '+basket.target.yards+' yd');
        return;
    }
    if(net)Object.assign(ball,net,{mode:'rest'});
    if(!net&&ball.firstContact&&!shot.firstContact)shot.firstContact={...ball.firstContact};
    if(ball.mode==='air'||ball.mode==='roll')return;
    shot.done=true;
    shot.returnAt=now+1100;
    const offline=((ball.z-shot.start.z)*Math.cos(shot.heading)-(ball.x-shot.start.x)*Math.sin(shot.heading))/.9144;
    const finish=Math.abs(offline)<.5?'On your aim line':
        Math.abs(offline).toFixed(0)+' yd '+(offline>0?'right':'left')+' of your aim line';
    const netDistance=net?Math.round(Math.hypot(ball.x-shot.start.x,ball.z-shot.start.z)/.9144):null;
    showShotData(net?'Hit net at '+netDistance+' yd':ball.mode==='out'?'Out of range':finish);
}
function frame(now){
    const elapsed=Math.min(.05,Math.max(0,(now-(lastTime||now))/1000));
    accumulator+=elapsed;lastTime=now;
    if(wind){
        windTime+=elapsed;
        settings.wind=wind.sample(windTime);
        updateWindReading();
    }
    while(accumulator>=stepTime&&active()){step(now);accumulator-=stepTime;}
    if(!active())accumulator=0;
    shotHUD.setBlocked(Boolean(active()||view||conditionsDialog.open));
    if(shot?.done&&now>=shot.returnAt)placeBall();
    const disableFaceTarget=!ready()||!selectedTarget||Boolean(gesture||turnDrag);
    if(faceTarget.disabled!==disableFaceTarget)faceTarget.disabled=disableFaceTarget;
    if(gesture?.keyboard)setPower(keyboardPower(now-gesture.start,gesture.overdriveKey&&overdriveReady()),now);
    updatePowerRail(get,power);
    drawStrikeMeter(get,Boolean(gesture),club.value,power,rangeLies[lie.value].id,gesture?strikeClock(now):0);
    const caught=shot?.catch;
    const highlighted=caught?.target??selectedTarget;
    const pull=gesture?.keyboard?null:gesture;
    const cameraHeading=pull?.heading??heading;
    const camera=shotCamera(ball,ground,cameraHeading,false,active()&&ball.time>.3);
    if(caught){
        const {x,z}=caught.target,y=ground(x,z),drop=clamp((now-shot.caughtAt)/220,0,1);
        ball.x=mix(caught.x,x,drop);
        ball.y=mix(caught.y,y+.12,drop**2);
        ball.z=mix(caught.z,z,drop);
        camera.eye=[x-6.4*Math.cos(shot.heading),y+2.9,z-6.4*Math.sin(shot.heading)];
        camera.target=[x,y+.38,z];
    }else if(view){
        const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
        camera.eye=[-Math.max(40,29/Math.max(.35,aspect)),26,0];
        camera.target=[rangeLength*.42,0,0];
    }else if(!shot){
        camera.eye[0]-=1.12*Math.cos(cameraHeading);
        camera.eye[1]+=.56;
        camera.eye[2]-=1.12*Math.sin(cameraHeading);
        camera.target[1]+=.20;
    }
    const aim=!view&&!shot?{x:ball.x+28*Math.cos(heading),z:ball.z+28*Math.sin(heading),y:.15,near:false}:null;
    renderer.frame({...camera,ball,pin:null,aim:pull?null:aim,trail:orangeTrail&&active()?trail.slice(-34):undefined,
        orangeTrail,flying:active(),selectedTarget:highlighted});
    drawPrecipitation?.(now,view);
    const targetPoint=highlighted&&(!shot||caught)
        ?renderer.project({x:highlighted.x,y:ground(highlighted.x,highlighted.z)+.6,z:highlighted.z}):null;
    targetMarker.hidden=!targetPoint||targetPoint.x<35||targetPoint.x>canvas.clientWidth-35||
        targetPoint.y<38||targetPoint.y>canvas.clientHeight;
    targetMarker.classList.toggle('caught',Boolean(caught));
    if(!targetMarker.hidden){
        targetMarker.style.left=targetPoint.x+'px';
        targetMarker.style.top=targetPoint.y+'px';
        const text=$('target-marker-text'),label=caught?'In the basket · '+highlighted.yards+' yd':highlighted.yards+' yd';
        if(text.textContent!==label)text.textContent=label;
    }
    const anchor=!view&&!shot?projectBall():null;
    placeMarker('ball-ring',anchor);
    placeMarker('aim-ring',aim&&!pull?renderer.project({...aim,y:ground(aim.x,aim.z)+.06}):null);
    drawShotPullGuide(get,anchor,pull,renderer,ball,heading,Math.min(power,1),false,canvas);
    if(now-lastMap>=50){
        lastMap=now;
        if(shot&&(active()||!trail.length||trail.at(-1).x!==ball.x||trail.at(-1).z!==ball.z))trail.push({x:ball.x,y:ball.y,z:ball.z});
        drawShotMap(minimap,atlas,rangeCourse,{ball,trail,orangeTrail,aim,targets:rangeTargets,selectedTarget:highlighted});
    }
    requestAnimationFrame(frame);
}
function placeMarker(id,point){
    const marker=get(id);
    marker.hidden=!point||point.x<4||point.x>canvas.clientWidth-4||point.y<4||point.y>canvas.clientHeight-4;
    if(!marker.hidden){marker.style.left=point.x+'px';marker.style.top=point.y+'px';}
}
function projectBall(){
    return renderer.project({...ball,y:ball.y+.022});
}
const ready=()=>renderer&&todaySetup&&!shot&&!view&&!conditionsDialog.open;
function previewPull(event){
    heading=dragHeading(gesture.heading,targetHeading(),event.clientX-gesture.x);
    gesture.depth=pullDepth(gesture,event.clientY);
    setPower(ballPullPower(gesture,event.clientY,false,gesture.overdrive&&overdriveReady()));
    updateWindReading();
}
canvas.addEventListener('pointerdown',event=>{
    shotHUD.close();
    if(!ready()||gesture||turnDrag||event.button>0||event.isPrimary===false)return;
    const rect=canvas.getBoundingClientRect();
    const pull=startBallPull(event,rect,projectBall(),window.visualViewport?.height||innerHeight,heading);
    fitExpandedPull(stage,pull,rect,event.clientY);
    event.preventDefault();canvas.setPointerCapture(event.pointerId);
    if(!pull){turnDrag={id:event.pointerId,x:event.clientX,heading};return;}
    if(overdriveReady()){
        const viewport=window.visualViewport;
        reserveOverdrivePull(pull,Math.min(rect.bottom,viewport?viewport.offsetTop+viewport.height:innerHeight));
    }
    canvas.focus({preventScroll:true});
    gesture={...pull,start:performance.now()};
    get('ball-ring').classList.toggle('grabbed',true);
    power=0;
});
canvas.addEventListener('pointermove',event=>{
    if(turnDrag?.id===event.pointerId){
        event.preventDefault();
        heading=turnHeading(turnDrag.heading,event.clientX-turnDrag.x);
        updateWindReading();
    }else if(gesture?.id===event.pointerId){
        event.preventDefault();
        previewPull(event);
    }
});
canvas.addEventListener('pointerup',event=>{
    if(turnDrag?.id===event.pointerId){
        heading=turnHeading(turnDrag.heading,event.clientX-turnDrag.x);
        turnDrag=null;
        updateWindReading();
        return;
    }
    if(gesture?.id!==event.pointerId)return;
    previewPull(event);
    if(event.clientY-gesture.y<8){cancelAim();return;}
    fire(performance.now());
});
for(const eventName of ['pointercancel','lostpointercapture'])canvas.addEventListener(eventName,event=>{
    if(turnDrag?.id===event.pointerId||gesture?.id===event.pointerId)cancelAim();
});
window.addEventListener('keydown',event=>{
    if(conditionsDialog.open)return;
    if(event.code==='Escape'){
        if(shotHUD.close(true))return;
        if(view)overview.click();
        else if(gesture||turnDrag||!exitFallback())cancelAim();
        return;
    }
    if(event.target.matches('input,select,button,a,textarea')||!ready())return;
    if(event.code==='Space'){
        event.preventDefault();
        if(!gesture&&!turnDrag){shotHUD.close();gesture={keyboard:true,overdriveKey:event.shiftKey,start:performance.now()};}
    }
    if(event.key==='Shift'&&gesture?.keyboard)gesture.overdriveKey=true;
    if(['ArrowLeft','ArrowRight'].includes(event.code)&&(!gesture||gesture.keyboard)){
        event.preventDefault();
        heading+=(event.code==='ArrowLeft'?-1:1)*.005;
        updateWindReading();
    }
});
window.addEventListener('keyup',event=>{
    if(event.key==='Shift'&&gesture?.keyboard){
        gesture.overdriveKey=event.shiftKey;
        if(!gesture.overdriveKey&&power>1)setPower(1);
    }
    if(event.code==='Space'&&gesture?.keyboard){
        event.preventDefault();
        if(power>1&&!event.shiftKey)setPower(1);
        fire(performance.now());
    }
});
window.addEventListener('blur',()=>{cancelAim();lastTime=0;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAim();lastTime=0;accumulator=0;});
const targetHeading=()=>selectedTarget?Math.atan2(selectedTarget.z-rangeStart.z,selectedTarget.x-rangeStart.x):0;
function faceSelectedTarget(){
    heading=targetHeading();
    lastMap=-Infinity;
    updateWindReading();
}
targetSelect.onchange=()=>{
    cancelAim();
    selectedTarget=rangeTargets.find(target=>target.yards===Number(targetSelect.value))??null;
    faceSelectedTarget();
    updateRangeTip();
};
faceTarget.onclick=()=>{
    if(ready()&&selectedTarget&&!gesture&&!turnDrag)faceSelectedTarget();
};
windSpeed.onchange=windDirection.onchange=sky.onchange=()=>{
    isCustom=true;
    windSpeed.value=clamp(Math.round(Number(windSpeed.value)||0),0,25);
    applyWeather();
};
changeConditions.onclick=()=>{cancelAim();conditionsDialog.showModal();};
restoreConditions.onclick=()=>{cancelAim();restoreToday();changeConditions.focus();};
lie.onchange=()=>{placeBall();updateRangeTip();};
club.onchange=()=>{
    if(gesture||turnDrag)cancelAim();
    if(club.value==='Driver'&&lie.value==='Mat'){
        lie.value='Tee';
        placeBall();
    }
    updateClubRisk();
    updateRangeTip();
};
overview.onclick=()=>{
    view=!view;cancelAim();
    stage.classList.toggle('range-overview',view);
    overview.textContent=view?'Back to shot':'Overview';
    overview.setAttribute('aria-label',view?'Back to shot':'Range overview');
};
if(renderer){placeBall();targetSelect.onchange();requestAnimationFrame(frame);}
loadToday();
