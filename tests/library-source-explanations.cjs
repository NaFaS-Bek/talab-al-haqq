'use strict';
const {clickNav}=require('./navigation-action.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {chromium}=require('playwright');
const db=JSON.parse(fs.readFileSync('data/content.json','utf8'));
const src=fs.readFileSync('data/dua-tg.js','utf8');
const map=vm.runInNewContext(src+'\nJSON.parse(JSON.stringify(librarySourceTg));');
const cards=db.library.items.map(x=>({...x,refs:x.sections.flatMap(s=>s.sourceRefs||[]).filter(r=>(r.url?.startsWith('https://www.sistani.org/english/') || r.url?.startsWith('https://www.who.int/') || r.url?.startsWith('https://sunnah.com/')))})).filter(x=>x.refs.length);
const all=cards.flatMap(x=>x.refs);
assert.equal(all.length,106);assert.equal(Object.keys(map).length,65);
for(const r of all){
 const fields=map[r.url+'\n'+r.note].fields;
 for(const [k,v] of Object.entries(fields)){assert.equal(r[k],v.ru);assert(v.tg.length>8);}
}
const expectedByCard=x=>[...new Map(x.refs.map(r=>[JSON.stringify(r),r])).values()];
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
  for(const [width,lang] of [[320,'ru'],[390,'tg'],[1280,'tg']]){
   const page=await browser.newPage({viewport:{width,height:840},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
   await page.locator('#screen .hero h1').waitFor({state:'visible'});
   if(lang==='tg'){
    await page.locator('#talab-lang-switch [data-language="tg"]').click();
    const stale=await page.evaluate(r=>sourceCard({...r,note:r.note+' (changed)'}),all[0]);
    assert(!stale.includes('data-library-source-tg'),'Changed source must not reuse localization');
   }
   await clickNav(page,'library');
   for(const x of cards){
    await page.locator('#search').fill(x.titleRu);
    await page.locator('[data-open="lib:'+x.id+'"]').click();
    if(lang==='tg')assert.equal(await page.locator('#detail [data-tg-library-profile]').count(),1,'Existing card translation preserved');
    const source=page.locator('#detail #materialSource');
    await source.locator(':scope > summary').click();
    const records=expectedByCard(x);
    for(const r of records){
     const value=map[r.url+'\n'+r.note];
     const fields=value.fields;
     const rows=source.locator('.source-record').filter({has:page.locator('a[href="'+r.url+'"]')}).filter({hasText:lang==='tg'?fields.note.tg:r.note});
     assert.equal(await rows.count(),1,x.id+' '+r.url);
     if(lang==='tg'){
      for(const [k,v] of Object.entries(fields)){
       const el=rows.locator('[data-library-source-tg="'+k+'"]');
       assert.equal(await el.count(),1,x.id+' '+k);
       assert.equal(await el.getAttribute('lang'),'tg');
       assert.equal(await el.innerText(),v.tg);
      }
     }else{
      assert.equal(await rows.locator('[data-library-source-tg]').count(),0);
      assert((await rows.innerText()).includes(r.note));
     }
     if(value.summary){const summary=rows.locator('[data-library-source-summary]');assert.equal(await summary.count(),1,x.id);assert.equal(await summary.getAttribute('lang'),lang);assert.equal(await summary.locator('.bodycopy').innerText(),value.summary[lang]);}
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),x.id+' horizontal overflow');
    await page.keyboard.press('Escape');
    await page.waitForURL('**/#library');
    assert.equal(await page.locator('#search').inputValue(),x.titleRu,'Return preserves the existing source search');
   }
   assert.deepEqual(errors,[]);
   console.log('Library Sistani + WHO + Sunnah',width,lang,cards.length,'cards',cards.map(x=>expectedByCard(x).length).reduce((a,b)=>a+b,0),'distinct shown records; 106 original occurrences PASS');
   await page.close();
  }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
