import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.TIP_PLAYWRIGHT_MODULE||'@playwright/test');
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const server=createServer(async (req,res)=>{
    try{
        let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
        if(pathname.endsWith('/'))pathname+='index.html';
        const file=resolve(root,'.'+pathname);
        if(!file.startsWith(root+'/'))throw Error();
        const mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp'};
        const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'});res.end(bytes);
    }catch{res.writeHead(404);res.end();}
}).listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
const host='http://127.0.0.1:'+server.address().port;
const packaged=process.env.TIP_CHROMIUM_PACKAGE?(await import(process.env.TIP_CHROMIUM_PACKAGE)).default:null;
const browser=await chromium.launch({executablePath:packaged?await packaged.executablePath():undefined,headless:true,args:packaged?.args??['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
try{
    await page.goto(host+'/daily-challenge/admin/#overview');
    const section=page.locator('#scoring-highlights');
    await section.getByRole('heading',{name:'Scoring highlights'}).waitFor();
    const metric=label=>section.locator('.performance-metric').filter({has:page.getByText(label,{exact:true})}).locator('strong').textContent();
    assert.equal(await metric('Ace attempts'),'1,731');assert.equal(await metric('Eagles'),'8');
    assert.equal(await section.locator('tbody tr').count(),8);
    assert.match(await section.getByRole('status').innerText(),/62 confirmed.*8 ambiguous/);
    await section.getByLabel('Play type').selectOption('event');
    assert.equal(await metric('Ace attempts'),'6');
    await section.getByLabel('Play type').selectOption('retry');
    assert.equal(await metric('Par-3 ace rate'),'—');
    await section.getByLabel('Play type').selectOption('eighteen');
    assert.equal(await metric('Eagles'),'1');
    await section.getByLabel('Period').selectOption('1');
    assert.equal(await metric('Eagles'),'0');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390,'Overview should not overflow on mobile');
    for(const [kind,label,query,hole,score] of [
        ['ace','Ace','aceCardDemo=1',6,/Hole in one/i],
        ['eagle','Eagle','scoreCardDemo=eagle',2,/3 on a Par 5/i],
        ['albatross','Albatross','scoreCardDemo=albatross',2,/2 on a Par 5/i]
    ]){
        await page.goto(host+'/daily-challenge/course/play.html?hole='+hole+'&'+query);
        const dialog=page.getByRole('dialog',{name:label+' Card'});
        await dialog.waitFor({timeout:17000});
        assert.match(await dialog.locator('#ace-card-summary').textContent(),score);
        await dialog.getByRole('textbox',{name:/Name on card/}).fill('Test Golfer');
        assert.match(await dialog.locator('#ace-card-summary').textContent(),/Test Golfer/);
        const [png]=await Promise.all([page.waitForEvent('download'),dialog.getByRole('button',{name:'Save Card'}).click()]);
        assert.equal(png.suggestedFilename(),'springhaven-'+kind+'-demo.png');
        assert.equal(await page.evaluate(()=>localStorage.getItem('springhaven-last-ace-card:v1')),null);
        await dialog.getByRole('button',{name:'Close '+label+' Card'}).click();
        assert.equal(await dialog.isVisible(),false);
    }
    assert.deepEqual(errors,[]);
    console.log('Mobile Overview: eight rows, scoped totals, coverage, period filter. Three card popups rendered, named, downloaded, dismissed, and not persisted as real results.');
}finally{await browser.close();server.close();}
