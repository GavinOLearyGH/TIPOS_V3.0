import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dayKey} from '../daily-challenge/course/releases/0.3.0-8fab16d21f/core/competition.mjs';
const base='54f787a03fb3e8065048b51cd077a85e04d5d2a9',build='0.3.0-8fab16d21f',home='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
const day=dayKey(),weather={day,sky:'clear',temperature:61,mph:7,gust:12,from:225,recentPrecipMm:0,source:'NWS'};
const pinData=JSON.parse(readFileSync('daily-challenge/pin-review/data.json','utf8'));
const pins=Object.fromEntries(pinData.holes.map(h=>{const p=h.candidates[0];return [h.number,{id:p.id,label:p.label,x:p.x,z:p.z}]}));
const pinSheet={day,id:'springhaven-pins-v1:'+day,pins};
const selectionPaths=["daily-challenge/course/index.html","daily-challenge/course/cross-country.html","daily-challenge/course/range.html","daily-challenge/course/play.html","daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.html"];
const baseline=Object.fromEntries(selectionPaths.map(path=>[path,execFileSync('git',['show',base+':'+path],{encoding:'utf8'})]));
async function install(context,request,{legacy=false}={}){
 const forbidden=[];
 let closing=false;
 await context.addInitScript(()=>{localStorage.setItem('irish-par-hub-guide','true');localStorage.setItem('irish-par-home-install-dismissed','true');});
 await context.route('**/*',async route=>{
  try{
  const url=new URL(route.request().url()),method=route.request().method();
  if(method!=='GET'){forbidden.push(method+' '+url.href);return await route.abort();}
  if(url.hostname==='raw.githubusercontent.com'&&url.pathname.startsWith('/GavinOLearyGH/TIPOS_V3.0/springhaven-weather/')){
   return await route.fulfill({status:200,json:url.pathname.includes('/pins/')?pinSheet:weather});
  }
  if(url.origin!=='https://gavinolearygh.github.io'||!url.pathname.startsWith('/TIPOS_V3.0/'))return await route.abort();
  const path=url.pathname.slice('/TIPOS_V3.0/'.length),key=path.endsWith('/')?path+'index.html':path;
  if(url.pathname.includes('/api/')){forbidden.push(url.href);return await route.abort();}
  if(legacy&&baseline[key])return await route.fulfill({status:200,contentType:'text/html',body:baseline[key]});
  const response=await request.get('http://127.0.0.1:4173/'+path+url.search);
  return await route.fulfill({response});
  }catch(error){if(!closing)throw error;}
 });
 return {forbidden,close:async()=>{closing=true;await context.close();}};
}
async function create(browser,request,width,height,legacy=false,desktop=false){
 const context=await browser.newContext({viewport:{width,height},isMobile:!desktop,hasTouch:!desktop,deviceScaleFactor:1,serviceWorkers:'block'});
 await context.addInitScript(()=>sessionStorage.setItem('tipdaily-pages-layout:v1','desktop'));
 const {forbidden,close}=await install(context,request,{legacy});
 const page=await context.newPage();
 return {context,page,forbidden,close};
}
const readyHome=async p=>{
 await expect(p.locator('#build-version')).toContainText(build);
 await expect(p.locator('#conditions-summary')).not.toContainText(/Loading/);
 await expect(p.locator('#winners-list')).toHaveAttribute('aria-busy','false');
};
const readyCourse=async p=>{
 await expect(p.locator('#status')).toContainText('Ready. Pull back',{timeout:45000});
 await expect(p.locator('#stage')).toBeVisible();
 await expect(p.locator('#render-error')).toBeHidden();
 await expect(p.locator('#club')).toBeEnabled();
 await expect(p.locator('#ball-ring')).toBeVisible({timeout:20000});
};
const noOverflow=async p=>expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await p.evaluate(()=>document.documentElement.clientWidth)+1);
const target=async locator=>expect((await locator.boundingBox()).height).toBeGreaterThanOrEqual(48);
const saved=async(p,kind)=>p.evaluate(({kind,day})=>JSON.parse(localStorage.getItem('irish-par-'+kind+':'+day)),{kind,day});
const challengeKinds=[['ace',1],['three',3],['nine',9],['eighteen',18]];
const sizes=[[320,568],[375,667],[390,844],[430,932],[390,600],[667,375]];
for(const [index,[width,height]] of sizes.entries()){
 test('mobile entry and practice selection '+width+'x'+height,async({browser,request},info)=>{
  const {context,page:p,forbidden,close}=await create(browser,request,width,height);
  try{
   await p.goto(home);await readyHome(p);
   // All official start buttons remain the approved Phase 2 controls. Exercise a real
   // engine launch in every viewport with every mode represented across the suite.
   const [kind,count]=challengeKinds[index%4];
   await p.locator('#play-'+kind).click();
   await readyCourse(p);
   await expect(p.locator('#series-status')).toContainText('Official');
   await expect(p.locator('#round-settings')).toBeHidden();
   const first=await saved(p,kind);
   expect(first.kind).toBe(kind);expect(first.status).toBe('in-progress');expect(first.revision).toBe(0);
   expect(first.setup.weather).toEqual(weather);expect(first.setup.pinSheet).toEqual(pinSheet);
   if(count!==1)expect(first.holes).toHaveLength(count);
   await expect(p.locator('#official-name')).toBeHidden();
   expect(new URL(p.url()).searchParams.get('hole')).toBe(String(first.hole));
   await p.screenshot({path:info.outputPath('official-game-ready.png')});
   await p.locator('#game-home').click();await readyHome(p);
   await expect(p.locator('#play-'+kind)).toContainText(/Resume/);
   await p.locator('#play-'+kind).click();await readyCourse(p);
   expect(await saved(p,kind)).toEqual(first);
   await p.locator('#game-home').click();await readyHome(p);
   // Choose a Hole: all 18 original cards, native selectors, and compact start.
   await p.locator('#practice-selection').click();
   await expect(p.locator('#holes .hole-card')).toHaveCount(18,{timeout:30000});
   await expect(p.locator('#practice-summary')).toContainText('7 mph');
   await expect(p.locator('.tipdaily-mobile-header')).toBeVisible();
   expect(Math.abs((await p.locator('.tip-app-header__row').boundingBox()).height-64)).toBeLessThanOrEqual(1);
   await p.getByRole('button',{name:'Explore TIP products'}).click();
   await expect(p.getByRole('navigation',{name:'TIP products'})).toBeVisible();
   await p.getByRole('button',{name:'Close product navigation'}).click();
   await expect(p.getByRole('navigation',{name:'TIP products'})).toBeHidden();
   await expect(p.locator('#tipdaily-hole-jump option')).toHaveCount(19);
   await expect(p.locator('#practice-overview')).toBeVisible();
   await target(p.locator('#tipdaily-hole-jump'));
   await p.screenshot({path:info.outputPath('choose-hole.png')});
   await p.locator('#practice-settings summary').click();
   await p.locator('#practice-condition-mode').selectOption('custom');
   await expect(p.locator('#practice-custom-conditions')).toBeVisible();
   await p.locator('#practice-weather').selectOption('rain');
   await p.locator('#practice-mph').fill('9');
   await p.locator('#practice-wind').selectOption('225');
   await p.locator('#practice-speed').selectOption('1.24');
   await expect(p.locator('#practice-summary')).toContainText('Custom');
   await p.screenshot({path:info.outputPath('custom-conditions.png')});
   await p.locator('#practice-settings summary').click();
   await p.locator('#tipdaily-hole-jump').selectOption('hole-title-6');
   const card=p.locator('.hole-card').filter({has:p.locator('#hole-title-6')});
   await expect(card).toBeInViewport();
   const tee=card.locator('.practice-tee'),pin=card.locator('.practice-pin'),play=card.locator('.play-hole');
   await tee.selectOption({index:1});await pin.selectOption({index:1});
   const custom=new URL(await play.getAttribute('href'));
   expect(custom.searchParams.get('hole')).toBe('6');expect(custom.searchParams.get('tee')).toBe(await tee.inputValue());
   expect(custom.searchParams.get('pin')).toBe(await pin.inputValue());
   expect(custom.searchParams.get('mph')).toBe('9');expect(custom.searchParams.get('weather')).toBe('rain');expect(custom.searchParams.get('speed')).toBe('1.24');
   await target(tee);await target(pin);await target(play);await noOverflow(p);
   await p.screenshot({path:info.outputPath('hole-6-card.png')});
   // Half the devices exercise custom launch; the others verify the default daily cup and full daily snapshot.
   if(index%2===1){
    await p.locator('#practice-settings summary').click();await p.locator('#practice-condition-mode').selectOption('today');
    await p.locator('#practice-settings summary').click();
    await pin.selectOption('');const href=new URL(await play.getAttribute('href'));
    expect(href.searchParams.get('conditions')).toBe(day);expect(href.searchParams.has('pin')).toBe(false);expect(href.searchParams.has('mph')).toBe(false);
   }
   await play.click();await readyCourse(p);await expect(p.locator('#series-status')).toContainText('Practice');
   expect(new URL(p.url()).searchParams.get('hole')).toBe('6');
   await expect(p.locator('#series-status')).toContainText('Hole 6');
   expect(await saved(p,kind)).toEqual(first);
   await p.locator('#course-home').click();await expect(p.locator('#holes .hole-card')).toHaveCount(18);
   await p.locator('#daily-home').click();await readyHome(p);
   // Cross Country opens existing Open Play. Preserve the actual target selection in-game.
   await p.locator('#practice-cross-country').click();
   await expect(p.locator('.tipdaily-mobile-header')).toBeVisible();
   await expect(p.locator('#open-play-title')).toHaveText('Open Play');await target(p.locator('#play-open'));await noOverflow(p);
   await p.screenshot({path:info.outputPath('cross-country.png')});
   await p.locator('#practice-home').click();await expect(p.locator('#holes .hole-card')).toHaveCount(18);
   await p.locator('#daily-home').click();await readyHome(p);
   await p.locator('#practice-cross-country').click();await p.locator('#play-open').click();await readyCourse(p);
   await expect(p.locator('#series-status')).toHaveText('Practice · Open Play');
   await expect(p.locator('#cross-target')).toBeVisible();
   await p.locator('#cross-target').selectOption('6');await expect(p.locator('#cross-target')).toHaveValue('6');
   expect(await saved(p,kind)).toEqual(first);
   await p.locator('#game-home').click();await readyHome(p);
   // Range enters directly, uses the existing controls, and changes/restores weather without an official write.
   await p.locator('.practice-options a[href="./course/range.html"]').click();
   await expect(p.locator('#range-change-conditions')).toBeEnabled({timeout:45000});
   await expect(p.locator('#range-render-error')).toBeHidden();
   await expect(p.locator('#range-stage')).toBeVisible();
   await expect(p.locator('#range-target')).toBeEnabled();await p.locator('#range-target').selectOption({index:1});
   await p.locator('#range-club').selectOption('Driver');await p.locator('#range-lie').selectOption('Tee');
   await p.locator('#range-change-conditions').click();await expect(p.locator('#range-settings')).toBeVisible();
   await target(p.locator('#range-wind-speed'));await target(p.locator('#range-settings form button'));
   await p.locator('#range-wind-speed').fill('12');await p.locator('#range-sky').selectOption('rain');
   await p.screenshot({path:info.outputPath('range-settings.png')});
   await p.locator('#range-settings form button').click();await expect(p.locator('#range-settings')).toBeHidden();
   await expect(p.locator('#range-conditions-title')).toHaveText('Custom practice conditions');
   await p.locator('#range-restore-conditions').click();await expect(p.locator('#range-conditions-title')).toContainText('Today');
   await p.locator('#range-change-conditions').click();await p.keyboard.press('Escape');await expect(p.locator('#range-settings')).toBeHidden();
   expect(await saved(p,kind)).toEqual(first);
   await p.locator('#range-home').click();await readyHome(p);expect(forbidden).toEqual([]);
  }finally{await close();}
 });
}
test('existing official display name validation and local posting use the real engine, not a new step',async({browser,request},info)=>{
 const {context,page:p,forbidden,close}=await create(browser,request,320,568);
 try{
  await p.goto(home);await readyHome(p);
  // Use the unchanged engine to produce an isolated completed Play 1 result with a valid in-play shot.
  await p.evaluate(async ({day,build,weather,pinSheet})=>{
   const {newCompetition,applyCompetitionShot,restoreCompetitionRound}=await import('./course/releases/'+build+'/core/competition.mjs');
   const initial=newCompetition(day,build,'phase3-qa-ace','ace',weather,pinSheet),round=restoreCompetitionRound(initial);
   const ball=round.state.ball,pin=round.settings.pin;
   const heading=Math.atan2(pin.z-ball.z,pin.x-ball.x);
   let complete;
   for(const club of ['9 Iron','PW','7 Iron','8 Iron','SW']){
    for(const power of [.5,.7,.85,1]){
     const next=applyCompetitionShot(initial,{hole:initial.hole,club,power,heading,position:0,releaseTick:0});
     if(next.outcome==='in-play'){complete=next;break;}
    }
    if(complete)break;
   }
   if(!complete)throw Error('Fixture could not produce an in-play shot');
   localStorage.setItem('irish-par-ace:'+day,JSON.stringify(complete));
   localStorage.setItem('springhaven-player-name',JSON.stringify('QA Golfer'));
  },{day,build,weather,pinSheet});
  await p.reload();await readyHome(p);await expect(p.locator('#play-ace')).toHaveText('Review today’s result');
  await p.locator('#play-ace').click();await expect(p.locator('#official-name')).toBeVisible({timeout:45000});
  await expect(p.locator('#official-name')).toHaveValue('QA Golfer');await target(p.locator('#official-name'));await target(p.locator('#publish-official'));
  await expect(p.locator('#official-name-limit')).toContainText('18');
  await p.locator('#official-name').fill('This name is much too long');
  await p.locator('#publish-official').click();await expect(p.locator('#official-post-status')).toContainText('up to 18 characters');
  await p.locator('#official-name').fill('QA Mobile Golfer');
  await p.screenshot({path:info.outputPath('official-display-name.png')});
  await p.locator('#publish-official').click();await expect(p.locator('#official-post-status')).toContainText('preview leaderboard');
  expect((await saved(p,'ace')).name).toBe('QA Mobile Golfer');
  expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('springhaven-player-name')))).toBe('QA Mobile Golfer');
  await p.locator('#official-board').click();await readyHome(p);await expect(p.locator('#board-rows')).toContainText('QA Mobile Golfer');
  expect(forbidden).toEqual([]);
 }finally{await close();}
});
for(const [width,height] of [[768,1024],[1363,936]]){
 test('desktop selection geometry and control values unchanged '+width+'x'+height,async({browser,request},info)=>{
  const measure=async legacy=>{
   const {context,page:p,forbidden,close}=await create(browser,request,width,height,legacy,true);
   try{
    await p.goto(home+'course/');await expect(p.locator('#holes .hole-card')).toHaveCount(18);await expect(p.locator('#practice-summary')).toContainText('7 mph');
    await expect(p.locator('.tipdaily-mobile-header')).toBeHidden();await expect(p.locator('.tipdaily-hole-jump')).toBeHidden();
    const m=async selectors=>p.evaluate(selectors=>Object.fromEntries(selectors.map(sel=>{const el=document.querySelector(sel),r=el.getBoundingClientRect(),s=getComputedStyle(el);return [sel,[r.x,r.y,r.width,r.height,s.fontSize,s.backgroundColor,s.color]];})),selectors);
    const course=await m(['main.home','main.home>header','.intro','#practice-settings','.hole-card','.hole-art','.practice-tee','.practice-pin','.play-hole']);
    const hrefs=await p.locator('.play-hole').evaluateAll(es=>es.map(e=>e.href));
    await p.screenshot({path:info.outputPath(legacy?'desktop-before.png':'desktop-after.png')});
    await p.goto(home+'course/cross-country.html');await expect(p.locator('#play-open')).toBeVisible();
    const cross=await m(['main.home','main.home>header','.intro','.cross-country-form','#play-open']);
    expect(forbidden).toEqual([]);return {course,hrefs,cross};
   }finally{await close();}
  };
  expect(await measure(false)).toEqual(await measure(true));
 });
}
test('mobile selector is navigation-only, restores desktop, and 200% text stays accessible',async({browser,request},info)=>{
 const {context,page:p,close}=await create(browser,request,390,844);
 try{
  await p.goto(home+'course/');await expect(p.locator('#holes .hole-card')).toHaveCount(18);
  const before=await p.locator('.play-hole').evaluateAll(es=>es.map(e=>e.href));
  await p.locator('#tipdaily-hole-jump').selectOption('hole-title-18');
  await expect(p.locator('#hole-title-18')).toBeInViewport();
  expect(await p.locator('.play-hole').evaluateAll(es=>es.map(e=>e.href))).toEqual(before);
  await p.setViewportSize({width:1363,height:936});await expect(p.locator('.tipdaily-mobile-header')).toBeHidden();await expect(p.locator('.tipdaily-hole-jump')).toBeHidden();
  await p.setViewportSize({width:320,height:568});await expect(p.locator('.tipdaily-mobile-header')).toBeVisible();
  await p.evaluate(()=>document.documentElement.style.fontSize='32px');
  await noOverflow(p);await p.screenshot({path:info.outputPath('practice-enlarged-text.png')});
 }finally{await close();}
});

for(const [width,height] of sizes){
 test('mobile selection labels and tap targets '+width+'x'+height,async({browser,request},info)=>{
  const {page:p,close}=await create(browser,request,width,height);
  try{
   await p.goto(home+'course/');await expect(p.locator('#holes .hole-card')).toHaveCount(18);
   await p.locator('#tipdaily-hole-jump').selectOption('hole-title-1');
   const card=p.locator('.hole-card').first(),tee=card.locator('.practice-tee'),pin=card.locator('.practice-pin');
   await target(tee);await target(pin);await target(card.locator('.play-hole'));await noOverflow(p);
   if(width<=430){
    const t=await tee.boundingBox(),q=await pin.boundingBox();
    expect(t.width).toBe(q.width);expect(q.y).toBeGreaterThan(t.y+t.height);
    for(const field of [tee,pin])expect(await field.evaluate(el=>{const c=document.createElement('canvas').getContext('2d'),s=getComputedStyle(el);c.font=s.font;return c.measureText(el.selectedOptions[0].text).width <= el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-20;})).toBe(true);
   }
   await p.screenshot({path:info.outputPath('complete-selection-labels.png')});
  }finally{await close();}
 });
}
