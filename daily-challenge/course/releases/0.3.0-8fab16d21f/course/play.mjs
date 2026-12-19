import {achievementCardData,setupAceCard} from './ace-card.mjs?v=4-highlights';
import {classifyScore} from '../core/scoring-highlights.mjs';
import {attachGameFullscreen,fitExpandedPull} from './game-fullscreen.mjs';
import {attachShotHUD,patchmanDistances,patchmanShotDetail} from './patchman-hud.mjs';
import {caddieMessage} from './caddie.mjs';
import {applyClubTheme} from '../core/club-theme.mjs';
import {drawWindIndicator,drawStrikeMeter,drawShotMap,updatePowerRail} from '../core/shot-hud.mjs';
import {recommendClub,clubLie} from '../core/club-lie.mjs';
import {gameLinks} from '../core/navigation.mjs';
import {dailyPracticeCup} from '../core/practice-pin.mjs';
import {displayNameLimit,singleLineName} from '../core/display-name.mjs';
import {dayKey,read,write,startOfficial,submitOfficialShot,publishThree,officialURL,appRoot,totalScore,practiceConditions,challengeWeather,localOnly,fetchDailyBoard} from '../core/daily-client.mjs';
import {playDevice} from '../core/play-device.mjs';
import {challengeShare} from '../core/challenge-share.mjs';
import {restoreCompetitionRound,dailyAceHole,dailyAceSetup,dailyConditions,competitionAllowsOverdrive,competitionAllowsChipShots} from '../core/competition.mjs?v=12-tipmas';
import {turnHeading} from '../core/view-controls.mjs';
import {randomWindSetup,windSetup} from '../core/wind.mjs';
import {strikePosition,strikeRate,perfectTimingWindow,canDriverOverdrive,isPerfectOverdrive} from '../core/execution.mjs';
import {newSeries,recordHole,seriesScore,setupKey,roundHoles,roundPar,roundTee,roundModes,roundTieHole,scorecardPart} from '../core/series.mjs';
import {refreshParentWorker} from '../core/updates.mjs';
import {buildId} from '../core/build-info.mjs';
import {ballPullPower,dragHeading,shotCamera,startBallPull,pullDepth,shotPower,reserveOverdrivePull,keyboardPower,drawShotPullGuide} from '../core/controls.mjs';
import {holeByNumber,playableHoles} from './catalog.mjs';
import {createConnectedCourse,makeConnectedView} from './connected-view.mjs';
import {flyoverPath,flyoverCamera,puttingGreenCamera} from './flyover.mjs';
import {courseOverviewCamera,overviewDuration} from './course-overview.mjs';
import {puttingRead,landingRead} from './putting-read.mjs?v=46';
import {crossCountrySelection,createCrossCountryGame,openPlayTarget,droneCamera} from './cross-country.mjs';
import {createRound,fullBag,canPlayShortShot,estimateShortCarry,texasWedgeLabel,texasWedgeRange} from '../core/round.mjs';
import {chipProfile,chipTiming,chipTypes,chipUnavailable,isPerfectChip} from '../core/short-game.mjs';
import {precipitationOverlay} from './precipitation.mjs';
import {turfLabel,greenSurfaceLabel} from '../core/daily-weather.mjs';
import {createRenderer,makeAtlas} from '../core/renderer.mjs?v=49-tipmas-hat';
import {clubs,ballRadius,stepTime,clamp,mix,ease,newBall,estimatePutt,estimateTexasWedge,greenSpeedLabel} from '../core/physics.mjs';

const requested=new URLSearchParams(location.search);
const eventMode=requested.has('event')&&/\/events\/play\.html$/.test(location.pathname);
const eventPlay=eventMode?(await import('../events/play-adapter.mjs?v=53-tipmas-navigation')).eventGame(requested):null;
let eventData=null,playingOut=false,playOutFinished=false;
const previewSite=location.hostname.endsWith('.github.io')||['localhost','127.0.0.1'].includes(location.hostname);
const flagPuttPreview=previewSite&&!eventMode&&requested.get('flagPreview')==='putt';
const theme=eventPlay?.tipmas?'tipmas':applyClubTheme(requested.get('overview')==='1'?'springhaven':undefined);
if(eventMode){
    delete document.documentElement.dataset.eventTheme;
    if(eventPlay.tipmas){
        document.documentElement.dataset.eventTheme='tipmas';
        delete document.documentElement.dataset.clubTheme;
    }
    const eventChrome=theme==='tipmas'&&getComputedStyle(document.documentElement).getPropertyValue('--event-evergreen').trim();
    document.querySelector('meta[name="theme-color"]').content=eventChrome||(theme==='springhaven'?'#f6f6f3':'#111d17');
}

const $=id=>document.getElementById(id);
const links=gameLinks(location.href);links.home+='?build='+buildId;links.practice+='?build='+buildId;
for(const [id,href] of [['game-home',links.home],['course-home',links.practice],['complete-home',links.home],['practice-home',links.practice]])$(id).href=href;
let officialSession=null,officialBusy=false,pendingShot=null;
const isCrossCountry=!eventMode&&requested.has('cross'),openPlay=isCrossCountry&&requested.get('cross')==='open';
const officialDay=isCrossCountry||eventMode?null:requested.get('ace')??requested.get('official');
const requestedMode=requested.get('mode');
const mode=eventMode||requested.has('ace')?'ace':Object.hasOwn(roundModes,requestedMode)?requestedMode:'three';
if(eventMode){
    $('game-home').href=eventPlay.returnURL();$('game-home').textContent='Back to event';$('course-home').hidden=true;
    try{eventData=await eventPlay.open();officialSession=eventData.session;$('game-home').href=eventPlay.returnURL();}catch(error){$('render-error').hidden=false;$('render-error').textContent=error.message;$('stage').hidden=true;throw error;}
}
// Preview-only resume guard: never call the existing start path to replace a missing saved round.
const activityPreview=officialDay&&!eventMode&&location.protocol==='https:'&&location.hostname==='gavinolearygh.github.io'?await import('../../../../daily/activity-resume.mjs?v=1.1.0').catch(()=>null):null;
if(officialDay){
    try{
        if(officialDay!==dayKey())throw Error('This daily challenge has closed. Return Home to play today.');
        if(location.protocol==='https:'&&location.hostname==='gavinolearygh.github.io'&&requested.get('tipresume')==='1'){
            officialSession=activityPreview?.previewRoundResume(mode,officialDay,requested.get('source'));
            if(!officialSession){location.replace(links.home);throw Error('Saved round is no longer available. Return Home.');}
            const clean=new URL(location.href);clean.searchParams.delete('tipresume');clean.searchParams.delete('source');history.replaceState(null,'',clean);
        }else officialSession=await startOfficial(mode);
        activityPreview?.advertiseDaily(mode);
        // Completed rounds can use the current result screen; live shots stay pinned.
        if(officialSession.status!=='completed'&&officialSession.build!==buildId){location.replace(officialURL(officialSession));throw Error('Opening your saved round version…');}
    }catch(error){$('render-error').hidden=false;$('render-error').textContent=error.message;$('stage').hidden=true;throw error;}
}
const crossCountry=isCrossCountry&&!openPlay?crossCountrySelection(requested.get('from'),requested.get('tee'),requested.get('green')):null;
if(isCrossCountry&&!openPlay&&!crossCountry){
    location.replace(new URL('course/cross-country.html',appRoot()).href);
    throw Error('Choose a valid tee and green');
}
const requestedPracticeAceDay=requested.get('practiceAce');
const savedAcePractice=requestedPracticeAceDay?read('irish-par-ace:'+requestedPracticeAceDay):null;
const legacyAcePractice=requestedPracticeAceDay?read('irish-par-official:'+requestedPracticeAceDay):null;
const practiceAceDay=!officialSession&&!isCrossCountry&&/^\d{4}-\d{2}-\d{2}$/.test(requestedPracticeAceDay??'')&&
    Number.isFinite(Date.parse(requestedPracticeAceDay))&&
    (requestedPracticeAceDay!==dayKey()||savedAcePractice?.status==='completed'||legacyAcePractice)?requestedPracticeAceDay:null;
const practiceAceHole=practiceAceDay?(savedAcePractice?.hole??(legacyAcePractice?6:dailyAceHole(practiceAceDay))):null;
const standalone=eventMode&&officialSession?.holeId?await import('./standalone.mjs?v=46-tipmas-green'):null;
const definition=standalone?standalone.standaloneHole(officialSession.holeId):holeByNumber(openPlay?1:crossCountry?.to??officialSession?.hole??practiceAceHole??requested.get('hole')??1);
if(!definition)throw Error('This hole is not available yet.');
const crossGame=crossCountry?createCrossCountryGame(crossCountry):null;
const course=standalone?standalone.standaloneCourse(definition.id):crossGame?.course??createConnectedCourse(definition.number);
const courseView=standalone?standalone.standaloneView(course):crossGame?.view??makeConnectedView(course);
const view=openPlay?{...courseView,flags:[]}:courseView;
let openTarget=openPlay?openPlayTarget(course,view,8):null;
const holeTarget=openPlay?null:openPlayTarget(course,view,course.number);
if(openPlay){
    course.tees=[course.tees.find(tee=>tee.id==='rawlins')];
    course.aimTarget=(_,pin)=>pin;
    course.pins=[openTarget.pin];
}
if(isCrossCountry){
    const routeURL=new URL('course/cross-country.html',appRoot());
    if(crossCountry)routeURL.search=new URLSearchParams({from:crossCountry.from,tee:crossCountry.tee.id,green:crossCountry.to,build:buildId});
    $('course-home').href=$('practice-home').href=routeURL.href;
    $('practice-home').textContent='Pick a new route';
    $('reset').textContent=openPlay?'Back to first tee':'Reset route';
    if(openPlay){
        $('practice-home').hidden=true;
        $('cross-target-control').hidden=false;
        $('map-panel').hidden=true;
        options('cross-target',playableHoles.map(hole=>[hole.number,'Hole '+hole.number]));
        $('cross-target').value=String(openTarget.number);
    }
    $('map').setAttribute('aria-label','Cross Country route map with starting tee, target green, and ball position.');
    for(const id of ['hole-setting','tee-setting','pin-setting'])$(id).hidden=true;
}
const canvas=$('scene'),minimap=$('map'),stage=$('stage');
const teeGreenView=document.createElement('button');
teeGreenView.id='tee-green-view';teeGreenView.type='button';teeGreenView.hidden=true;
teeGreenView.textContent='Green View';
$('flyover').after(teeGreenView);
stage.append($('complete'),$('ace-card'));
const aceDialog=$('ace-card');
const aceCards=setupAceCard({dialog:aceDialog,canvas:$('ace-card-image'),preview:$('ace-card-summary'),
    openButtons:[$('view-last-ace'),$('result-ace-card')],share:$('share-ace-card'),save:$('save-ace-card'),
    close:$('close-ace-card'),status:$('ace-card-status'),nameInput:$('ace-card-name'),
    ...(eventMode?{cardStorage:'tip-event-ace:'+eventPlay.id+(eventPlay.preview?':preview':''),home:eventPlay.returnURL().href}:{home:appRoot().href}),
    focusFallback:()=>$('complete').open?$('result-ace-card'):canvas});
const demoAce=previewSite&&!officialSession&&!isCrossCountry&&course.number===6&&requested.get('aceCardDemo')==='1';
const demoAchievement=previewSite&&!officialSession&&!isCrossCountry&&course.par===5&&['eagle','albatross'].includes(requested.get('scoreCardDemo'))?requested.get('scoreCardDemo'):null;
const overviewLayer=$('course-overview-ui'),closeOverviewButton=$('close-overview');
const overviewNeedle=$('overview-needle');
const overviewLandmarks=$('overview-landmarks');
const overviewLabels=view.overview.landmarks.map(point=>{
    const label=document.createElement('span');
    label.textContent=point.label;
    label.hidden=true;
    overviewLandmarks.append(label);
    return {label,point};
});
const shotHUD=attachShotHUD($('last-shot-toggle'),$('shot-summary'));
const {setExpanded,exitFallback}=attachGameFullscreen(stage,canvas,$('expand-course'),()=>{
    if(drag||turnDrag||keyStarted!==null)cancel();
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const yards=metres=>Math.round(metres/.9144);
const feet=metres=>(metres/.3048).toFixed(1);
const bearing=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x);
const resting=ball=>!['air','roll','drop'].includes(ball.mode);
const lieNames={tee:'Tee box',fairway:'Fairway',rough:'Rough',green:'Green',surround:'Green surround',sand:'Bunker',path:'Cart path'};
const hudLieNames={...lieNames,surround:'Surround',bridge:'Bridge',water:'Water'};
function options(id,items){for(const [value,label] of items)$(id).add(new Option(label,value));}
options('hole',(standalone?[definition]:playableHoles).map(hole=>[hole.number,'Hole '+hole.number+' · Par '+hole.par]));
$('hole').value=String(course.number);
options('tee',course.tees.map(tee=>[tee.id,tee.name+' · '+tee.yards+' yd']));
const lockedEventPin=eventData?.event?.challenges?.[0]?.archivedPin&&officialSession?.setup.pin;
const pinChoices=lockedEventPin&&course.id==='tpc-sawgrass-17'?course.pins.filter(pin=>pin.id===lockedEventPin):course.pins;
options('pin',pinChoices.map(pin=>[pin.id,(course.id==='tpc-sawgrass-17'&&pin.name)||pin.id.replace(/([A-Z])/g,' $1')]));
options('club',fullBag.map(name=>[name,name+(clubs[name].carry?' · '+clubs[name].carry+' yd':'')]));
const putterOption=$('club').options[fullBag.indexOf('Putter')];
let usingTexasWedge=false;
options('wind',Array.from({length:12},(_,index)=>[index*30,(index||12)+' o’clock'+(index===0?' · toward green':index===3?' · right':index===6?' · toward tee':index===9?' · left':'')]));
function setWindAngle(value){
    if(![...$('wind').options].some(option=>option.value===String(value)))$('wind').add(new Option(value+'° · previous setup',value));
    $('wind').value=String(value);
}
let weatherSetup=(!requested.has('windAngle')&&!requested.has('wind')&&!requested.has('mph'))?
    randomWindSetup():windSetup(Object.fromEntries(requested),'practice-'+Date.now());
setWindAngle(weatherSetup.windAngle);$('wind-speed').value=weatherSetup.mph;
if(course.tees.some(tee=>tee.id===requested.get('tee')))$('tee').value=requested.get('tee');
if(course.pins.some(pin=>pin.id===requested.get('pin')))$('pin').value=requested.get('pin');
if(standalone){
    document.querySelector('header .club-name').textContent=definition.courseName;
    document.querySelector('header .springhaven-wordmark').hidden=true;
    document.querySelector('header .springhaven-wordmark').style.display='none';
}
$('hole-title').textContent=standalone?definition.playTitle:isCrossCountry?'Cross Country Mode':'Hole '+course.number+' · Par '+course.par;
function labelHUDHole(){
    const number=openTarget?.number??crossCountry?.to??course.number;
    const par=crossCountry?.par??course.par;
    const full=openPlay?'Target · Hole '+number:'Hole '+number+(crossCountry?' · Est. Par ':' · Par ')+par;
    const compact=openPlay?'To H'+number:'H'+number+(crossCountry?' · Est. P':' · Par ')+par;
    $('hud-hole').setAttribute('aria-label',full);
    $('hud-hole').title=full;
    $('hud-hole-full').textContent=full;
    $('hud-hole-compact').textContent=compact;
}
labelHUDHole();
for(const option of $('green-speed').options)option.textContent=greenSpeedLabel(option.value);
if(['.8','.9','1','1.1','1.24','1.34'].includes(requested.get('speed')))$('green-speed').value=requested.get('speed');
$('replay').textContent='Replay Hole '+course.number;
document.title='The Irish Par · '+course.name;
$('build-version').textContent='Build '+buildId;
refreshParentWorker();

const atlas=makeAtlas(course,view);
const mapCourse={...course,bounds:crossGame?.mapBounds??course.playBounds};
let renderer,round,heading=0,charge=0,drag=null,keyStarted=null,keyOverdrive=false,trail=[],mapTrail=[],orangeTrail=false;
let eye,target,lastTime=0,accumulator=0,lastTrail=0,tour=null,animationId,frameNumber=0,windPaused=document.hidden;
const active=()=>round&&!resting(round.state.ball);
const editable=()=>renderer&&round&&!active()&&!tour&&!round.state.complete&&!$('complete').open&&!aceDialog.open&&!officialBusy&&!(officialSession&&pendingShot);
const allowDriverOverdrive=()=>!officialSession||competitionAllowsOverdrive(officialSession);
const overdriveReady=()=>allowDriverOverdrive()&&round&&canDriverOverdrive($('club').value,round.getLie().id);
$('overdrive-help').hidden=!allowDriverOverdrive();
const allowChipShots=()=>playingOut||(officialSession?competitionAllowsChipShots(officialSession):!practiceAceDay);
const legacyShot=$('short-shot'),chipToggle=$('chip-shot-toggle'),chipPicker=$('chip-shot-picker');
const chipHUD=chipPicker.parentElement;
const chipButtons=Array.from(chipPicker.querySelectorAll('[data-chip-type]'),button=>
    ({button,type:button.dataset.chipType,description:button.querySelector('span').textContent}));
let chipSelection='',chipNotice='';
function shotTypeForLie(lie=round.getLie()){
    if(!allowChipShots())return legacyShot.disabled?'':legacyShot.value;
    const club=$('club').value;
    return chipSelection&&canPlayShortShot(club,lie,round.state.ball,round.settings.pin,allowChipShots())
        &&!chipUnavailable(chipSelection,club,lie)?chipSelection:'';
}
function anchorChipPicker(){
    if(chipPicker.hidden)return;
    const hud=chipHUD.getBoundingClientRect(),button=chipToggle.getBoundingClientRect();
    const maxLeft=hud.width-chipPicker.getBoundingClientRect().width;
    chipPicker.style.setProperty('--chip-picker-left',clamp(button.left-hud.left,0,Math.max(0,maxLeft))+'px');
    chipPicker.style.setProperty('--chip-anchor-bottom',Math.max(0,hud.bottom-button.top)+'px');
}
const chipLayout=new ResizeObserver(anchorChipPicker);
chipLayout.observe(chipHUD);
chipLayout.observe(chipToggle);
chipLayout.observe($('club').closest('.shot-selectors'));
$('last-shot-toggle').addEventListener('click',()=>closeChipPicker(),{capture:true});
function closeChipPicker(restoreFocus=false){
    if(chipPicker.hidden)return false;
    chipPicker.hidden=true;chipToggle.setAttribute('aria-expanded','false');
    if(restoreFocus&&!chipToggle.disabled)chipToggle.focus({preventScroll:true});
    return true;
}
function syncShotChoices(lie,available,locked){
    legacyShot.closest('label').hidden=allowChipShots()||!available||locked;
    legacyShot.disabled=legacyShot.closest('label').hidden;
    if(!available)legacyShot.value='';
    const club=$('club').value;
    const usesChipPicker=allowChipShots()&&available&&chipTypes.some(type=>!chipUnavailable(type,club,lie));
    $('chip-shot-control').hidden=!usesChipPicker||locked;
    chipToggle.disabled=$('chip-shot-control').hidden;
    if(chipToggle.disabled)closeChipPicker();
    if(allowChipShots()&&!locked&&chipSelection&&!shotTypeForLie(lie)){
        chipNotice=usesChipPicker?'That chip isn’t available with this club or lie. Standard selected.':'';
        chipSelection='';
    }
    if(!usesChipPicker&&!locked)chipNotice='';
    const selected=chipProfile(chipSelection)?.label??'Standard';
    if($('chip-shot-current').textContent!==selected){
        $('chip-shot-current').textContent=selected;
        chipToggle.setAttribute('aria-label','Shot type: '+selected);
    }
    if(chipPicker.hidden)return;
    for(const {button,type,description} of chipButtons){
        const reason=type?chipUnavailable(type,club,lie):'';
        button.disabled=Boolean(reason);
        button.setAttribute('aria-pressed',String(chipSelection===type));
        const detail=button.querySelector('span');
        if(detail.textContent!==(reason||description))detail.textContent=reason||description;
    }
    const note=$('chip-shot-note');
    if(note.textContent!==chipNotice)note.textContent=chipNotice;
    note.hidden=!chipNotice;
}
chipToggle.addEventListener('click',()=>{
    if(closeChipPicker()||!editable())return;
    cancel();shotHUD.close();chipPicker.hidden=false;chipToggle.setAttribute('aria-expanded','true');
    syncShotChoices(round.getLie(),true,false);anchorChipPicker();
    chipButtons.find(({type,button})=>type===chipSelection&&!button.disabled)?.button.focus({preventScroll:true});
});
for(const {button,type} of chipButtons)button.addEventListener('click',()=>{
    if(!editable()||button.disabled)return;
    chipSelection=type;chipNotice='';closeChipPicker(true);updateHUD();cancel();
});
document.addEventListener('pointerdown',event=>{
    if(!chipPicker.hidden&&!chipPicker.contains(event.target)&&!chipToggle.contains(event.target))closeChipPicker();
});


let strikeStarted=null,strikeElapsed=0,series=null,turnDrag=null;
try{series=JSON.parse(sessionStorage.getItem('irish-par-series-'+requested.get('series')));}
catch{}
if(officialSession||isCrossCountry)series=null;
if(series&&(!series.setup||!Array.isArray(series.results)||!requested.get('series')||series.id!==requested.get('series')))series=null;
if(series){
    series.setup={...series.setup,...windSetup(series.setup,'series-'+series.id)};delete series.setup.wind;
    weatherSetup=windSetup(series.setup);setWindAngle(weatherSetup.windAngle);
    for(const [key,id] of [['tee','tee'],['mph','wind-speed'],['speed','green-speed']])$(id).value=key==='tee'?roundTee(series.setup.tee,course.number):series.setup[key];
    $('series-status').hidden=false;
}
if(officialSession){
    weatherSetup=windSetup(officialSession.setup);setWindAngle(weatherSetup.windAngle);$('wind-speed').value=weatherSetup.mph;
    $('tee').value=standalone?officialSession.setup.tee:roundTee(officialSession.setup.tee,course.number);$('pin').value=officialSession.setup.pin??course.pins[0].id;$('green-speed').value=String(Number(officialSession.setup.speed)).replace(/^0\./,'.');
    $('round-settings').hidden=true;$('reset').textContent='Home';
    const pending=read(pendingKey());
    if(pending?.id===officialSession.id&&pending.revision===officialSession.revision){
        const changedPin=eventData?.event.challenges?.[0]?.archivedPin&&pending.pin!==officialSession.setup.pin;
        if(changedPin){try{localStorage.removeItem(pendingKey());}catch{}}
        else pendingShot=pending.shot;
    }
}
async function practiceAceConditions(day){
    if(savedAcePractice?.setup)return savedAcePractice.setup;
    if(legacyAcePractice)return dailyAceSetup(day);
    if(localOnly()){
        const conditions=await practiceConditions(day).catch(()=>null);
        const setup=dailyAceSetup(day,conditions?.weather);
        const cup=dailyPracticeCup(course,conditions,day);
        if(cup)setup.cup={x:cup.x,z:cup.z,name:cup.name};
        return setup;
    }
    const board=await fetchDailyBoard('ace',day).catch(()=>null);
    if(board?.holes?.[0]===course.number&&board.setup)return board.setup;
    return dailyAceSetup(day,await challengeWeather(day).catch(()=>null));
}
const practiceAceSetup=practiceAceDay?await practiceAceConditions(practiceAceDay):null;
const sessionConditionDay=requested.get('conditions');
const hasCustomConditions=['windAngle','wind','mph','speed','weather','windSeed'].some(key=>requested.has(key));
const canInheritToday=!officialSession&&!series&&!practiceAceDay&&!flagPuttPreview;
const conditionsDay=canInheritToday?
    (/^\d{4}-\d{2}-\d{2}$/.test(sessionConditionDay??'')&&Number.isFinite(Date.parse(sessionConditionDay))?sessionConditionDay:dayKey()):null;
const dailyPracticeDay=hasCustomConditions?null:conditionsDay;
const needsDailyPin=conditionsDay&&!isCrossCountry&&!requested.has('pin');
let practiceFallback=false;
const needsSeriesSheet=series?.practiceDay&&!series.setup.pinSheet;
const practiceSheetDay=needsSeriesSheet?series.practiceDay:conditionsDay;
const dailySetupSnapshot=dailyPracticeDay||needsDailyPin||needsSeriesSheet?await practiceConditions(practiceSheetDay).catch(()=>{
    practiceFallback=true;
    return dailyConditions(practiceSheetDay);
}):null;
const dailyPracticeSetup=dailyPracticeDay?dailySetupSnapshot:null;
if(dailyPracticeSetup){
    weatherSetup=windSetup(dailyPracticeSetup);setWindAngle(weatherSetup.windAngle);$('wind-speed').value=weatherSetup.mph;
    $('green-speed').value=String(Number(dailyPracticeSetup.speed)).replace(/^0\./,'.');
}
const rotatingPracticeCup=!officialSession&&!practiceAceDay&&!isCrossCountry&&!flagPuttPreview
    ?dailyPracticeCup(course,series?.setup?.pinSheet?series.setup:dailySetupSnapshot,series?.practiceDay??conditionsDay):null;
if(rotatingPracticeCup){
    course.pins=[...course.pins,rotatingPracticeCup];
    $('pin').add(new Option('Daily pin · '+rotatingPracticeCup.name,rotatingPracticeCup.id));
    if(!course.pins.some(pin=>pin.id===requested.get('pin')))$('pin').value=rotatingPracticeCup.id;
}
function practiceAim(point,pin){
    const target=course.aimTarget(point,pin);
    if(pin.id!==rotatingPracticeCup?.id&&pin.id!=='sheet-'+officialSession?.setup.pinSheet?.pins?.[course.number]?.id)return target;
    // Keep designed layup directions. Replace aiming at the original cup.
    return distance(point,pin)<=65||distance(target,course.pins[0])<.01?pin:target;
}
const previewSky=requested.get('weather');
const weatherPreview=!officialSession&&!series&&!practiceAceDay&&!isCrossCountry&&
    ['clear','partly cloudy','overcast','rain','fog','snow'].includes(previewSky)?{sky:previewSky,recentPrecipMm:previewSky==='rain'?12:0}:null;
const dailyWeather=(officialSession?.setup??series?.setup??practiceAceSetup??dailyPracticeSetup)?.weather??weatherPreview;
const roundWeather=()=>dailyWeather&&dailyWeather===weatherPreview?{...weatherPreview,mph:weatherSetup.mph}:dailyWeather;
const drawPrecipitation=precipitationOverlay($('weather-effects'),dailyWeather?.sky);
function applyPracticeAceSetup(){
    const setup=practiceAceSetup;
    weatherSetup=windSetup(setup);setWindAngle(weatherSetup.windAngle);$('wind-speed').value=weatherSetup.mph;
    $('tee').value=setup.tee;$('green-speed').value=String(Number(setup.speed)).replace(/^0\./,'.');
    if(setup.cup){if(!course.pins.some(pin=>pin.id==='daily'))course.pins.push({id:'daily',...setup.cup});if(![...$('pin').options].some(option=>option.value==='daily'))$('pin').add(new Option('Daily pin','daily'));}
    $('pin').value=setup.cup?'daily':setup.pin;
}
if(practiceAceDay){applyPracticeAceSetup();$('round-settings').hidden=true;}
const requestedWindTick=Number(series?.windStarts?.[course.number]??series?.windTick??requested.get('windTick'));
const holeWindTick=Number.isFinite(requestedWindTick)?Math.max(0,Math.floor(requestedWindTick)):0;
const seriesIndex=series?roundHoles(series).indexOf(course.number):-1;
if(series&&(seriesIndex<0||seriesIndex>series.results.length)){
    location.replace(holeURL(roundHoles(series)[series.results.length]??roundHoles(series)[0]));
    throw Error('Opening the next practice hole');
}
function roundProgress(session,number){
    const holes=roundHoles(session);
    return 'Par '+roundPar(session)+' · Hole '+number+' · '+(holes.indexOf(number)+1)+' of '+holes.length;
}
function formatRelative(relative){return relative===0?'Even par':(relative>0?'+':'')+relative;}
function nextHole(){
    if(isCrossCountry||practiceAceDay)return;
    const number=series?roundHoles(series)[seriesIndex+1]:playableHoles.find(hole=>hole.number>course.number)?.number;
    return number;
}
function pendingKey(){if(eventMode)return 'tip-event-pending:'+eventPlay.id+':'+eventPlay.attempt;return 'irish-par-'+(officialSession?.kind??'three')+'-pending:'+officialSession.day;}
function saveSeries(){try{sessionStorage.setItem('irish-par-series-'+series.id,JSON.stringify(series));}catch{}}
function showSeries(){
    if(officialSession){
        const finished=officialSession.kind==='eighteen'?scorecardPart(officialSession):null;
        const through=finished?.played?' · '+formatRelative(finished.relative)+' through '+finished.played:'';
        $('series-status').hidden=false;$('series-status').textContent=eventMode?eventData.event.name+(eventData.event.challenges?.[0]?.pinLabel&&officialSession.setup.pin===eventData.event.challenges[0].setup.pin?' · '+eventData.event.challenges[0].pinLabel:'')+' · '+(playingOut?'Play-out · Only your tee shot counts':eventPlay.preview?'Unranked':eventData.event.scoringFormat==='first-shot'?(eventData.tournamentShot&&!eventData.tournamentAttempt?'Personal best attempt · Tournament shot locked':'Tournament shot · Your first tee shot counts'):eventPlay.rehearsal?(eventData.event.weatherPreview?'Weather rehearsal':'Rehearsal')+' · One shot per attempt':'One shot per attempt'):officialSession.kind==='ace'?'Official Hole-in-One Challenge · Hole '+course.number+' · First shot counts':'Official '+roundModes[mode].label+' · '+roundProgress(officialSession,officialSession.hole)+' · '+totalScore(officialSession)+' strokes'+through;
        for(const id of ['hole','tee','pin','wind','wind-speed','green-speed','apply'])$(id).disabled=true;
        return;
    }
    if(openPlay){$('series-status').hidden=false;$('series-status').textContent='Practice · Open Play';return;}
    if(crossCountry){
        $('series-status').hidden=false;$('series-status').textContent='Practice · Estimated par '+crossCountry.par;
        return;
    }
    if(!series){$('series-status').hidden=false;$('series-status').textContent=practiceAceDay?'Practice · '+(practiceAceDay===dayKey()?'Today’s Hole-in-One setup':'Hole-in-One setup · '+practiceAceDay):'Practice'+' · Hole '+course.number;return;}
    const score=seriesScore(series),running=score.total+(series.results.some(row=>row.hole===course.number)?0:(round?.state.strokes??0));
    $('series-status').textContent='Practice · '+roundProgress(series,course.number)+' · '+running+' strokes';
    for(const id of ['hole','tee','pin','wind','wind-speed','green-speed','apply'])$(id).disabled=true;
}
function strikeClock(now){
    if(strikeStarted===null)return 0;
    const lie=round.getLie(),shotType=shotTypeForLie(lie),chip=chipTiming(shotType,charge,lie);
    const precision=round.precisionShot($('club').value,shotType);
    const rate=chip?.rate??(precision?strikeRate(shotType?0:charge,true,lie.id):shotType?1:strikeRate(charge));
    return strikeElapsed+Math.max(0,now-strikeStarted)*rate;
}
function drawStrike(now){
    const club=$('club').value;
    const show=editable()&&strikeStarted!==null&&club!=='Putter';
    const lie=show?round.getLie():null,shotType=show?shotTypeForLie(lie):'';
    const chip=show?chipTiming(shotType,charge,lie):null;
    drawStrikeMeter($,show,club,charge,lie?.id??null,strikeClock(now),!shotType,
        show&&round.precisionShot(club,shotType),chip&&{...chip,label:chipProfile(shotType).label});
}
function replaySeries(random=false){
    const id=String(Date.now()),setup={...series.setup};
    if(random){delete setup.weather;delete setup.gustMph;Object.assign(setup,randomWindSetup());}
    const fresh={...newSeries(id,setup,roundHoles(series)),...(!random&&series.practiceDay?{practiceDay:series.practiceDay}:{})};try{sessionStorage.setItem('irish-par-series-'+id,JSON.stringify(fresh));}catch{return;}
    location.href=links.player+'?'+new URLSearchParams({hole:roundHoles(fresh)[0],series:id,...setup,build:buildId});
}
$('series-replay').onclick=()=>replaySeries();$('series-new').onclick=()=>replaySeries(true);

function suggestClub(){
    const yardsToPin=distance(round.state.ball,round.settings.pin)/.9144,lie=round.getLie();
    const recommendationLie=lie.surface==='green'&&(openPlay?!openTarget.onGreen(round.state.ball):crossGame&&!crossGame.onTargetGreen(round.state.ball))?{...lie,surface:'fairway'}:lie;
    $('club').value=recommendClub(yardsToPin,recommendationLie,fullBag);
}
function updateWindDisplay(){
    if(!round)return;
    drawWindIndicator($('wind-arrow'),$('wind-text'),round.settings.wind,heading);
}
function nearTargetGreen(){
    return (openTarget??holeTarget).canRead(round.state.ball,usingTexasWedge?texasWedgeRange:20);
}
function hudScore(){
    if(playingOut)return round.state.complete?formatRelative(round.state.strokes-course.par):'PLAY-OUT';
    if(officialSession?.kind==='ace'){
        if(officialSession.status!=='completed')return '1 SHOT';
        if(officialSession.ace)return 'ACE';
        return officialSession.outcome==='in-play'?(officialSession.mm/304.8).toFixed(1)+' ft':
            officialSession.outcome==='water'?'WATER':'OUT OF PLAY';
    }
    const score=officialSession??series;
    if(score){
        const thru=score.results.length;
        const relative=seriesScore(score).relative;
        return (relative===0?'E':formatRelative(relative))+(thru?' · THRU '+thru:'');
    }
    if(openPlay)return '—';
    const relative=round.state.complete?round.state.strokes-course.par:0;
    return relative===0?'E':formatRelative(relative);
}
function updateHUD(){
    if(!round)return;
    const ball=round.state.ball,pin=round.settings.pin,metres=distance(ball,pin);
    $('distance').textContent='Pin '+(metres<27?feet(metres)+' ft':yards(metres)+' yd');
    const moving=active(),lie=round.getLie(),surface=lie.teed?'tee':lie.surface;
    const lieDetail=!lie.teed&&lie.profile?[lie.profile.featureName,lie.profile.label].filter(Boolean).join(' · '):'';
    // Keep the lie of the shot on screen until the ball comes to rest.
    if(!moving){
        $('lie').textContent=hudLieNames[surface]??'—';
        $('lie').title=lieDetail||lieNames[surface]||hudLieNames[surface]||'';
    }
    const risk=moving?'':clubLie($('club').value,lie).note;
    $('club-risk').textContent=risk;$('club-risk').hidden=!risk;
    const score=hudScore(),[scoreValue,progress]=score.split(' · ');
    $('score-value').textContent=scoreValue;
    $('score-progress').textContent=progress?' · '+progress:'';
    $('score-label').setAttribute('aria-label','Score: '+score);
    updateWindDisplay();
    const {strokes,penalties}=round.state;
    $('hole-strokes').textContent=strokes+' '+(strokes===1?'stroke':'strokes')+
        (penalties?' · '+penalties+' penalty':'');
    if(!moving){
        const available=round.texasWedgeReady(lie);
        usingTexasWedge=$('club').value==='Putter'&&available;
        const label=available?texasWedgeLabel:'Putter';
        if(putterOption.textContent!==label)putterOption.textContent=label;
    }
    const nearGreen=nearTargetGreen();
    const message=moving||tour||round.state.complete||officialBusy?'':usingTexasWedge&&!nearGreen?
        'Green is beyond '+texasWedgeRange+' yd':(lie.teed&&course.teeAimNote)||
        (playingOut&&eventPlay.playOutHint(course,ball,pin))||caddieMessage(course,{
        ball,pin,club:$('club').value,shortShot:shotTypeForLie(lie),texasWedge:usingTexasWedge,
        firmness:round.settings.firmness,nearGreen,lastShot:round.state.history.at(-1)?.metrics
    })||lieDetail;
    $('caddie-read').hidden=!message;
    $('caddie-read').textContent=message;
    $('putt-readout').hidden=!(tour?.greenRead||tour?.teeGreen);
    $('putt-slope-markers').hidden=!tour?.greenRead?.slopes.length;
    $('putt-slope-markers').setAttribute('aria-label',tour?.teeGreen?'Downhill slopes on the green':'Downhill slope along the putt');
    const locked=moving||!!tour||officialBusy;
    shotHUD.setBlocked(locked);
    for(const id of ['club','reset','hole','tee','pin','wind','wind-speed','green-speed','apply'])$(id).disabled=locked||!renderer;
    const available=canPlayShortShot($('club').value,lie,ball,round.settings.pin,allowChipShots());
    syncShotChoices(lie,available,locked||round.state.complete);
    $('club').disabled=locked||round.state.complete||!renderer;
    $('reload-build').disabled=active();
    $('face-pin').textContent=lie.teed&&course.aimMarker?'Face stone':'Face pin';
    $('face-pin').disabled=!editable()||!!drag||!!turnDrag;
    $('flyover').disabled=active()||!renderer||$('complete').open||officialBusy||Boolean(officialSession&&pendingShot);
    const par3Tee=course.par===3&&lie.teed&&!isCrossCountry;
    teeGreenView.hidden=!par3Tee||Boolean(tour)||round.state.complete;
    teeGreenView.disabled=$('flyover').disabled||!editable();
    $('flyover').textContent=tour?.drone?'Back to Shot':tour?.reading?'Back to shot':tour?'Skip flyover':par3Tee?'Flyover':nearGreen?'Green view':openPlay?'Target view':crossCountry?'Green view':'Flyover';
    $('cross-target').disabled=locked||!renderer||$('complete').open;
    $('stage').classList.toggle('drone-view',Boolean(tour?.drone));
    if(tour?.reading)$('stage').classList.add('reading-green');
    else $('stage').classList.remove('reading-green');
    showSeries();
}
function updatePower(){
    updatePowerRail($,charge);
    const readout=$('putt-roll');
    readout.textContent='';readout.removeAttribute('title');
    if(!editable())return;
    const club=$('club').value,lie=round.getLie(),shotType=shotTypeForLie(lie);
    if(club==='Putter'&&charge>=.025){
        if(usingTexasWedge){
            const metres=estimateTexasWedge(charge,lie.surface,round.settings.wetness);
            readout.textContent=(metres/.9144).toFixed(1)+' yd flat';
            readout.title='Estimated roll on the starting grass, without slope or a green transition';
        }else readout.textContent=feet(estimatePutt(charge,1))+' ft flat';
    }else if((!legacyShot.disabled||!chipToggle.disabled)&&(shotType||charge>=.025)){
        const pulling=charge>=.025;
        const carry=estimateShortCarry(club,pulling?charge:1,lie,shotType);
        $('putt-roll').textContent=pulling?'Est. carry · '+(carry/.9144).toFixed(1)+' yd':
            (carry/.9144).toFixed(1)+' yd carry at 100%';
    }
}
function setPower(value){
    if(strikeStarted!==null){
        const now=performance.now();
        strikeElapsed=strikeClock(now);
        strikeStarted=now;
    }
    charge=shotPower(value,value>1&&overdriveReady());
    updatePower();
}
function cancel(){
    drag=null;turnDrag=null;keyStarted=null;keyOverdrive=false;strikeStarted=null;strikeElapsed=0;$('strike-panel').hidden=true;$('strike-panel').classList.remove('full-power','overdrive');setPower(0);
    $('ball-ring').classList.remove('grabbed');
    for(const id of ['pull-handle','pull-line','pull-aim'])$(id).hidden=true;
}
function startFlagPreview(tee){
    if(!flagPuttPreview||officialSession||series||practiceAceDay||isCrossCountry)return false;
    const pin=round.settings.pin,approach=Math.atan2(tee.z-pin.z,tee.x-pin.x);
    for(const radius of [2.74,1.83])for(const offset of [0,.6,-.6,1.2,-1.2,Math.PI]){
        const ball={x:pin.x+Math.cos(approach+offset)*radius,z:pin.z+Math.sin(approach+offset)*radius};
        if(course.surface(ball.x,ball.z)!=='green')continue;
        // Practice preview only. Use the regular ball, cup and putting engine.
        Object.assign(round.state,{ball:newBall(ball,course.ground),teed:false,strokes:course.par-1});
        return true;
    }
    return false;
}
function startRound(){
    if(series){series={...series,windStarts:{...Object.fromEntries(Object.entries(series.windStarts??{}).filter(([hole])=>roundHoles(series).slice(0,seriesIndex).includes(Number(hole)))),[course.number]:holeWindTick},results:series.results.slice(0,seriesIndex)};saveSeries();}
    if(practiceAceDay)applyPracticeAceSetup();
    shotHUD.close();closeChipPicker();chipSelection='';chipNotice='';cancel();tour=null;$('fade').hidden=true;$('tour-label').hidden=true;
    if($('complete').open)$('complete').close();
    if(!officialSession&&!practiceAceDay&&!series?.practiceDay)weatherSetup=windSetup({...weatherSetup,windAngle:$('wind').value,mph:$('wind-speed').value});
    round=officialSession?restoreCompetitionRound(officialSession,standalone?course:undefined):createRound(course,{tee:$('tee').value,pin:$('pin').value,windProfile:weatherSetup,windTick:holeWindTick,
        greenSpeed:Number($('green-speed').value),dailyWeather:roundWeather(),allowDriverOverdrive:allowDriverOverdrive(),allowChipShots:allowChipShots()});
    const tee=course.tees.find(item=>item.id===$('tee').value);
    const flagPreview=startFlagPreview(tee);
    $('setup-label').textContent=openPlay?'Hole 1 · '+tee.name+' tee':crossCountry?crossCountry.name+' · '+tee.name+' · '+crossCountry.yards+' yd':
        tee.name+' · '+yards(distance(tee,round.settings.pin))+' yd · '+(round.settings.pin.name?.toLowerCase()??round.settings.pin.id)+' pin';
    const turf=turfLabel(dailyWeather);
    if(turf)$('setup-label').textContent+=' · '+turf;
    if(dailyPracticeDay)$('setup-label').textContent+=' · '+(practiceFallback?'Practice fallback':'Today’s Conditions');
    heading=bearing(round.state.ball,teeMarker()??practiceAim(round.state.ball,round.settings.pin));
    trail=[];mapTrail=[];orangeTrail=false;eye=null;target=null;accumulator=0;
    showLastShot(round.state.history.at(-1),round.state.history.length,Boolean(officialSession));
    suggestClub();updateHUD();updatePower();drawMap();
    $('status').textContent=flagPreview?'Practice preview · Putt toward the flag.':'Ready. Pull back from the ball to play your tee shot.';
}
function shoot(){
    if(!eventMode&&officialSession&&officialSession.day!==dayKey()){cancel();$('status').textContent='This daily challenge has closed. Return Home to play today.';return;}
    if(!editable()||charge<.025){cancel();return;}
    const position=strikeStarted===null?0:strikePosition(strikeClock(performance.now()));
    const shotType=shotTypeForLie();
    if(officialSession&&!playingOut){
        const device=localOnly()&&officialSession.revision===0?playDevice():null;
        pendingShot={hole:course.number,club:$('club').value,power:charge,heading:Math.atan2(Math.sin(heading),Math.cos(heading)),position,...(shotType&&{shotType}),releaseTick:round.state.windTick,...(device&&{device})};
        try{write(pendingKey(),{id:officialSession.id,revision:officialSession.revision,...(eventData?.event.challenges?.[0]?.archivedPin&&{pin:officialSession.setup.pin}),shot:pendingShot});}
        catch{$('status').textContent='Allow browser storage before taking an official shot.';pendingShot=null;cancel();return;}
    }
    const club=$('club').value,lie=round.getLie(),overdrive=charge>1;
    const perfect=Math.abs(position)<perfectTimingWindow(club,charge,lie.id);
    const perfectOverdrive=isPerfectOverdrive(club,charge,lie.id,position);
    const perfectChip=allowChipShots()&&isPerfectChip(shotType,charge,position,lie);
    const played=round.hit(club,charge,heading,position,shotType);
    cancel();
    if(!played){if(officialSession&&!playingOut){pendingShot=null;try{localStorage.removeItem(pendingKey());}catch{}}return;}
    trail=[];mapTrail=[{...round.state.ball}];orangeTrail=perfectOverdrive;lastTrail=0;accumulator=0;

    $('status').textContent=perfectChip?'Perfect chip · Ball in play.':perfectOverdrive?'Overdrive · Perfect timing.':
        perfect?'Perfect timing · Ball in play.':overdrive?'Overdrive · Ball in play.':'Ball in play.';
    if((perfect||perfectChip)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        $('power').animate([{boxShadow:'0 0 12px 3px #efd58a'},{boxShadow:'none'}],450);
    }
    updateHUD();
}
function showLastShot(last,count,saved=false){
    const metrics=last?.metrics;
    const distances=patchmanDistances(metrics);
    for(const [id,key] of [['shot-carry','carry'],['shot-roll','bounceRoll'],['shot-total','total']]){
        $(id).textContent=distances[key];
    }
    shotHUD.setLastShot(metrics?distances.total:null);
    if(!metrics){$('shot-summary-detail').textContent='';return;}
    const outcome={out:'Out of bounds · 1 penalty stroke',water:'Water · 1 penalty stroke',holed:'Holed'}[last.outcome];
    $('shot-summary-detail').textContent=patchmanShotDetail({...metrics,count,
        startingLie:metrics.startingLieLabel??lieNames[metrics.startingLie],outcome,saved});
}
function captureAceArt(){
    try{
        const tee=course.tees.find(item=>item.id===$('tee').value)??course.tees[0];
        const pin=round.settings.pin,ball=round.state.ball,dx=pin.x-tee.x,dz=pin.z-tee.z,
            len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len;
        const x=pin.x-ux*Math.min(68,len*.5)+uz*26,z=pin.z-uz*Math.min(68,len*.5)-ux*26;
        renderer.frame({eye:[x,Math.max(course.ground(x,z),course.ground(pin.x,pin.z))+22,z],
            target:[pin.x,course.ground(pin.x,pin.z),pin.z],ball,pin,heading:Math.atan2(dz,dx),trail:[],time:performance.now()});
        const art=document.createElement('canvas');
        const h=Math.min(canvas.height,canvas.width*.8),w=Math.min(canvas.width,h*2.4);
        art.width=648;art.height=268;
        art.getContext('2d').drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,0,0,648,268);
        return art;
    }catch{return null;}
}
function awardAchievement(last,strokes,penalties,cardMode,day){
    if(isCrossCountry)return false;
    const card=achievementCardData({last,strokes,penalties,pin:round.settings.pin,hole:course.number,par:course.par,
        mode:cardMode,day,courseLabel:standalone?definition.cardLabel:undefined,event:eventMode?eventData.event.name:null,wind:last?.metrics?.wind===null?round.settings.wind:null});
    if(!card)return false;
    if(!eventMode)card.name=officialSession?.name||read('springhaven-player-name')||'';
    if(eventMode){card.name=eventData.name??'';card.eventAttempt=eventPlay.attempt;card.eventRehearsal=eventPlay.rehearsal;}
    aceCards.award(card,captureAceArt());
    return true;
}
function finishShot(){
    if(officialSession&&!playingOut){finishOfficialShot();return;}
    const ball=round.state.ball,last=round.state.history.at(-1);
    showLastShot(last,round.state.history.length);
    heading=bearing(ball,teeMarker()??practiceAim(ball,round.settings.pin));
    trail=[];eye=null;target=null;
    if(playingOut&&round.state.complete){
        playOutFinished=true;
        $('status').textContent='Holed out · Your TIPmas result is unchanged.';
        $('review-official').hidden=false;
        showEventDialog();
        updateHUD();updatePower();drawMap();
        return;
    }
    if(round.state.complete){
        const relative=round.state.strokes-course.par;
        const isAce=!isCrossCountry&&round.state.strokes===1&&round.state.penalties===0&&last?.outcome==='holed';
        const score=isAce?'Hole in one!':openPlay?'Target holed':relative===0?'Par':relative===-1?'Birdie':relative===-2?'Eagle':relative===-3?'Albatross':
            (relative>0?'+':'')+relative+' to par';
        $('complete-title').textContent=score;
        $('complete-detail').textContent=round.state.strokes+' strokes'+
            (round.state.penalties?' · '+round.state.penalties+' penalty strokes':'')+
            (crossCountry?' · Estimated par '+crossCountry.par:'')+' · '+(openPlay?'Hole '+openTarget.number+' green':course.name);
        $('status').textContent='Holed out · '+score+'.';
        const next=nextHole();
        $('next-hole').hidden=!next;if(next){$('next-hole').href=holeURL(next);$('next-hole').textContent='Play Next Hole';}
        if(series){
            series=recordHole(series,course.number,round.state.strokes,round.state.penalties);series.windTick=round.state.windTick;saveSeries();
            const total=seriesScore(series);
            if(total.complete){
                $('series-replay').hidden=$('series-new').hidden=false;
                try{const lineup=roundHoles(series).join('-'),scope=lineup==='1-2-3'?'':lineup+'-';
                    const key='irish-par-best-'+scope+setupKey(series.setup),best=Number(localStorage.getItem(key))||Infinity;
                    localStorage.setItem(key,String(Math.min(best,total.total)));
                    $('series-best').textContent='Best on this setup: '+Math.min(best,total.total)+' strokes';}catch{}
            }
            showScorecard(series);
        }
        tidyPracticeResult(! $('next-hole').hidden,Boolean(series&&seriesScore(series).complete));
        $('complete').showModal();(! $('next-hole').hidden?$('next-hole'):series&&seriesScore(series).complete?$('series-replay'):$('replay')).focus({preventScroll:true});
        if(!eventMode&&last?.outcome==='holed')awardAchievement(last,round.state.strokes,round.state.penalties,'practice',dayKey());
    }else{
        const penalty=['out','water'].includes(last.outcome);
        $('status').textContent=penalty?'Replay from the previous position.':
            (ball.obstacle?'Hit '+ball.obstacle+'. ':'')+
            (distance(ball,round.settings.pin)<27?feet(distance(ball,round.settings.pin))+' ft':yards(distance(ball,round.settings.pin))+' yd')+
            ' to the cup · '+(course.lieAt?.(ball.x,ball.z)?.label??lieNames[course.surface(ball.x,ball.z)])+'.';
        suggestClub();
    }
    updateHUD();updatePower();drawMap();
}
const teeMarker=()=>course.aimMarker&&round?.getLie().teed?course.aimMarker:null;
function drawMap(){
    if(!round||openPlay)return;
    const ball=round.state.ball;
    const aim=editable()?{x:ball.x+Math.cos(heading)*28,z:ball.z+Math.sin(heading)*28}:null;
    const b=crossGame?.mapBounds??course.playBounds;
    mapCourse.bounds={
        minX:Math.min(b.minX,ball.x-12),maxX:Math.max(b.maxX,ball.x+12),
        minZ:Math.min(b.minZ,ball.z-12),maxZ:Math.max(b.maxZ,ball.z+12)
    };
    drawShotMap(minimap,atlas,mapCourse,{ball,trail:mapTrail,orangeTrail,targets:[teeMarker()??round.settings.pin],aim,start:crossCountry?.tee});
}
function marker(id,point){
    const element=$(id);
    element.hidden=!point||point.x<4||point.x>canvas.clientWidth-4||point.y<4||point.y>canvas.clientHeight-4;
    if(!element.hidden){element.style.left=point.x+'px';element.style.top=point.y+'px';}
}
let facePinPulse=null;
const pinPulseReducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function drawFacePinPulse(now,show,near){
    const elapsed=facePinPulse?now-facePinPulse.start:Infinity;
    if(!show||elapsed>=950){
        facePinPulse=null;
        marker('face-pin-pulse',null);
        return;
    }
    const {x,z}=facePinPulse.target;
    const height=facePinPulse.stone?facePinPulse.target.height:near?.013:facePinPulse.target.marker==='wicker'?1.91:1.68;
    const pulse=$('face-pin-pulse'),progress=clamp(elapsed/950,0,1);
    marker('face-pin-pulse',renderer.projectVisible({x,z,y:course.ground(x,z)+height}));
    pulse.style.opacity=String(1-clamp((progress-.18)/.82,0,1));
    pulse.style.setProperty('--pin-pulse-scale',pinPulseReducedMotion.matches?'1':String(1+.25*(1-progress)**2));
}
function cameraForBall(){
    const ball=round.state.ball,visible=renderer.ballPosition(ball),near=$('club').value==='Putter';
    const offset=visible.y-ball.y;
    const ground=offset?(x,z)=>course.ground(x,z)+offset:course.ground;
    const bearing=drag?.heading??heading;
    if(course.teeCamera&&!near&&!active()&&round.getLie().teed){
        // Some elevated tees need extra headroom to show the carry and the ball.
        const {back,height,look,targetRise,lens}=course.teeCamera,dx=Math.cos(bearing),dz=Math.sin(bearing);
        const y=ground(ball.x,ball.z);
        return {eye:[ball.x-back*dx,y+height,ball.z-back*dz],
            target:[ball.x+look*dx,y+targetRise,ball.z+look*dz],lens};
    }
    const camera=shotCamera(visible,ground,bearing,near,active()&&ball.time>.3&&ball.mode!=='drop');
    return course.limitShotCamera?.(camera,visible)??camera;
}
function stopTour(){
    if(tour?.overview){
        const url=new URL(links.practice);
        url.searchParams.set('theme',theme);
        location.replace(url.href);
        return;
    }
    const restoreGreenFocus=tour?.teeGreen;
    tour=null;$('fade').hidden=true;$('tour-label').hidden=true;
    clearDrone();updateHUD();updatePower();
    if(restoreGreenFocus&&!teeGreenView.hidden)teeGreenView.focus({preventScroll:true});
}
function startCourseOverview(){
    if(openPlay||!editable()||drag||turnDrag||keyStarted!==null)return;
    shotHUD.close();closeChipPicker();cancel();
    tour={overview:true,start:null,layout:'',drawnAt:-Infinity,settled:false};
    stage.classList.add('course-overview');
    overviewLayer.hidden=false;
    canvas.setAttribute('tabindex','-1');
    updateHUD();
    closeOverviewButton.focus({preventScroll:true});
}
closeOverviewButton.onclick=stopTour;
teeGreenView.onclick=()=>{
    if(teeGreenView.hidden||!editable()||drag||turnDrag||keyStarted!==null)return;
    const path=flyoverPath(course,round.state.ball,{direct:true});
    shotHUD.close();closeChipPicker();cancel();
    const region=holeTarget.gridRegion;
    const greenRead=landingRead(round.state.ball,round.settings.pin,course.ground,{
        ...region,contains:(x,z)=>region.contains(x,z)&&course.surface(x,z)==='green'
    });
    tour={reading:true,teeGreen:true,path,greenRead};
    $('putt-distance').textContent='Green View · Contours and landing area';
    updateHUD();
    $('flyover').focus({preventScroll:true});
};
$('flyover').onclick=()=>{
    if(tour){stopTour();return;}
    if(active()||drag||turnDrag||keyStarted!==null||$('flyover').disabled)return;
    cancel();
    if(nearTargetGreen()&&teeGreenView.hidden){
        const {onGreen} = openTarget??holeTarget;
        const greenRead=puttingRead(round.state.ball,round.settings.pin,course.ground,onGreen);
        tour={reading:true,greenRead};
        $('putt-distance').textContent=greenRead.summary+' · '+greenSpeedLabel(round.settings.greenSpeed)+' · '+greenSurfaceLabel(roundWeather());
    }else if(openPlay){
        const from=cameraForBall();
        tour={start:null,drone:true,from};
    }else{
        const tee=course.tees.find(t=>t.id===$('tee').value)??course.tees[0];
        const fromBall=!round.getLie().teed;
        const origin=fromBall?round.state.ball:tee;
        const path=flyoverPath(course,origin,{direct:Boolean(crossCountry)});
        tour={start:null,path,duration:clamp(path.length/55,3,10),fromBall};
    }
    updateHUD();
};
function drawCourseOverview(now){
    tour.start??=now;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const layout=width+':'+height+':'+devicePixelRatio;
    const atEnd=tour.settled||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||now-tour.start>=overviewDuration;
    if(layout===tour.layout&&(atEnd?tour.settled:now-tour.drawnAt<32))return;
    if(layout!==tour.layout)tour.camera=courseOverviewCamera(view.overview,Math.max(1,width)/Math.max(1,height));
    tour.layout=layout;tour.drawnAt=now;tour.settled=atEnd;
    const camera=tour.camera(atEnd?1:(now-tour.start)/overviewDuration);
    renderer.frame(camera);
    overviewNeedle.setAttribute('transform','rotate('+camera.northAngle+' 16 16)');
    if(atEnd){
        overviewLandmarks.classList.add('settled');
        return;
    }
    for(const {label,point} of overviewLabels){
        const at=renderer.project(point);
        label.hidden=!at;
        if(at)label.style.transform='translate('+at.x+'px,'+at.y+'px) translate(-50%,calc(-100% - 5px))';
    }
}
function tourView(now){
    if(tour.teeGreen){
        const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
        return {...flyoverCamera(course,tour.path,1,aspect),greenGrid:true};
    }
    if(tour.greenRead){
        const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
        return {...puttingGreenCamera(round.state.ball,round.settings.pin,course.ground,aspect,heading),
            greenGrid:true};
    }
    tour.start??=now;
    const elapsed=(now-tour.start)/1000;
    if(tour.drone){
        const end=droneCamera(round.state.ball,round.settings.pin,course.ground,canvas.clientWidth/canvas.clientHeight);
        const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?1:ease(elapsed/.72);
        return {eye:end.eye.map((v,i)=>mix(tour.from.eye[i],v,motion)),target:end.target.map((v,i)=>mix(tour.from.target[i],v,motion))};
    }
    const intro=tour.fromBall?.8:0;
    const travelTime=Math.max(0,elapsed-intro);
    if(!tour.reading&&travelTime>=tour.duration){
        tour.reading=true;
        updateHUD();
    }
    const greenGrid=tour.reading;
    $('tour-label').hidden=!greenGrid;
    const progress=tour.reading?1:travelTime/tour.duration;
    const camera=flyoverCamera(course,tour.path,progress,canvas.clientWidth/canvas.clientHeight);
    if(tour.fromBall&&elapsed<intro+.65){
        const {x,z}=round.state.ball,base=course.ground(x,z);
        const ahead=tour.path.at(8),direction=Math.atan2(ahead.z-z,ahead.x-x);
        const startEye=[x-5*Math.cos(direction),base+7,z-5*Math.sin(direction)];
        const startTarget=[x,base,z];
        const blend=ease(travelTime/.65);
        return {eye:camera.eye.map((value,i)=>mix(startEye[i],value,blend)),
            target:camera.target.map((value,i)=>mix(startTarget[i],value,blend)),
            highlightBall:true};
    }
    return {...camera,greenGrid,readOpacity:tour.reading?1:undefined};
}
function clearDrone(){
    $('drone-outline').setAttribute('hidden','');
    $('drone-ball').hidden=$('drone-target').hidden=true;
}
function drawDrone(){
    const points=openTarget.outline.map(point=>renderer.project(point));
    const visible=points.every(Boolean);
    $('drone-outline').toggleAttribute('hidden',!visible);
    if(visible)$('drone-green').setAttribute('points',points.map(p=>p.x+','+p.y).join(' '));
    const {ball}=round.state,{pin}=round.settings;
    marker('drone-ball',renderer.project(ball));
    const at=renderer.project({...pin,y:course.ground(pin.x,pin.z)});
    marker('drone-target',at);
    if(at&&!$('drone-target').hidden){
        $('drone-target').hidden=at.y<44;
        const label='Hole '+openTarget.number+' · '+yards(distance(ball,pin))+' yd';
        if($('drone-target').textContent!==label)$('drone-target').textContent=label;
    }
}
function drawPuttingRead(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const layout=width+':'+height;
    if(tour.puttLayout===layout)return;
    tour.puttLayout=layout;
    const {slopes}=tour.greenRead;
    for(let i=0;i<3;i++){
        const reading=slopes[i],label=$('putt-slope-'+i);
        const at=reading&&renderer.project(reading.at);
        label.hidden=!at;
        if(!at)continue;
        const side=i===1?-1:1;
        const onSide=tour.teeGreen?at.x:at.x+side*42;
        label.style.left=clamp(onSide,33,width-33)+'px';
        label.style.top=clamp(at.y,64,height-64)+'px';
        $('putt-degrees-'+i).textContent=reading.degrees+'°';
        label.setAttribute('aria-label',reading.label+' · '+reading.degrees+' degrees');
        const arrow=$('putt-arrow-'+i);
        const down=reading.downhill&&renderer.project(reading.downhill);
        arrow.hidden=!down;
        if(down)arrow.style.transform='rotate('+Math.atan2(down.y-at.y,down.x-at.x)+'rad)';
    }
}
function frame(now){
    const dt=Math.min(.05,Math.max(0,(now-(lastTime||now))/1000));lastTime=now;
    if(!renderer)return;
    if(tour?.overview){
        accumulator=0;
        drawFacePinPulse(now,false);
        drawCourseOverview(now);
        animationId=requestAnimationFrame(frame);
        return;
    }
    if(keyStarted!==null)setPower(keyboardPower(now-keyStarted,keyOverdrive&&overdriveReady()));
    const wasActive=active();
    if(!(officialSession&&pendingShot&&!active())&&!officialBusy&&!windPaused&&!document.hidden&&!tour&&!round.state.complete&&!$('complete').open&&!aceDialog.open){
        accumulator+=dt;
        while(accumulator>=stepTime&&!round.state.complete){round.step();accumulator-=stepTime;}
    }else accumulator=0;
    if(wasActive){
        const ball=round.state.ball;
        if(ball.time-lastTrail>.04){
            lastTrail=ball.time;trail.push({...ball});mapTrail.push({...ball});
            if(trail.length>34)trail.shift();
        }
        if(!active())finishShot();
    }
    drawStrike(performance.now());
    const view=tour?tourView(now):null;
    const desired=view||cameraForBall(),smoothing=active()?1-Math.exp(-dt*9):1;
    eye=eye?eye.map((v,i)=>mix(v,desired.eye[i],smoothing)):desired.eye;
    target=target?target.map((v,i)=>mix(v,desired.target[i],smoothing)):desired.target;
    const ball=round.state.ball,near=$('club').value==='Putter',ready=editable();
    const greenTarget=openTarget??holeTarget;
    const stone=teeMarker(),showAim=ready&&!drag&&!stone;
    const aimLength=drag?Math.max(1,(near?5:32)*charge**.82):near?Math.min(8,distance(ball,round.settings.pin)):28;
    const ahead=showAim?{x:ball.x+Math.cos(heading)*aimLength,z:ball.z+Math.sin(heading)*aimLength}:null;
    if(ahead)ahead.y=course.ground(ahead.x,ahead.z);
    const aimOpacity=renderer.frame({eye,target,lens:desired.lens,ball,pin:round.settings.pin,heading,trail,orangeTrail,time:now,
        aim:ahead?{...ahead,near}:null,
        readOpacity:view?.readOpacity??null,
        greenGrid:view?.greenGrid??(ready&&greenTarget.canRead(ball,usingTexasWedge?texasWedgeRange:10)),
        gridRegion:greenTarget.gridRegion,flying:active(),drone:Boolean(tour?.drone),
        puttingView:near&&(!tour||Boolean(tour.greenRead&&!tour.teeGreen))});
    drawPrecipitation?.(now,Boolean(tour?.drone));
    if(tour?.drone)drawDrone();
    if(tour?.greenRead)drawPuttingRead();
    const anchor=ready||(tour?.greenRead&&!tour.teeGreen)||view?.highlightBall?projectBall(ball):null;
    marker('ball-ring',anchor);
    // On a blind tee, mark the real landmark rather than projecting an
    // aiming ring onto the approach or exposing the cup behind the dune.
    const stoneInView=stone&&Math.cos(heading-bearing(ball,stone))>.976;
    const stoneCue=ready&&!drag&&stoneInView;
    const aimRing=$('aim-ring');
    aimRing.classList.toggle('stone-cue',Boolean(stoneCue));
    aimRing.style.opacity=near&&!stoneCue?String(aimOpacity):'';
    marker('aim-ring',stoneCue?renderer.project({...stone,y:course.ground(stone.x,stone.z)+stone.height}):
        ahead&&aimOpacity>.02?renderer.project({...ahead,y:ahead.y+.06}):null);
    drawFacePinPulse(now,ready&&!drag&&(!facePinPulse||facePinPulse.target===(stone??round.settings.pin)),near);
    drawShotPullGuide($,anchor,drag,renderer,drag?renderer.ballPosition(ball):ball,heading,Math.min(charge,1),near,canvas);
    updateWindDisplay();
    if(frameNumber++%5===0){updateHUD();drawMap();}
    animationId=requestAnimationFrame(frame);
}
function projectBall(ball){
    const visible=renderer.ballPosition(ball);
    return renderer.project({...visible,y:visible.y+.022});
}
function previewDrag(event){
    heading=dragHeading(drag.heading,bearing(round.state.ball,round.settings.pin),event.clientX-drag.x);
    drag.depth=pullDepth(drag,event.clientY);
    setPower(ballPullPower(drag,event.clientY,$('club').value==='Putter',drag.overdrive&&overdriveReady()));
}
canvas.addEventListener('pointerdown',event=>{
    shotHUD.close();closeChipPicker();
    if(!editable()||drag||turnDrag||keyStarted!==null||event.button>0||event.isPrimary===false)return;
    const rect=canvas.getBoundingClientRect();
    const pull=startBallPull(event,rect,projectBall(round.state.ball),window.visualViewport?.height||innerHeight,heading);
    fitExpandedPull(stage,pull,rect,event.clientY);
    if(!pull){
        event.preventDefault();canvas.setPointerCapture(event.pointerId);
        turnDrag={id:event.pointerId,x:event.clientX,heading};return;
    }
    if(overdriveReady()){
        const viewport=window.visualViewport;
        reserveOverdrivePull(pull,Math.min(rect.bottom,viewport?viewport.offsetTop+viewport.height:innerHeight));
    }
    event.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(event.pointerId);
    drag=pull;
    strikeStarted=performance.now();$('ball-ring').classList.add('grabbed');setPower(0);
});
canvas.addEventListener('pointermove',event=>{if(turnDrag?.id===event.pointerId){event.preventDefault();heading=turnHeading(turnDrag.heading,event.clientX-turnDrag.x);updatePower();return;}if(drag?.id===event.pointerId){event.preventDefault();previewDrag(event);}});
canvas.addEventListener('pointerup',event=>{
    if(turnDrag?.id===event.pointerId){heading=turnHeading(turnDrag.heading,event.clientX-turnDrag.x);turnDrag=null;updatePower();return;}
    if(drag?.id!==event.pointerId)return;
    previewDrag(event);
    if(event.clientY-drag.y<8){cancel();return;}
    drag=null;shoot();
});
for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,event=>{if(turnDrag?.id===event.pointerId){heading=turnDrag.heading;turnDrag=null;}if(drag?.id===event.pointerId)cancel();});
window.addEventListener('keydown',event=>{
    if(tour?.overview&&(event.code==='Escape'||event.key==='Tab')){
        event.preventDefault();
        if(event.code==='Escape')stopTour();
        else closeOverviewButton.focus({preventScroll:true});
        return;
    }
    if(event.code==='Escape'){
        if($('complete').open)return;
        if(closeChipPicker(true)||shotHUD.close(true))return;
        if(tour)stopTour();
        else if(drag||turnDrag||keyStarted!==null)cancel();
        else if(!exitFallback())cancel();
        return;
    }
    if(!chipPicker.hidden||event.target.matches('input,select,button,a')||!editable())return;
    if(event.code==='Space'){event.preventDefault();if(keyStarted===null&&!drag&&!turnDrag){shotHUD.close();keyStarted=performance.now();strikeStarted=keyStarted;keyOverdrive=event.shiftKey;}}
    if(event.key==='Shift'&&keyStarted!==null)keyOverdrive=true;
    if((event.code==='ArrowLeft'||event.code==='ArrowRight')&&!drag){
        event.preventDefault();heading+=(event.code==='ArrowLeft'?-1:1)*($('club').value==='Putter'?.007:.005);
    }
});
window.addEventListener('keyup',event=>{
    if(event.key==='Shift'&&keyStarted!==null){
        keyOverdrive=event.shiftKey;
        if(!keyOverdrive&&charge>1)setPower(1);
    }
    if(event.code==='Space'&&keyStarted!==null){
        event.preventDefault();
        if(charge>1&&!event.shiftKey)setPower(1);
        keyStarted=null;shoot();
    }
});
window.addEventListener('blur',()=>{windPaused=true;lastTime=0;cancel();});
window.addEventListener('focus',()=>{windPaused=document.hidden;lastTime=0;});
document.addEventListener('visibilitychange',()=>{windPaused=document.hidden;accumulator=0;if(document.hidden)cancel();lastTime=0;});
$('next-hole').addEventListener('click',()=>{
    const link=$('next-hole');
    const next=officialSession?null:nextHole();
    const url=new URL(next?holeURL(next):link.href,location.href);
    if(stage.classList.contains('is-expanded'))url.searchParams.set('expanded','1');
    else url.searchParams.delete('expanded');
    link.href=url.href;
});
$('cross-target').onchange=()=>{
    if(!openPlay||active()||tour||$('complete').open)return;
    const number=Number($('cross-target').value);
    if(number===openTarget.number||!holeByNumber(number))return;
    cancel();
    openTarget=openPlayTarget(course,view,number);
    labelHUDHole();
    course.pins=[openTarget.pin];
    $('pin').replaceChildren();options('pin',[[openTarget.pin.id,openTarget.pin.id]]);
    round.settings.pin={...openTarget.pin};
    const state=round.state;
    if(state.complete)state.ball=newBall(state.ball,course.ground);
    Object.assign(state,{complete:false,strokes:0,penalties:0,history:[]});
    heading=bearing(state.ball,openTarget.pin);
    trail=[];mapTrail=[];orangeTrail=false;eye=null;target=null;
    showLastShot();
    $('status').textContent='Now targeting Hole '+number+'.';
    suggestClub();updateHUD();updatePower();
};
$('face-pin').onclick=()=>{
    if(!editable()||drag||turnDrag)return;
    const stone=teeMarker(),target=stone??round.settings.pin;
    heading=bearing(round.state.ball,target);
    facePinPulse={start:performance.now(),target,stone:Boolean(stone)};
    updatePower();updateHUD();
};
$('club').onchange=$('short-shot').onchange=()=>{updateHUD();cancel();};
function holeURL(number){
    if(officialSession)return officialURL(officialSession);
    const currentTee=$('tee').value;
    const namedTee={back:'1896',middle:'rawlins',forward:'butler'}[currentTee]??currentTee;
    const tee=number===course.number?currentTee:roundTee(namedTee,number);
    const query=new URLSearchParams({hole:number,tee,windTick:round?.state.windTick??holeWindTick,build:buildId});
    if(conditionsDay)query.set('conditions',conditionsDay);
    if(!dailyPracticeDay){
        for(const [key,value] of Object.entries(windSetup({...weatherSetup,windAngle:$('wind').value,mph:$('wind-speed').value})))query.set(key,value);
        query.set('speed',$('green-speed').value);
        if(weatherPreview)query.set('weather',weatherPreview.sky);
    }
    if(number===course.number&&$('pin').value!==rotatingPracticeCup?.id)query.set('pin',$('pin').value);
    if(series)query.set('series',series.id);
    return links.player+'?'+query;
}
$('hole').onchange=()=>{
    const selected=$('tee').value,hole=holeByNumber($('hole').value);
    $('pin').replaceChildren();options('pin',createConnectedCourse(hole.number).pins.map(pin=>[pin.id,pin.id]));
    $('tee').replaceChildren();options('tee',hole.tees.map(tee=>[tee.id,tee.name+' · '+tee.yards+' yd']));
    if(hole.tees.some(tee=>tee.id===selected))$('tee').value=selected;
};
$('reset').onclick=$('replay').onclick=()=>{
    if(active()||tour||officialBusy)return;
    if(eventMode){location.href=eventPlay.againURL();return;}
    if(officialSession){startDailyPractice();return;}
    $('series-replay').hidden=$('series-new').hidden=true;$('series-card').replaceChildren();$('round-score').hidden=true;$('series-best').textContent='';
    startRound();canvas.focus({preventScroll:true});
};
$('apply').onclick=()=>{
    if(active()||tour||officialSession)return;
    if(!isCrossCountry&&Number($('hole').value)!==course.number){location.assign(holeURL(Number($('hole').value)));return;}
    startRound();canvas.focus({preventScroll:true});
};
$('choose-open-target').onclick=()=>{
    $('complete').close();updateHUD();$('cross-target').focus();
};
$('close-result').onclick=()=>{$('complete').close();updateHUD();canvas.focus({preventScroll:true});};
$('complete').addEventListener('close',()=>updateHUD());

function startDailyPractice(){
    const setup=officialSession.setup,id=String(Date.now());
    if(officialSession.kind==='ace'){location.href=new URL('course/play.html',appRoot()).href+'?hole='+officialSession.hole+'&practiceAce='+officialSession.day+'&build='+buildId;return;}
    try{sessionStorage.setItem('irish-par-series-'+id,JSON.stringify({...newSeries(id,setup,roundHoles(officialSession)),practiceDay:officialSession.day}));}
    catch{$('status').textContent='Allow browser storage to play a practice round.';return;}
    location.href=new URL('course/play.html',appRoot()).href+'?'+new URLSearchParams({hole:roundHoles(officialSession)[0],series:id,...setup,build:buildId});
}
function tidyPracticeResult(hasNext,seriesComplete){
    $('friend-share').hidden=true;
    $('result-kind').textContent='PRACTICE RESULT';$('official-result').hidden=true;$('official-board').hidden=true;$('practice-home').hidden=openPlay;
    $('choose-open-target').hidden=!openPlay;
    $('replay').hidden=seriesComplete;$('replay').textContent=openPlay?'Back to first tee':crossCountry?'Replay route':'Replay hole';
    $('next-hole').className=hasNext?'button primary':'button';if(series&&hasNext)$('next-hole').textContent='Continue to Hole '+nextHole();
    $('replay').className=hasNext?'':'primary';$('series-replay').className='primary';
    $('complete-home').textContent='Home';
}
function showScorecard(session){
    const table=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody');
    table.setAttribute('aria-label','Round scorecard');
    function addRow(parent,values,element){
        const row=document.createElement('tr');
        for(const value of values){const cell=document.createElement(element);cell.textContent=String(value);row.append(cell);}
        parent.append(row);
    }
    const holes=roundHoles(session),fullCard=session.kind==='eighteen';
    table.className='round-scorecard';
    function addSubtotal(label,section){
        const part=scorecardPart(session,section);
        const row=document.createElement('tr'),name=document.createElement('th');
        row.className='card-subtotal';name.scope='row';name.textContent=label;row.append(name);
        for(const value of [part.par,part.played?part.strokes:'—',part.played?(part.relative===0?'E':formatRelative(part.relative)):'—']){
            const cell=document.createElement('td');cell.textContent=value;row.append(cell);
        }
        body.append(row);
    }
    addRow(head,['Hole','Par','Strokes','Hole score'],'th');
    let relative=0,total=0;
    const last=session.results.at(-1);
    for(const hole of holes){
        const par=holeByNumber(hole).par,result=session.results.find(row=>row.hole===hole);
        const row=document.createElement('tr');
        for(const value of [hole,par,result?.strokes??'—']){
            const cell=document.createElement('td');cell.textContent=String(value);row.append(cell);
        }
        if(result?.penalties){
            const penalty=document.createElement('small');
            penalty.textContent='Includes '+result.penalties+(result.penalties===1?' penalty':' penalties');
            row.lastChild.append(penalty);
        }
        const score=document.createElement('td');
        if(result){
            const holeScore=result.strokes-par;
            relative+=holeScore;total+=result.strokes;
            const badge=document.createElement('span');
            badge.className='score-badge';badge.textContent=holeScore===0?'E':formatRelative(holeScore);
            badge.setAttribute('aria-label',formatRelative(holeScore)+' on Hole '+hole);
            if(result===last)row.className='latest-score';
            score.append(badge);
        }
        row.append(score);body.append(row);
        if(fullCard&&hole===9)addSubtotal('Out',holes.slice(0,9));
        if(fullCard&&hole===18)addSubtotal('In',holes.slice(9));
    }
    if(fullCard)addSubtotal('Total',holes);
    const complete=session.results.length===holes.length,badge=$('round-score');
    badge.hidden=false;badge.textContent=relative===0?'E':formatRelative(relative);
    badge.setAttribute('aria-label','Round score '+formatRelative(relative));
    $('complete-title').textContent=complete?'Round complete':last?'Through Hole '+last.hole:'Scorecard';
    if(complete)$('complete-detail').textContent=total+' strokes · Par '+roundPar(session);
    else if(last){
        const holeScore=last.strokes-holeByNumber(last.hole).par;
        $('complete-detail').textContent=(holeScore===0?'Par':formatRelative(holeScore))+' on Hole '+last.hole+' · '+last.strokes+' strokes';
    }else $('complete-detail').textContent='No holes completed';
    table.append(head,body);
    if(fullCard){
        const scroll=document.createElement('div');
        scroll.className='full-scorecard-scroll';scroll.tabIndex=0;scroll.setAttribute('role','region');
        scroll.setAttribute('aria-label','18-hole scorecard');scroll.append(table);
        $('series-card').replaceChildren(scroll);
    }else $('series-card').replaceChildren(table);
}
function showEventDialog(){
    const saved=eventData.result??eventData.last,best=eventData.best;
    $('result-kind').textContent=playOutFinished?'PERSONAL PLAY-OUT':eventPlay.preview?'UNRANKED RESULT':eventPlay.rehearsal?'REHEARSAL RESULT':'EVENT RESULT';
    const relative=round.state.strokes-course.par;
    $('complete-title').textContent=playOutFinished?(relative===-1?'Birdie':relative===0?'Par':relative===1?'Bogey':'Hole finished'):saved?.ace?'Hole in one!':'Your tee shot';
    $('complete-detail').textContent=playOutFinished?round.state.strokes+' strokes · Not ranked':eventPlay.resultLabel(saved);
    $('series-card').textContent=eventPlay.preview?'Preview only · nothing posted.':
        'Personal best: '+eventPlay.resultLabel(best)+(eventData.remaining==null?' · Unlimited attempts':' · '+eventData.remaining+' attempts left')+(eventPlay.rehearsal?' · Saved in this browser':'');
    if(eventData.event.scoringFormat==='first-shot'&&!eventPlay.preview&&eventData.tournamentShot){
        const summary=$('series-card');
        summary.replaceChildren();
        for(const label of [
            'Tournament shot: '+eventPlay.resultLabel(eventData.tournamentShot)+(!eventData.tournamentAttempt||playOutFinished?' · Unchanged':' · Recorded'),
            'Personal best: '+eventPlay.resultLabel(best),
        ]){
            const line=document.createElement('div');line.textContent=label;summary.append(line);
        }
    }else if(playOutFinished)$('series-card').textContent='TIPmas tee shot: '+eventPlay.resultLabel(saved)+' · Unchanged';
    $('practice-home').hidden=$('friend-share').hidden=$('official-result').hidden=true;
    const nextActivity=eventPlay.nextActivity();
    $('next-hole').hidden=!nextActivity;
    if(nextActivity){$('next-hole').href=nextActivity.url;$('next-hole').className='button primary';$('next-hole').textContent='Continue to Day '+nextActivity.dayNumber;}
    $('complete-home').href=eventPlay.returnURL();$('complete-home').textContent='Back to event';
    $('official-board').href=eventPlay.boardURL();$('official-board').hidden=eventPlay.preview;
    $('replay').textContent='Try again';$('replay').hidden=!eventPlay.preview&&eventData.remaining===0;
    const playOut=$('event-play-out');
    playOut.hidden=Boolean(playingOut||!eventPlay.playOut(course,officialSession));
    if(eventPlay.tipmas){
        playOut.parentElement.prepend($('next-hole'),playOut,$('replay'));
        $('replay').classList.toggle('primary',!nextActivity);
    }
    $('review-official').hidden=false;
    if(!$('complete').open)$('complete').showModal();
}
if(eventMode){
    $('event-play-out').onclick=()=>{
        if(playingOut)return;
        const bonus=eventPlay.playOut(course,officialSession);
        if(!bonus)return;
        playingOut=true;round=bonus;
        $('review-official').hidden=true;
        closeChipPicker();chipSelection='';chipNotice='';cancel();
        heading=bearing(round.state.ball,teeMarker()??practiceAim(round.state.ball,round.settings.pin));
        trail=[];mapTrail=[];orangeTrail=false;eye=null;target=null;accumulator=0;
        $('status').textContent='Play out the hole · Your TIPmas tee shot is already saved.';
        $('complete').close();
        suggestClub();updateHUD();updatePower();drawMap();
        canvas.focus({preventScroll:true});
    };
}
function showOfficialDialog(){
    if(eventMode){showEventDialog();return;}
    const completed=officialSession.status==='completed',aceMode=officialSession.kind==='ace';
    const closingHole=roundTieHole(officialSession);
    $('result-kind').textContent=completed?'OFFICIAL RESULT':'ROUND SAVED';
    $('practice-home').hidden=true;
    $('complete-home').textContent=completed?'Home':'Save and exit';
    $('replay').hidden=!completed;
    if(aceMode){
        $('complete-title').textContent='Official result';
        $('complete-detail').textContent=officialSession.ace?'Hole in one!':officialSession.outcome==='in-play'?
            (officialSession.mm/304.8).toFixed(1)+' ft to the pin':(officialSession.outcome==='water'?'Water':'Out of play')+' · Played today';
    }
    $('series-replay').hidden=$('series-new').hidden=true;$('series-best').textContent='';
    $('series-card').replaceChildren();
    if(!aceMode)showScorecard(officialSession);
    $('friend-share').hidden=!completed;
    $('friend-copy').hidden=true;
    $('friend-share-status').textContent='';
    $('official-result').hidden=!completed;
    $('official-detail').hidden=aceMode;
    $('official-detail').textContent='Hole '+closingHole+' first tee shot · Tiebreaker: '+(officialSession.tieValid?(officialSession.tieMM===0?'Hole in one':(officialSession.tieMM/304.8).toFixed(1)+' ft'):'Penalty · behind in-play results');
    $('official-name').value=officialSession.name||read('springhaven-player-name')||'';
    const eligible=!aceMode||officialSession.outcome==='in-play',posted=Boolean(officialSession.name);
    $('publish-official').hidden=!eligible||posted;$('official-name-label').hidden=!eligible||posted;
    $('official-board').hidden=!completed;
    $('next-hole').className='button primary';$('replay').className='';
    $('publish-official').disabled=Boolean(officialSession.name);$('official-name').disabled=Boolean(officialSession.name);
    $('official-post-status').textContent=officialSession.name?'Added to '+(location.hostname.endsWith('.github.io')||location.protocol==='file:'?'this browser’s preview leaderboard.':'today’s leaderboard.'):eligible?'Your official result is saved. Add a name to appear on the leaderboard.':'Result saved · Streak kept.';
    $('official-board').href=new URL('?board='+mode+'&build='+buildId+'#leaderboards',appRoot()).href;
    $('next-hole').hidden=completed;$('next-hole').href=officialURL(officialSession);$('next-hole').textContent='Continue to Hole '+officialSession.hole;
    $('replay').textContent='Play again for practice';$('review-official').hidden=false;
    if(!$('complete').open)$('complete').showModal();
}
async function finishOfficialShot(){
    if(officialBusy||!pendingShot)return;
    officialBusy=true;$('retry-official').hidden=true;$('status').textContent='Saving your official shot…';updateHUD();
    try{
        const shot=pendingShot,preShot=officialSession.state;
        const update=eventMode?await eventPlay.finish(officialSession,shot):null;
        if(update)eventData={...eventData,...update};
        const next=update?.session??await submitOfficialShot(officialSession,shot);officialSession=next;pendingShot=null;
        try{localStorage.removeItem(pendingKey());}catch{}
        activityPreview?.advertiseDaily(mode);
        const history=next.hole===course.number?next.state.history:round.state.history;
        showLastShot(history.at(-1),history.length,true);
        if(next.hole!==course.number||next.status==='completed'){
            const scored=next.kind==='ace'?(next.ace?{strokes:1,penalties:0}:null):next.results.at(-1);
            round.state.complete=true;showOfficialDialog();
            if(scored&&classifyScore({par:course.par,...scored})&&!eventPlay?.practice){
                // An accepted retry after a reload can advance to the next hole without local shot history.
                const last=history.at(-1)??{from:preShot.ball,outcome:'holed',metrics:{club:shot.club}};
                awardAchievement(last,scored.strokes,scored.penalties,eventPlay?.preview?'practice':next.kind,next.day);
            }
            $('status').textContent=eventMode?(eventPlay.preview?'Preview shot complete.':'Event shot saved.'):next.status==='completed'?(next.kind==='ace'?'Official shot complete · Streak kept.':'Official round complete · Streak kept.'):'Hole complete · Saved. Continue when ready.';
        }else{
            round=restoreCompetitionRound(next,standalone?course:undefined);heading=bearing(round.state.ball,teeMarker()??practiceAim(round.state.ball,round.settings.pin));
            trail=[];eye=null;target=null;suggestClub();$('status').textContent='Official shot saved. Ready for your next shot.';
        }
    }catch(error){$('status').textContent=error.message+' Retry saving before continuing.';$('retry-official').hidden=false;}
    finally{officialBusy=false;updateHUD();updatePower();drawMap();}
}
$('share-challenge').onclick=async()=>{
    if(officialSession?.status!=='completed')return;
    const message=challengeShare(officialSession,appRoot());
    if(!message)return;
    // Messages can drop the caption when the URL is supplied separately.
    const shareData={text:message};
    const status=$('friend-share-status'),manual=$('friend-copy');
    status.textContent='';manual.hidden=true;
    try{
        if(navigator.share&&(!navigator.canShare||navigator.canShare(shareData))){
            await navigator.share(shareData);
            return;
        }
    }catch(error){if(error.name==='AbortError')return;}
    try{
        await navigator.clipboard.writeText(message);
        status.textContent='Challenge invitation copied.';
    }catch{
        const text=$('friend-copy-text');
        text.value=message;
        manual.hidden=false;
        text.focus();
        text.select();
    }
};
$('retry-official').onclick=finishOfficialShot;$('review-official').onclick=showOfficialDialog;
$('official-name-limit').textContent='Up to '+displayNameLimit+' characters.';
$('official-name').addEventListener('paste',event=>{
    const pasted=event.clipboardData?.getData('text/plain');
    if(!pasted)return;
    const line=singleLineName(pasted);
    if(line===pasted)return;
    event.preventDefault();
    const input=event.currentTarget;
    input.setRangeText(line,input.selectionStart,input.selectionEnd,'end');
});
$('publish-official').onclick=async()=>{
    $('publish-official').disabled=true;
    try{officialSession=await publishThree(officialSession,$('official-name').value);write('springhaven-player-name',officialSession.name);showOfficialDialog();}
    catch(error){$('official-post-status').textContent=error.message;$('publish-official').disabled=false;}
};

canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();cancelAnimationFrame(animationId);cancel();
    $('render-error').hidden=false;$('render-error').textContent='3D graphics paused. Reload this page to restart the hole.';
});
try{
    renderer=createRenderer(canvas,course,atlas,view,dailyWeather,{flagBrand:eventPlay?.tipmas?'tipmas':standalone?'tip':'springhaven'});
    startRound();
    // Native fullscreen ends at document navigation. Carry the expanded viewport into the next hole.
    if(requested.get('expanded')==='1'){
        setExpanded(true);
        const url=new URL(location.href);
        url.searchParams.delete('expanded');
        history.replaceState(history.state,'',url.href);
    }
    if(!officialSession&&!series&&!practiceAceDay&&!isCrossCountry&&requested.get('overview')==='1'){
        startCourseOverview();
    }
    if(officialSession){
        $('reset').onclick=()=>{if(!active()&&!officialBusy)location.href=eventMode?eventPlay.returnURL():appRoot().href;};
        if(officialSession.status==='completed'){
            showOfficialDialog();
            if(eventMode&&!eventPlay.preview&&officialSession.ace&&!aceCards.hasAttempt(eventPlay.attempt))
                awardAchievement(officialSession.state.history.at(-1),1,0,'ace',officialSession.day);
        }else if(pendingShot)finishOfficialShot();
    }
    if(demoAce||demoAchievement){
        const tee=course.tees.find(item=>item.id===$('tee').value)??course.tees[0];
        const pin=round.settings.pin, teeGap=Math.hypot(tee.x-pin.x,tee.z-pin.z);
        const scale=demoAchievement&&teeGap>0?127*.9144/teeGap:1;
        const shot={from:{x:pin.x+(tee.x-pin.x)*scale,z:pin.z+(tee.z-pin.z)*scale},outcome:'holed',metrics:{club:'7 Iron',wind:round.settings.wind}};
        const card=achievementCardData({last:shot,strokes:demoAchievement==='eagle'?3:demoAchievement==='albatross'?2:1,penalties:0,pin:round.settings.pin,hole:course.number,
            par:course.par,mode:'practice',day:dayKey(),wind:round.settings.wind,event:'Sample '+(demoAchievement??'ace')+' card'});
        if(card)aceCards.award({...card,demo:true},captureAceArt());
    }
    animationId=requestAnimationFrame(frame);
}catch(error){
    $('render-error').hidden=false;$('render-error').textContent=error.message;
    $('stage').hidden=true;$('status').textContent='Course graphics could not start.';
}

let availableBuild;
async function checkBuild(){
    try{
        const response=await fetch(new URL('./release.json',document.baseURI),{cache:'no-store'});
        if(!response.ok)return;
        const release=await response.json();
        if(typeof release.buildId!=='string'||release.buildId===buildId)return;
        availableBuild=release.buildId;$('update-notice').hidden=false;
        $('reload-build').disabled=active();
    }catch{/* Local/offline play remains available without a release manifest. */}
}
$('reload-build').onclick=()=>{
    if(active()||!availableBuild)return;
    const url=new URL(location.href);url.searchParams.set('build',availableBuild);url.searchParams.set('tee',$('tee').value);
    location.replace(url.href);
};
window.addEventListener('focus',checkBuild);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkBuild();});
checkBuild();
