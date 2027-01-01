'use strict';
const {clickNav}=require('./navigation-action.cjs');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const{chromium}=require('playwright');
const db=JSON.parse(fs.readFileSync('data/content.json','utf8')),src=fs.readFileSync('data/dua-tg.js','utf8');
const map=vm.runInNewContext(src+'\nJSON.parse(JSON.stringify(historicalSourceTg));');
const checked=new Map(db.history.sources.filter(r=>map[r.url+'\n'+r.noteRu+'\n'+r.location]?.fields.excerptRu?.ru===r.excerptRu).map(r=>[r.id,r]));
assert.equal(checked.size,100);
for(const id of ['hs_one_q_96','hs_one_q_9_40','hs_one_q_3_123','hs_one_q_3_152','hs_one_q_3_172','hs_one_q_33_9','hs_one_q_33_25','hs_one_q_48_27','hs_one_tdv_hatice'])assert(checked.has(id),id);
for(const r of checked.values()){
 const v=map[r.url+'\n'+r.noteRu+'\n'+r.location];for(const [k,f] of Object.entries(v.fields)){assert.equal(r[k],f.ru);assert(f.tg.length>5);}
}
function refs(x){return [...new Set([...(x.sourceIds||[]),...(x.paragraphs||[]).flatMap(p=>p.sourceIds||[])])].map(id=>checked.get(id)).filter(Boolean)}
const events=db.history.events.filter(x=>refs(x).length);
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const [width,lang] of [[320,'ru'],[390,'tg'],[1280,'tg']]){
  const page=await browser.newPage({viewport:{width,height:840},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});await page.locator('#screen .hero h1').waitFor();
  if(lang==='tg')await page.locator('#talab-lang-switch [data-language="tg"]').click();
  await clickNav(page,'library');await page.locator('[data-knowledge-group="events"]').click();
  const seen=new Set();
  for(const event of events){
   await page.locator('#screen [data-open="history:'+event.id+'"]').click();
   const panel=page.locator('#detail #materialSource');await panel.locator(':scope > summary').click();
   for(const r of refs(event)){
    const v=map[r.url+'\n'+r.noteRu+'\n'+r.location];const rec=panel.locator('.source-record').filter({has:page.locator('a[href="'+r.url+'"]')}).filter({hasText:(lang==='tg'?v.fields.noteRu.tg:r.noteRu).replace(/\n/g,' ')});
    assert.equal(await rec.count(),1,r.id);
    const catalog=rec.locator('[data-historical-catalog-link]');
    const fallback={
      'Tabari_Volume_15.pdf':'https://www.jstor.org/stable/jj.18254627',
      'Tabari_Volume_16.pdf':'https://www.jstor.org/stable/jj.18255430',
      'Tabari_Volume_17.pdf':'https://www.jstor.org/stable/jj.18252726',
      'Tabari_Volume_19.pdf':'https://www.jstor.org/stable/jj.18253447',
      'AlUthayminAAS_1972redux.pdf':'https://era.ed.ac.uk/items/d795ec6f-572c-4825-bad5-a154a503c12c/full'
    };
    const target=Object.entries(fallback).find(([key])=>r.url.includes(key))?.[1];
    assert.equal(await catalog.count(),target?1:0,r.id+' bibliographic fallback');
    if(target){assert.equal(await catalog.locator('a').getAttribute('href'),target);assert.equal(await catalog.getAttribute('lang'),lang);assert.equal(await rec.locator('a[href="'+r.url+'"]').count(),1);}

    if(lang==='tg')for(const [k,f] of Object.entries(v.fields)){
     const el=rec.locator('[data-library-source-tg="'+k+'"]');assert.equal(await el.count(),1,r.id+' '+k);assert.equal(await el.getAttribute('lang'),'tg');assert.equal(await el.textContent(),f.tg);
    }else assert((await rec.textContent()).includes(r.excerptRu),r.id);
    seen.add(r.id);
   }
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),event.id+' overflow');
   await page.keyboard.press('Escape');
   await page.waitForURL('**/#library/events');
  }
  assert.equal(seen.size,66);assert.equal(events.length,27);assert.deepEqual(errors,[]);
  console.log('History event source explanations',width,lang,seen.size,'visible; 100 source records prepared PASS');
  await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
