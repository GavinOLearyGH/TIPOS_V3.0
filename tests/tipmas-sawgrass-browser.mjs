import assert from 'node:assert/strict';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {eventServer} from '../daily-challenge/events/server.mjs';
import {tipmasSeriesId,sawgrassActivityId} from '../daily-challenge/events/tipmas-pilot.mjs';

const pkg=process.env.TIP_PLAYWRIGHT_MODULE?pathToFileURL(process.env.TIP_PLAYWRIGHT_MODULE).href:'playwright';
const {chromium}=await import(pkg);
const server=process.env.TIP_PAGES_BASE?null:eventServer({serveFiles:true});
if(server){server.listen(0,'127.0.0.1');await once(server,'listening');}
const root=process.env.TIP_PAGES_BASE??'http://127.0.0.1:'+server.address().port+'/daily-challenge/events/';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
const url=root+'series.html?series='+tipmasSeriesId+(server?'&rehearsal=1':'');
const errors=[];
try{
    const ctx=await browser.newContext({viewport:{width:360,height:760},isMobile:true,hasTouch:true});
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
    const featured=page.getByRole('link',{name:'Play Day 12',exact:true});
    assert.ok((await featured.boundingBox()).y+(await featured.boundingBox()).height<760);
    await featured.click();
    if(await page.locator('#conditions-details').count())await page.locator('#conditions-details summary').click();
    await page.getByText('Players tee · 141 yd',{exact:true}).waitFor();
    await page.getByText('Sunday right',{exact:true}).waitFor();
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
    async function swing(ms){
        if(!(await page.evaluate(()=>Boolean(window.__tipClockInstalled)))){
            await page.clock.install({time:new Date()});
            await page.evaluate(()=>window.__tipClockInstalled=true);
        }
        await page.locator('#club').selectOption('8 Iron');
        await page.locator('#scene').focus();
        await page.keyboard.down('Space');
        await page.clock.runFor(ms);
        await page.keyboard.up('Space');
        await page.clock.runFor(12000);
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
    await page.getByRole('heading',{name:'Day 12 leaderboard',exact:true}).waitFor();
    await page.getByRole('cell',{name:'TIPmas Sawgrass Tester',exact:true}).waitFor();
    await page.getByText('1 players · 1 attempts · 0 aces',{exact:true}).waitFor();
    await page.goto(url);
    await page.getByText('My TIPmas progress · 1 of 12').waitFor();
    await page.reload();
    await page.getByText('My TIPmas progress · 1 of 12').waitFor();
    await featured.click();
    if(await page.locator('#conditions-details').count())await page.locator('#conditions-details summary').click();
    await page.getByRole('link',{name:'Play another shot',exact:true}).click();
    await ready();await swing(570);
    await page.goto(url);
    await page.getByText('My TIPmas progress · 1 of 12').waitFor();
    await page.getByRole('link',{name:'Day 12 leaderboard',exact:true}).click();
    await page.getByText('1 players · 2 attempts · 0 aces',{exact:true}).waitFor();
    const dailyAfter=await page.evaluate(async({today,key})=>{
        const {streak}=await import('../core/daily-client.mjs');
        return {streak:streak(today),record:localStorage.getItem(key),officialKeys:Object.keys(localStorage).filter(k=>/^irish-par-(ace|three|nine|eighteen|official):/.test(k))};
    },daily);
    assert.deepEqual(dailyAfter,{streak:1,record:daily.record,officialKeys:[daily.key]});
    const fresh=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
    const other=await fresh.newPage();await other.goto(url);
    await other.getByText('My TIPmas progress · 0 of 12').waitFor();
    await other.getByRole('link',{name:'Day 12 leaderboard',exact:true}).click();
    await other.getByText('0 players · 0 attempts · 0 aces',{exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('Mobile WebGL shot and ranked Day 12 board, 1 of 12 after reload/replay, local browser isolation, and unchanged Springhaven streak verified.');
}finally{await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
