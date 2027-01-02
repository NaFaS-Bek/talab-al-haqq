'use strict';
const {clickNav}=require('./navigation-action.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {chromium}=require('playwright');
const data=JSON.parse(fs.readFileSync('data/content.json','utf8'));
const src=fs.readFileSync('data/dua-tg.js','utf8');
const map=vm.runInNewContext(src+'\nJSON.parse(JSON.stringify(duaSourceExplanations));');
const items=[...data.catalog.entries,...data.catalog_additions.entries].flatMap(x=>(x.sourceRefs||[]).filter(r=>/^https:\/\/sunnah\.com\//.test(r.url)).map(r=>({id:x.id,category:x.categoryIds[0],url:r.url,key:r.url+'\n'+r.exactVariant})));
assert.equal(items.length,24);
assert.equal(new Set(items.map(x=>x.url)).size,19);
assert.equal(Object.keys(map).length,22);
for(const x of items)for(const lang of ['ru','tg']) assert(map[x.key][lang].length>80,x.id+' '+lang);
assert.notEqual(map[items.find(x=>x.id==='h_tirmidhi_3391_morning').key].tg,map[items.find(x=>x.id==='h_tirmidhi_3391_evening').key].tg);
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const [width,lang] of [[320,'ru'],[390,'tg'],[1280,'tg']]){
   const page=await browser.newPage({viewport:{width,height:840},serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
   await page.locator('#screen .hero h1').waitFor({state:'visible'});
   if(lang==='tg')await page.locator('#talab-lang-switch [data-language="tg"]').click();
   await clickNav(page,'dua');
   for(const x of items){
    const separate=x.id==='h_muslim_2018a'||x.id==='h_muslim_2727a'?'adhkar':['morning','evening','surahs'].includes(x.category)?x.category:null;
    if(separate){await clickNav(page,'home');await page.click('#screen [data-filter="'+separate+'"]')}
    else {
     // This prayer is intentionally curated under Requests rather than Gratitude.
     const group=x.id==='h_muslim_2725a'?'requests':x.category;
     await page.locator('[data-dua-group="'+group+'"]').click();
    }
    await page.locator('[data-open="dua:'+x.id+'"]').click();
    const source=page.locator('#detail #materialSource');
    await source.locator(':scope > summary').click();
    const record=source.locator('.source-record').filter({has:page.locator('a[href="'+x.url+'"]')});
    const explanation=record.locator('[data-dua-source-explanation]');
    assert.equal(await explanation.count(),1,x.id);
    assert.equal(await explanation.getAttribute('lang'),lang,x.id);
    assert.equal(await explanation.locator('.bodycopy').innerText(),map[x.key][lang],x.id);
    assert.equal(await record.locator('a[href="'+x.url+'"]').count(),1,x.id);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),x.id+' horizontal scroll');
    await page.keyboard.press('Escape');
    await clickNav(page,'dua');
   }
   assert.deepEqual(errors,[],width+' '+lang);
   console.log('DUA explanations',width,lang,items.length,'PASS');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
