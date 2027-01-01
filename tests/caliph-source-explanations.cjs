'use strict';
const {clickNav}=require('./navigation-action.cjs');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const db=JSON.parse(fs.readFileSync('data/caliph_history.json','utf8'));
const src=fs.readFileSync('data/dua-tg.js','utf8');
const map=vm.runInNewContext(src+'\nJSON.parse(JSON.stringify(historicalSourceTg));');
const checked=new Map(db.sources.filter(r=>!r.url.includes('islamansiklopedisi.org.tr')).map(r=>[r.id,r]));
assert.equal(checked.size,43);
for(const r of checked.values()){
 const v=map[r.url+'\n'+r.noteRu+'\n'+r.location];assert(v?.fields); if(r.kind==='hadith')assert(v.summary.ru&&v.summary.tg);
 for(const [k,f] of Object.entries(v.fields).filter(([k])=>Object.hasOwn(r,k))){assert.equal(r[k],f.ru);assert(f.tg.length>15);}
}
function refs(x){
 return [...new Set([...(x.sourceIds||[]),...(x.hasanStatusSourceIds||[]),...(x.sections||[]).flatMap(s=>[...(s.sourceIds||[]),...(s.views||[]).flatMap(v=>v.sourceIds||[])])])].map(id=>checked.get(id)).filter(Boolean);
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const [width,lang] of [[320,'ru'],[390,'tg'],[1280,'tg']]){
   const page=await browser.newPage({viewport:{width,height:840},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});await page.locator('#screen .hero h1').waitFor();
   if(lang==='tg')await page.locator('#talab-lang-switch [data-language="tg"]').click();
   await clickNav(page,'library');await page.locator('[data-knowledge-group="caliphs"]').click();
   const seen=new Set();
   async function review(panel,records){
    await panel.locator(':scope > summary').click();
    for(const r of records){
     const key=r.url+'\n'+r.noteRu+'\n'+r.location,v=map[key],rec=panel.locator('.source-record').filter({has:page.locator('a[href="'+r.url+'"]')}).filter({hasText:(lang==='tg'?v.fields.noteRu.tg:r.noteRu).replace(/\n/g,' ')});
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

     const summary=rec.locator('[data-library-source-summary]');
     if(v.summary){assert.equal(await summary.count(),1,r.id);assert.equal(await summary.getAttribute('lang'),lang);assert.equal(await summary.locator('.bodycopy').innerText(),v.summary[lang]);}else assert.equal(await summary.count(),0,r.id);
     if(lang==='tg')for(const [k,f] of Object.entries(v.fields).filter(([k])=>Object.hasOwn(r,k))){
      const val=rec.locator('[data-library-source-tg="'+k+'"]');assert.equal(await val.getAttribute('lang'),'tg');assert.equal((await val.textContent()).trim(),f.tg.trim());
     }
     else assert.equal(await rec.locator('[data-library-source-tg]').count(),0);
     seen.add(r.id);
    }
   }
   await review(page.locator('#caliphIntroductionSource'),refs(db.introduction));
   for(const prof of db.profiles){
    await page.locator('[data-open="caliph:'+prof.id+'"]').click();
    if(lang==='tg')assert.equal(await page.locator('#detail [data-tg-caliph-profile]').count(),1);
    await review(page.locator('#detail #materialSource'),refs(prof));
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),prof.id);
    await page.keyboard.press('Escape');
   }
   assert.equal(seen.size,43,'All English historical source records visible');
   assert.deepEqual(errors,[]);
   console.log('Caliph source explanations',width,lang,seen.size,'PASS');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
