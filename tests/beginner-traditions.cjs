'use strict';
// Serve the prepared release on 8765 for real offline navigation.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url='http://127.0.0.1:8765/#beginner';
const keys=['hanafi','maliki','shafii','hanbali','jafari','zaydi','nizari'];
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [320,390,1280]){
   const c=await browser.newContext({viewport:{width,height:844},serviceWorkers:width===390?'allow':'block'});
   const p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(12000);
   await p.goto(url);
   if(width===390){
    await p.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',null,{timeout:120000});
    await c.setOffline(true);
    await p.reload();
   }
   const first='#guide-wudu-steps-first',second='#guide-wudu-steps-second';
   await p.waitForSelector(first,{state:'attached'});
   assert.equal(await p.inputValue(first),'');
   await p.click('[data-course-stage="wudu-steps"] > summary');
   await p.click('[data-course-mark="wudu-steps-1"]');
   const saved=()=>p.evaluate(()=>localStorage.getItem('nfs_beginner_path_v1'));
   const before=await saved();
   assert(before);
   for(const lang of ['ru','tg']){
    if(lang==='tg'){
     await p.click('#themeBtn');
     await p.click('#talab-lang-switch [data-language="tg"]');
     await p.waitForFunction(()=>document.documentElement.lang==='tg');
     assert.equal(await p.inputValue(first),'nizari');
    }
    await p.evaluate(()=>document.querySelectorAll('[data-course-stage]').forEach(x=>x.open=true));
    for(const [i,key] of keys.entries()){
     await p.selectOption(first,key);
     assert.equal((await p.locator('[data-course-task="salah-steps-1"]').textContent()).includes('зикр'),key==='nizari');
     await p.selectOption(second,keys[(i+1)%7]);
     assert.equal(await p.locator('[data-guide-stage]').count(),4);
     assert.equal(await p.locator('[data-profile]').count(),8);
     assert.equal(await p.locator('[data-profile="'+key+'"]').count(),4);
     const bad=await p.evaluate(()=>[...document.querySelectorAll('[data-guide-stage], [data-guide-stage] select, [data-guide-stage] p,html')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.outerHTML.slice(0,95)));
     assert.deepEqual(bad,[],lang+' '+width+' '+key+' '+bad);
     for(const href of await p.locator('[data-profile] a').evaluateAll(els=>els.map(el=>el.href))){
      const u=new URL(href);
      if(u.origin!==new URL(url).origin){assert.equal(u.protocol,'https:');continue;}
      assert.equal(u.pathname.endsWith('-tg.html'),lang==='tg');
      assert(fs.readFileSync(u.pathname.slice(1),'utf8').includes('id="'+u.hash.slice(1)+'"'),href);
     }
    }
   }
   assert.equal(await saved(),before);
   await p.reload();
   await p.waitForSelector(first,{state:'attached'});
   assert.equal(await p.inputValue(first),'nizari');
   assert.equal(await saved(),before);
   await p.click('[data-course-stage="wudu-steps"] > summary');
   await p.selectOption(first,'hanafi');
   await p.click('[data-guide-stage="wudu-steps"] a');
   await p.waitForURL('**/wudu-steps-tg.html?from=beginner#guide-hanafi');
   await p.locator('#guide-hanafi').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'RU/TG',width===390?'offline':'online');
   await c.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});