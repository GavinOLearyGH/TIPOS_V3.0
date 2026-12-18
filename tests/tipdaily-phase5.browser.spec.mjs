import {test,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {dayKey,newCompetition,restoreCompetitionRound,applyCompetitionShot} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/core/competition.mjs';
import {createConnectedCourse} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/course/connected-view.mjs';
import {newBall} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/core/physics.mjs';
const base='2c2fee482d867c1596b3712d8f5fc1a3de696299',build='0.3.0-8fab16d21f',home='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/',day=dayKey();
const weather={day,sky:'clear',temperature:61,mph:7,gust:12,from:225,recentPrecipMm:0,source:'NWS'};
const sizes=[[320,568],[375,667],[390,844],[430,932],[390,600],[667,375]];
const paths=['daily-challenge/course/play.html','daily-challenge/course/range.html','daily-challenge/course/releases/'+build+'/course/play.html','daily-challenge/course/releases/'+build+'/course/range.html'];
const legacyHTML=Object.fromEntries(paths.map(path=>[path,execFileSync('git',['show',base+':'+path],{encoding:'utf8'})]));
const key=kind=>'irish-par-'+kind+':'+day,pendingKey=kind=>'irish-par-'+kind+'-pending:'+day;
const gameURL=(session,alias=false)=>home+(alias?'course/play.html':'course/releases/'+build+'/course/play.html')+'?'+new URLSearchParams({theme:'springhaven',hole:String(session.hole),...(session.kind==='ace'?{ace:day}:{official:day,mode:session.kind})});
const practiceURL=extra=>home+'course/play.html?'+new URLSearchParams({...Object.fromEntries(new URLSearchParams('theme=springhaven&hole=6&mph=7&windAngle=225&speed=1&weather=clear')),...Object.fromEntries(new URLSearchParams(extra))});
const rangeURL=(pinned=false)=>home+(pinned?'course/releases/'+build+'/course/range.html':'course/range.html')+'?theme=springhaven';
const fresh=kind=>newCompetition(day,build,'phase5-qa-'+kind,kind,weather);
async function setup(browser,request,{legacy=false,desktop=false,width=320,height=568,seed={},fallback=false}={}){
 const c=await browser.newContext({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop,deviceScaleFactor:1,serviceWorkers:'block'});
 await c.addInitScript(()=>sessionStorage.setItem('tipdaily-pages-layout:v1','desktop'));
 const forbidden=[],errors=[];let closing=false;
 await c.addInitScript(({seed,fallback})=>{
  localStorage.setItem('irish-par-hub-guide','true');localStorage.setItem('irish-par-home-install-dismissed','true');
  for(const [k,v] of Object.entries(seed))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));
  if(fallback)Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false});
 },{seed,fallback});
 await c.route('**/*',async route=>{
  try{
   const req=route.request(),url=new URL(req.url());
   if(req.method()!=='GET'){forbidden.push(req.method()+' '+url.href);return await route.abort();}
   if(url.hostname==='raw.githubusercontent.com'&&url.pathname.startsWith('/GavinOLearyGH/TIPOS_V3.0/springhaven-weather/'))return await route.fulfill({status:200,json:weather});
   if(url.origin!==new URL(home).origin||!url.pathname.startsWith('/TIPOS_V3.0/'))return await route.abort();
   if(url.pathname.includes('/api/')){forbidden.push(url.href);return await route.abort();}
   const path=url.pathname.slice('/TIPOS_V3.0/'.length),file=path.endsWith('/')?path+'index.html':path;
   if(legacy&&legacyHTML[file])return await route.fulfill({status:200,contentType:'text/html',body:legacyHTML[file]});
   return await route.fulfill({response:await request.get('http://127.0.0.1:4173/'+path+url.search)});
  }catch(e){if(!closing)throw e}
 });
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 return {p,c,forbidden,errors,close:async()=>{closing=true;await c.close();}};
}
const ready=async(p,range=false)=>{
 await expect(p.locator('#ball-ring')).toBeVisible({timeout:55000});
 await expect(p.locator(range?'#range-club':'#club')).toBeEnabled();
 await expect(p.locator(range?'#range-render-error':'#render-error')).toBeHidden();
 if(range)await expect(p.locator('#range-change-conditions')).toBeEnabled({timeout:30000});
};
const measure=async(p,range=false)=>p.evaluate(range=>{
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,right:r.right};};
 const els=Object.fromEntries(['header','#scene','.stage','.hud-status','.hud-tip','.power-rail','.map','.view-tools','.shot-controls','#expand-course','#ball-ring'].map(s=>[s,rect(document.querySelector(s))]));
 const controls=[...document.querySelectorAll('.game-hud button,.game-hud select,#expand-course')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>({id:e.id,...rect(e)}));
 const ball=els['#ball-ring'],cx=ball.x+ball.w/2,cy=ball.y+ball.h/2;
 return {els,controls,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,ballTarget:document.elementFromPoint(cx,cy)?.id,range};
},range);
const noOverlap=async(p,range)=>{
 const m=await measure(p,range),stage=m.els['.stage'];
 expect(m.scroll).toBeLessThanOrEqual(m.client+1);
 for(const b of m.controls){
  expect(b.x,b.id+' left').toBeGreaterThanOrEqual(stage.x-1);
  expect(b.right,b.id+' right').toBeLessThanOrEqual(stage.right+1);
  expect(b.y,b.id+' top').toBeGreaterThanOrEqual(stage.y-1);
  expect(b.bottom,b.id+' bottom').toBeLessThanOrEqual(stage.bottom+1);
  expect(b.h,b.id+' touch target').toBeGreaterThanOrEqual(43);
 }
 for(let i=0;i<m.controls.length;i++)for(let j=i+1;j<m.controls.length;j++){
  const a=m.controls[i],b=m.controls[j],overlap=Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1;
  expect(overlap,a.id+' overlaps '+b.id).toBe(false);
 }
 expect(m.ballTarget,'ball and gesture lane remain interactive').toBe('scene');
 const hud=m.els['.hud-status'],expand=m.els['#expand-course'];
 expect(hud.right).toBeLessThanOrEqual(expand.x+1);
 const overflowing=await p.locator('.hud-status').evaluate(e=>e.scrollWidth-e.clientWidth);
 expect(overflowing,'HUD status text fits').toBeLessThanOrEqual(1);
 return m;
};
async function screenshot(p,info,label){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:info.outputPath(label+'.png'),animations:'disabled'});}
async function enterFullscreen(p,range,info,label){
 await p.locator('#expand-course').click();await expect(p.locator('.stage')).toHaveClass(/is-expanded/);
 await expect(p.locator('#expand-course')).toHaveAttribute('aria-pressed','true');
 const m=await noOverlap(p,range);
 expect(Math.abs(m.els['#scene'].h-(await p.evaluate(()=>innerHeight)))).toBeLessThanOrEqual(3);
 await screenshot(p,info,label);
 await p.locator('#expand-course').click();await expect(p.locator('.stage')).not.toHaveClass(/is-expanded/);
 await expect(p.locator('#expand-course')).toHaveAttribute('aria-pressed','false');
}
const layouts=[...['ace','three','nine','eighteen'].map(kind=>({label:kind,group:'challenge',url:gameURL(fresh(kind)),seed:{[key(kind)]:fresh(kind)}})),
 {label:'hole',group:'practice',url:practiceURL('')},{label:'range',group:'practice',url:rangeURL(),range:true},
 {label:'cross',group:'practice',url:practiceURL('cross=route&from=1&tee=rawlins&green=2')},
 {label:'open',group:'practice',url:practiceURL('cross=open')}];
for(const spec of layouts){
 test('layout '+spec.group+' '+spec.label+' at six sizes',async({browser,request},info)=>{
  const old=await setup(browser,request,{legacy:true,seed:spec.seed}),now=await setup(browser,request,{seed:spec.seed,fallback:spec.label==='range'});
  try{
   await Promise.all([old.p.goto(spec.url),now.p.goto(spec.url)]);
   await Promise.all([ready(old.p,spec.range),ready(now.p,spec.range)]);
   await expect(now.p.locator('.tipdaily-game-identity')).toBeVisible();
   await expect(now.p.locator('.tipdaily-game-identity')).toContainText('TIPDaily');
   await expect(now.p.locator('.tip-app-header')).toHaveCount(0);
   for(const [width,height] of sizes){
    await Promise.all([old.p.setViewportSize({width,height}),now.p.setViewportSize({width,height})]);
    await Promise.all([old.p.evaluate(()=>window.scrollTo(0,0)),now.p.evaluate(()=>window.scrollTo(0,0))]);
    await screenshot(old.p,info,spec.label+'-'+width+'x'+height+'-before');
    await screenshot(now.p,info,spec.label+'-'+width+'x'+height+'-after');
    const before=await measure(old.p,spec.range),after=await noOverlap(now.p,spec.range);
    console.log(spec.label,width,height,'canvas before/after',before.els['#scene'],after.els['#scene']);
    expect(after.els.header.h,'one compact row with accessible navigation').toBeLessThanOrEqual(49);
    if(width<=430){
     expect(after.els['#scene'].h,'more playable canvas').toBeGreaterThanOrEqual(before.els['#scene'].h-1);
     expect(after.els['#scene'].y,'compact pre-canvas stack').toBeLessThanOrEqual(before.els['#scene'].y+1);
    }
    if(['ace','range'].includes(spec.label))await enterFullscreen(now.p,spec.range,info,spec.label+'-'+width+'x'+height+'-fullscreen');
   }
   if(!spec.range){
    await expect(now.p.locator('#instructions')).not.toBeVisible();
    await now.p.locator('.tipdaily-game-help-toggle').click();await expect(now.p.locator('#instructions')).toBeVisible();
    await now.p.locator('.tipdaily-game-help-toggle').click();await expect(now.p.locator('#instructions')).not.toBeVisible();
    await expect(now.p.locator('#game-home')).toHaveAttribute('href',/daily-challenge/);
    await expect(now.p.locator('#course-home')).toBeVisible();
   }else{
    await now.p.locator('#range-help summary').click();await expect(now.p.locator('#range-instructions')).toBeVisible();
    await now.p.locator('#range-change-conditions').click();await expect(now.p.locator('#range-settings')).toBeVisible();
    await now.p.locator('#range-settings button[type=submit]').click();await expect(now.p.locator('#range-settings')).not.toBeVisible();
   }
   expect(old.forbidden).toEqual([]);expect(now.forbidden).toEqual([]);
  }finally{await old.close();await now.close();}
 });
}
function positioned(surface,min,max){
 const session=fresh('nine'),{pin}=restoreCompetitionRound(session).settings,course=createConnectedCourse(session.hole);
 for(let d=min;d<=max;d+=2)for(let a=0;a<Math.PI*2;a+=Math.PI/18){
  const x=pin.x+Math.cos(a)*d,z=pin.z+Math.sin(a)*d;
  if(course.surface(x,z)!==surface)continue;
  session.state.ball=newBall({x,z},course.ground);session.state.teed=false;session.state.strokes=1;
  return session;
 }
 throw Error('No '+surface+' fixture');
}
const shotCases=[
 ['tee','tee',0,0,'Driver',1.10,null],['fairway','fairway',65,145,'8 Iron',.8,null],
 ['rough','rough',40,110,'PW',.6,null],['bunker','sand',7,60,'SW',.6,null],
 ['chip-spin','fairway',10,38,'SW',.65,'chip-spin'],['chip-sit','fairway',10,38,'SW',.65,'chip-sit'],
 ['chip-roll','fairway',10,38,'SW',.65,'chip-roll'],['putt','green',.13,.13,'Putter',.08,null]];
for(const [label,surface,min,max,club,power,shotType] of shotCases){
 test('replay exact '+label+' gameplay input in approved and new interface',async({browser,request},info)=>{
  const before=surface==='tee'?fresh('nine'):positioned(surface,min,max),pin=restoreCompetitionRound(before).settings.pin;
  if(label==='putt'){before.state.ball=newBall({x:pin.x-.13,z:pin.z},createConnectedCourse(before.hole).ground);}
  const ball=before.state.ball,shot={hole:before.hole,club,power,heading:Math.atan2(pin.z-ball.z,pin.x-ball.x),position:0,releaseTick:before.state.windTick,...(shotType?{shotType}:{})};
  const expected=applyCompetitionShot(before,shot);
  const seeded={[key('nine')]:before,[pendingKey('nine')]:{id:before.id,revision:before.revision,shot}};
  const records=[];
  for(const legacy of [true,false]){
   const {p,forbidden,close}=await setup(browser,request,{legacy,seed:seeded,width:390,height:844});
   try{
    await p.goto(gameURL(before));
    await expect.poll(()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.revision,key('nine')),{timeout:65000}).toBe(expected.revision);
    await expect.poll(()=>p.evaluate(k=>localStorage.getItem(k),pendingKey('nine')),{timeout:20000}).toBeNull();
    const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key('nine'));
    expect(saved.shots).toEqual(expected.shots);expect(saved.results).toEqual(expected.results);expect(saved.hole).toBe(expected.hole);expect(saved.status).toBe(expected.status);
    records.push(saved);
    await screenshot(p,info,'replay-'+label+'-'+(legacy?'before':'after'));
    expect(forbidden).toEqual([]);
   }finally{await close()}
  }
  // Same browser runtime, same normalized input: exact persisted score, replay and physics state.
  expect(records[1]).toEqual(records[0]);
 });
}
async function touchPull(p,c,{power=.35,overdrive=false,putt=false}={}){
 await p.locator('#ball-ring').waitFor({state:'visible',timeout:50000});
 const b=await p.locator('#ball-ring').boundingBox(),scene=await p.locator('#scene').boundingBox();
 const x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2);
 const viewport=await p.evaluate(()=>visualViewport.height);
 let travel=Math.min(200,Math.max(110,viewport-y-20));
 if(await p.locator('.stage.is-expanded').count())travel=Math.min(travel,Math.max(24,scene.y+scene.height-y-20));
 const available=Math.min(scene.y+scene.height,viewport)-y-8;
 if(overdrive&&available>=50)travel=Math.min(travel,available-26);
 const dy=overdrive?travel+25:travel*(putt?power:.42*power/.8);
 const cdp=await c.newCDPSession(p);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.floor(y+dy)}]});
 if(overdrive)await expect(p.locator('#power-label')).toContainText(/10[1-9]%|1[1-9][0-9]%/);
 else await expect(p.locator('#power-label')).not.toHaveText('0%');
 if(!putt)await expect(p.locator('#strike-panel')).toBeVisible();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
}
test('gesture tee Overdrive, Face Pin, flyover and Patchman real touch shot',async({browser,request},info)=>{
 const {p,c,close,forbidden}=await setup(browser,request,{width:390,height:844,fallback:true});
 try{
  await p.goto(practiceURL('hole=1'));await ready(p);
  await p.locator('#face-pin').click();await p.locator('#flyover').click();await p.locator('#flyover').click();
  await expect(p.locator('#club')).toBeEnabled();await p.locator('#club').selectOption('Driver');
  await p.locator('#expand-course').click();await expect(p.locator('.stage')).toHaveClass(/is-expanded/);
  await touchPull(p,c,{overdrive:true});
  await expect(p.locator('#last-shot-toggle')).toBeVisible({timeout:85000});await p.locator('#last-shot-toggle').click();
  await expect(p.locator('#shot-summary')).toBeVisible();await expect(p.locator('#shot-total')).not.toHaveText('—');
  await screenshot(p,info,'overdrive-patchman');expect(forbidden).toEqual([]);
 }finally{await close();}
});
test('gesture green view and putting plus chip selector real controls',async({browser,request},info)=>{
 const {p,c,close,forbidden}=await setup(browser,request,{width:375,height:667,seed:{[key('nine')]:positioned('fairway',10,38)}});
 try{
  await p.goto(gameURL(positioned('fairway',10,38)));await ready(p);
  await p.locator('#club').selectOption('SW');await expect(p.locator('#chip-shot-toggle')).toBeVisible();
  await p.locator('#chip-shot-toggle').click();await expect(p.locator('#chip-shot-picker')).toBeVisible();
  for(const type of ['chip-spin','chip-sit','chip-roll']){
   await p.locator('[data-chip-type="'+type+'"]').click();await expect(p.locator('#chip-shot-current')).toContainText(/Chip/);
   await p.locator('#chip-shot-toggle').click();
  }
  await p.locator('[data-chip-type=""]').click();
  await p.goto(practiceURL('flagPreview=putt'));await ready(p);await p.locator('#club').selectOption('Putter');
  await p.locator('#flyover').click();await expect(p.locator('#putt-readout')).toBeVisible({timeout:20000});
  await screenshot(p,info,'green-view');await p.locator('#flyover').click();await expect(p.locator('#club')).toBeEnabled();
  await touchPull(p,c,{power:.35,putt:true});
  await expect(p.locator('#last-shot-toggle')).toBeVisible({timeout:65000});
  expect(forbidden).toEqual([]);
 }finally{await close();}
});
test('gesture range target, lie, club and Patchman real touch shot',async({browser,request},info)=>{
 const {p,c,close,forbidden}=await setup(browser,request,{width:430,height:932});
 try{
  await p.goto(rangeURL(true));await ready(p,true);await expect(p.locator('#range-target')).toBeEnabled();
  await p.locator('#range-target').selectOption({index:1});
  await p.locator('#range-lie').selectOption({index:1});
  await p.locator('#range-club').selectOption('7 Iron');await p.locator('#range-face-target').click();
  await touchPull(p,c,{power:.6});
  await expect(p.locator('#last-shot-toggle')).toBeVisible({timeout:85000});await p.locator('#last-shot-toggle').click();
  await expect(p.locator('#shot-summary')).toBeVisible();await expect(p.locator('#range-total')).not.toHaveText('—');
  await screenshot(p,info,'range-patchman');expect(forbidden).toEqual([]);
 }finally{await close()}
});
for(const [width,height] of [[768,1024],[1363,936]])test('desktop exact legacy gameplay geometry '+width+'x'+height,async({browser,request},info)=>{
 for(const range of [false,true]){
  const measurements=[];
  for(const legacy of [true,false]){
   const {p,close,forbidden}=await setup(browser,request,{legacy,desktop:true,width,height});
   try{
    await p.goto(range?rangeURL():practiceURL(''));await ready(p,range);
    await expect(p.locator('.tipdaily-game-identity')).toHaveCount(0);
    const shape=await p.evaluate(range=>Object.fromEntries(['header','#scene','.hud-status','.power-rail','.map','.view-tools','.shot-controls',range?'#range-club':'#club'].map(s=>{
     const e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,[r.x+scrollX,r.y+scrollY,r.width,r.height,c.fontSize,c.backgroundColor,c.color,c.borderRadius]]
    })),range);
    measurements.push(shape);await screenshot(p,info,(range?'range':'course')+'-'+(legacy?'before':'after'));expect(forbidden).toEqual([]);
   }finally{await close()}
  }
  expect(measurements[1]).toEqual(measurements[0]);
 }
});
