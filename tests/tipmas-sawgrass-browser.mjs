import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {tipmasSeriesId,sawgrassActivityId,makeTipmasWeatherPilot} from '../daily-challenge/events/tipmas-pilot.mjs';

const pkg=process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright';
const {chromium}=await import(pkg);
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const root=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),proxy:!server&&process.env.TIP_TEST_PROXY?{server:process.env.TIP_TEST_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const url=root+'series.html?series='+tipmasSeriesId+(server?'&rehearsal=1':'&v=44');
const errors=[];
try{
    const ctx=await browser.newContext({viewport:{width:360,height:760},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
    const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await page.getByText('My TIPmas progress · 0 of 12').waitFor();
    const daily=await page.evaluate(async()=>{
        const d=await import('../core/daily-client.mjs');
        const today=d.dayKey(),yesterday=new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10);
        const key=d.threeKey(yesterday);
        localStorage.setItem(key,JSON.stringify({status:'completed'}));
        return {today,key,record:localStorage.getItem(key)};
    });
    const card=page.locator('.activity-card').filter({hasText:'TPC Sawgrass No. 17'});
    const firstPlay=card.getByRole('link',{name:'Play Day 12',exact:true});
    await firstPlay.click();
    if(await page.locator('#conditions-details').count())await page.locator('#conditions-details summary').click();
    await page.getByText('Players tee · 141 yd',{exact:true}).waitFor();
    await page.getByText('Sunday R4',{exact:true}).waitFor();
    await page.getByText(/Calm · Stimp 11/).waitFor();
    await page.getByLabel('Leaderboard name').fill('TIPmas Sawgrass Tester');
    await page.getByRole('button',{name:'Play Sawgrass No. 17'}).click();
    const ready=()=>page.getByText('Ready. Pull back',{exact:false}).waitFor({timeout:30000});
    await ready();
    assert.equal(await page.locator('#hole-title').textContent(),'Island Green · No. 17 · Par 3');
    assert.equal(await page.locator('#tee option').count(),1);
    assert.equal(await page.locator('#pin option').count(),1);
    if(process.env.TIP_SAWGRASS_SCREEN){
        await page.locator('#flyover').click();await page.waitForTimeout(2400);
        await page.locator('#scene').screenshot({path:process.env.TIP_SAWGRASS_SCREEN});
        await page.keyboard.press('Escape');await page.getByRole('button',{name:'Flyover',exact:true}).waitFor();
    }
    // Clock-controlled real input. At full power the strike sweep passes
    // center again around 1710 ms, after the power rail hits 100%.
    let clockInstalled=false;
    async function swing(ms){
        if(!clockInstalled){
            await page.clock.install({time:new Date()});
            clockInstalled=true;
        }
        const browserNow=await page.evaluate(()=>Date.now());
        await page.clock.pauseAt(new Date(browserNow+2000));
        await page.locator('#club').selectOption('8 Iron');
        await page.locator('#scene').focus();
        await page.keyboard.down('Space');
        await page.clock.runFor(ms);
        await page.keyboard.up('Space');
        await page.clock.resume();
        await page.getByText('REHEARSAL RESULT',{exact:true}).waitFor({timeout:30000});
    }
    await swing(1710);
    const settled=await page.evaluate(activity=>{
        const rec=JSON.parse(localStorage.getItem('tip-events-pages-rehearsal:v1')).events[activity];
        const shot=Object.values(Object.values(rec.shots)[0])[0];
        return {outcome:shot.outcome,mm:shot.mm,input:shot.session.shots[0]};
    },sawgrassActivityId);
    assert.equal(settled.outcome,'in-play',JSON.stringify(settled));
    await page.getByRole('link',{name:'View leaderboard',exact:true}).click();
    await page.getByRole('heading',{name:'TPC Sawgrass No. 17',exact:true}).waitFor();
    await page.getByRole('cell',{name:'TIPmas Sawgrass Tester',exact:true}).waitFor();
    await page.getByText('Sunday R4 · First tee shot per player · 1 attempt · Saved in this browser',{exact:true}).waitFor();
    await page.goto(url);
    await page.getByText('My TIPmas progress · 1 of 12').waitFor();
    await page.reload();
    await page.getByText('My TIPmas progress · 1 of 12').waitFor();
    await card.getByRole('link',{name:'Play Day 12 again',exact:true}).click();
    await ready();await swing(570);
    await page.goto(url);
    await page.getByText('My TIPmas progress · 1 of 12').waitFor();
    await page.getByRole('link',{name:'Day 12 leaderboard',exact:true}).click();
    await page.getByText('Sunday R4 · First tee shot per player · 2 attempts · Saved in this browser',{exact:true}).waitFor();
    const dailyAfter=await page.evaluate(async({today,key})=>{
        const {streak}=await import('../core/daily-client.mjs');
        return {streak:streak(today),record:localStorage.getItem(key),officialKeys:Object.keys(localStorage).filter(k=>/^irish-par-(ace|three|nine|eighteen|official):/.test(k))};
    },daily);
    assert.deepEqual(dailyAfter,{streak:1,record:daily.record,officialKeys:[daily.key]});
    const fresh=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,ignoreHTTPSErrors:!server});
    const other=await fresh.newPage();await other.goto(url);
    await other.getByText('My TIPmas progress · 0 of 12').waitFor();
    await other.getByRole('link',{name:'Day 12 leaderboard',exact:true}).click();
    await other.getByText('Sunday R4 · First tee shot per player · 0 attempts · Saved in this browser',{exact:true}).waitFor();
    const weather=makeTipmasWeatherPilot('test'),last=weather.events[11],id=last.id;
    await page.goto(root+'?event='+id+'&series='+weather.series.id+(server?'&rehearsal=1':'&v=44'));
    const art=page.locator('#event-art img');
    assert.match(await art.getAttribute('src'),/tpc-sawgrass-17\.webp\?v=2$/);
    assert.equal(await art.evaluate(async img=>{await img.decode();return img.naturalWidth;}),960);
    await page.getByLabel('Leaderboard name').fill('R4 weather tester');
    await page.getByRole('button',{name:'Play Sawgrass No. 17'}).click();
    await ready();
    assert.equal(await page.locator('#pin').inputValue(),'sunday-r4');
    await page.getByText(/About 138 yd to green over the bunker/).waitFor();
    const face=page.getByRole('button',{name:'Face pin',exact:true}),scene=page.locator('#scene');
    const map=()=>page.locator('#map').evaluate(c=>c.toDataURL());
    const settledMap=async()=>{await page.waitForTimeout(180);return map();};
    const opening=await settledMap();
    await face.click();
    assert.equal(await settledMap(),opening);
    await scene.focus();
    for(let i=0;i<8;i++)await page.keyboard.press('ArrowLeft');
    assert.notEqual(await settledMap(),opening);
    await face.click();
    assert.equal(await settledMap(),opening);

    async function record(key,club,power,heading){
        const url=await page.evaluate(async ({id,key,club,power,heading})=>{
            const {playAction,shotURL}=await import('./client.mjs?v=45-tipmas-first');
            await playAction(id,'shot',{attempt:key,shot:{hole:17,club,power,heading,position:0,releaseTick:0}});
            sessionStorage.setItem('tip-event-attempt:'+id,key);
            return shotURL(id).href;
        },{id,key:key.repeat(36),club,power,heading});
        await page.goto(url);
        await page.getByRole('heading',{name:'Your tee shot',exact:true}).waitFor();
    }
    const playOut=page.getByRole('button',{name:'Play out the hole',exact:true});
    await record('1','9 Iron',1,.0159);
    assert.match(await page.locator('#complete-detail').innerText(),/water/i);
    await playOut.click();
    await page.getByText('2 strokes · 1 penalty',{exact:true}).waitFor();
    await page.getByText('Drop zone · Carry the water',{exact:true}).waitFor();
    assert.equal(await page.locator('#lie').innerText(),'Fairway');
    await record('2','8 Iron',.99,-.038);
    await playOut.click();
    assert.equal(await page.locator('#lie').innerText(),'Bunker');
    await page.getByText('Front bunker · Use loft to clear the lip',{exact:true}).waitFor();
    await record('3','7 Iron',.969,-.046);
    await page.getByText(/Personal best: [\d.]+ ft/, {exact:false}).waitFor();
    const board=await page.getByRole('link',{name:'View leaderboard',exact:true}).getAttribute('href');
    const saved=()=>page.evaluate(()=>localStorage.getItem('tip-events-pages-rehearsal:v1'));
    const before=await saved();
    await playOut.click();
    assert.equal(await page.locator('#club').inputValue(),'Putter');
    assert.equal(await saved(),before);
    await page.goto(board);
    await page.getByRole('cell',{name:'Water · 1,500 ft penalty',exact:true}).waitFor();
    await page.getByText(/3 attempts · Saved in this browser · Weather rehearsal/).waitFor();
    assert.deepEqual(errors,[]);
    console.log('Mobile Sawgrass R4, aim, actual tee shot and leaderboard, green, sand and drop-zone continuations, and isolated progress verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
