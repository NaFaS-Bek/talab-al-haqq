'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const{chromium}=require('playwright');
const db=JSON.parse(fs.readFileSync('data/content.json','utf8')),src=fs.readFileSync('data/dua-tg.js','utf8');
const map=vm.runInNewContext(src+'\nJSON.parse(JSON.stringify(nameSourceExplanations));');
const items=db.names.names.filter(x=>map[x.nameSource?.url+'\n'+x.nameSource?.basisNote]);
assert.equal(items.length,16);assert.equal(new Set(items.map(x=>x.nameSource.url)).size,14);
for(const x of items){const r=x.nameSource,v=map[r.url+'\n'+r.basisNote];assert.equal(v.fields.basisNote.ru,r.basisNote);assert(v.fields.basisNote.tg.length>15);for(const l of ['ru','tg'])assert(v.summary[l].length>70);}
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const [width,lang] of [[320,'ru'],[390,'tg'],[1280,'tg']]){
  const page=await browser.newPage({viewport:{width,height:840},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});await page.locator('#screen .hero h1').waitFor();
  if(lang==='tg')await page.locator('#talab-lang-switch [data-language="tg"]').click();
  if(await page.locator('#navMore').isVisible())await page.locator('#navMore').click();
  await page.locator('#nav [data-tab="names"]').click();
  assert.equal(await page.locator('[data-open^="name:"]').count(),99);
  for(const x of items){
   const r=x.nameSource,v=map[r.url+'\n'+r.basisNote];
   await page.locator('[data-open="name:'+x.id+'"]').click();
   const panel=page.locator('#detail #materialSource');await panel.locator(':scope > summary').click();
   const rec=panel.locator('.source-record').filter({has:page.locator('a[href="'+r.url+'"]')});
   assert.equal(await rec.count(),1,x.id);const summary=rec.locator('[data-library-source-summary]');
   assert.equal(await summary.count(),1,x.id);assert.equal(await summary.getAttribute('lang'),lang);assert.equal(await summary.locator('.bodycopy').textContent(),v.summary[lang]);
   if(lang==='tg'){assert.equal(await rec.locator('[data-library-source-tg="basisNote"]').textContent(),v.fields.basisNote.tg);assert.equal(await page.locator('#detail [data-tg-name]').count(),1);}
   else assert((await rec.textContent()).includes(r.basisNote));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),x.id+' overflow');
   await page.keyboard.press('Escape');
  }
  for(const id of ['name_018','name_083','name_096']){
   await page.locator('[data-open="name:'+id+'"]').click();assert.equal(await page.locator('[data-name-basis-caution="'+id+'"]').count(),1,id);await page.keyboard.press('Escape');
  }
  assert.deepEqual(errors,[]);console.log('Name source explanations',width,lang,items.length,'PASS');await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
