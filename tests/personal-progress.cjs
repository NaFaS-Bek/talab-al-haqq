'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(base,{waitUntil:'networkidle'});
   const openProgress=async()=>{
     if(width<1000)await page.locator('#navMore').click();
     if(width<1000){
       const boxes=await page.locator('#nav.more-open .nav-secondary').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]}));
       assert.deepEqual(await page.locator('#nav.more-open .nav-secondary').evaluateAll(nodes=>nodes.map(el=>el.dataset.tab)),['hadith','names','prayer-calendar','check-yourself','progress','favorites']);
       assert.equal(boxes.length,6); assert(boxes.every(([l,r,t,b])=>l>=0&&r<=width&&t>=0&&b<=844));
       for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
         const [al,ar,at,ab]=boxes[i], [bl,br,bt,bb]=boxes[j];
         // The six secondary links wrap into two rows. Rectangles must be separated on at least one axis.
         assert(ar<=bl||br<=al||ab<=bt||bb<=at,`Overlapping More menu at ${width}px: ${JSON.stringify([boxes[i],boxes[j]])}`);
       }
     }
     await page.locator('#nav [data-tab="progress"]').click();
     await page.waitForURL('**/#progress');
     await page.locator('.personal-progress').waitFor();
   };
   await openProgress();
   assert.equal(await page.locator('[data-progress-bookmarks]').textContent(),'0');
   assert.equal(await page.locator('[data-progress-lessons]').textContent(),'0 / 9');
   await page.locator('.personal-progress .beginner-card').click();
   await page.locator('[data-beginner-mark="five-pillars"]').click();
   await page.locator('[data-beginner-next]').click();
   await page.waitForURL('**/pillar-shahada.html?from=beginner');
   await page.locator('#beginner-lesson-end a').click();
   await page.waitForURL('**/#beginner');
   await page.locator('[data-beginner-count]').waitFor();
   await page.locator('#nav [data-tab="quran"]').click();
   await page.locator('#search').fill('113:4');await page.locator('#search').press('Enter');
   await page.waitForSelector('[data-commentary="113:4"] a');
   const original=await page.locator('[data-current-ayah] .arabic').textContent();
   await page.locator('[data-q-bookmark="113:4"]').click();
   assert.equal(await page.locator('[data-q-bookmark="113:4"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),original);
   await page.locator('#nav [data-tab="library"]').click();await page.locator('#search').fill('Адам');
   await page.locator('[data-open="lib:prophet_adam"]').click();await page.locator('#detail [data-fav]').click();await page.keyboard.press('Escape');
   await openProgress();
   assert.equal(await page.locator('[data-progress-lessons]').textContent(),'1 / 9');
   assert.equal(await page.locator('[data-progress-bookmarks]').textContent(),'1');
   assert.equal(await page.locator('.progress-bookmarks [data-q-open-saved="113:4"]').count(),1);
   assert.equal(await page.locator('.progress-history [data-open="lib:prophet_adam"]').count(),1);
   assert.equal(await page.locator('.progress-history a[href="pillar-shahada.html?from=progress"]').count(),1);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Progress overflow '+width);
   if(width===390||width===1280)await page.screenshot({path:'navigation-progress-'+width+'-dark.png',fullPage:true});
   await page.reload({waitUntil:'networkidle'});await page.locator('.personal-progress').waitFor();
   assert.equal(await page.locator('[data-progress-bookmarks]').textContent(),'1');
   await page.locator('[data-language="tg"]').click();
   assert.equal(await page.locator('.progress-header h1').textContent(),'Пешрафти ман');
   await page.locator('#themeBtn').click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Light progress overflow '+width);
   if(width===390||width===1280)await page.screenshot({path:'navigation-progress-'+width+'-tg-light.png',fullPage:true});
   await page.locator('.progress-bookmarks [data-q-open-saved="113:4"]').click();
   await page.waitForSelector('[data-commentary="113:4"] a');
   assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),original);
   await openProgress();
   await page.locator('.progress-bookmarks [data-q-bookmark="113:4"]').click();
   assert.equal(await page.locator('[data-progress-bookmarks]').textContent(),'0');
   page.once('dialog',dialog=>dialog.dismiss());
   await page.locator('[data-clear-recent]').click();
   assert(await page.locator('.progress-history [data-q-open-saved]').count()>0);
   page.once('dialog',dialog=>dialog.accept());
   await page.locator('[data-clear-recent]').click();
   assert.equal(await page.locator('.progress-history [data-q-open-saved]').count(),0);
   assert.equal(await page.locator('[data-progress-lessons]').textContent(),'1 / 9');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('nfs_favs')).length),1);
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('PASS personal progress: 3 widths, 2 themes, both languages, bookmarks, recent lessons and materials, undo, clear history, existing favorites, exact Arabic and reload');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
