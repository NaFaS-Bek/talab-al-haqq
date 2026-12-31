'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try {
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.goto(base,{waitUntil:'networkidle'});
   await page.locator('.hero [data-beginner]').click();
   await page.waitForURL('**/#beginner');
   const count=page.locator('[data-beginner-count]');
   assert.equal(await count.textContent(),'0 / 9');
   const course=page.locator('[data-course-count]');await course.waitFor();
   assert.equal(await course.textContent(),'0 / 23');
   assert.equal(await page.locator('[data-course-stage]').count(),9);
   assert.equal(await page.locator('[data-course-mark]').count(),23);
   await page.locator('#course-pace').selectOption('pair');
   assert.equal(await page.locator('[data-course-jump]').count(),2);
   await page.locator('[data-course-jump="five-pillars-1"]').click();
   await page.locator('[data-course-mark="five-pillars-1"]').click();
   assert.equal(await course.textContent(),'1 / 23');
   assert.equal(await count.textContent(),'0 / 9','Mini-lesson cannot auto-mark page');
   await page.locator('[data-course-mark="five-pillars-1"]').click();
   assert.equal(await course.textContent(),'0 / 23');
   await page.locator('#course-pace').selectOption('free');
   const links=page.locator('[data-beginner-lesson]');
   assert.equal(await links.count(),9);
   assert.equal(await page.locator('[data-beginner-next]').getAttribute('href'),'five-pillars.html?from=beginner');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Path overflows '+width);
   if(width===390||width===1280)await page.screenshot({path:'navigation-beginner-'+width+'-dark.png',fullPage:true});
   await page.locator('[data-beginner-next]').click();
   await page.waitForURL('**/five-pillars.html?from=beginner');
   assert(await page.locator('.pillars > article.card').count()===5,'Original educational content preserved');
   assert.equal(await page.evaluate(()=>window.TalabI18n.beginnerProgress().length),0,'Opening is not completion');
   await page.locator('#talab-lang-switch [data-language="tg"]').click();
   await page.waitForURL('**/five-pillars-tg.html?from=beginner');
   await page.locator('#beginner-lesson-end button').click();
   await page.waitForURL('**/#beginner');
   await count.waitFor();
   assert.equal(await count.textContent(),'1 / 9');
   await course.waitFor();
   assert.equal(await course.textContent(),'0 / 23','Legacy mark is independent of mini-lessons');
   assert.match(await page.locator('.course-panel h2').textContent(),/Роҳи омӯзиши/);
   assert.equal(await page.locator('.beginner-overview h1').textContent(),'Роҳи омӯзиш барои навомӯз');
   assert.equal(await page.locator('[data-beginner-next]').getAttribute('href'),'pillar-shahada-tg.html?from=beginner');
   await page.reload({waitUntil:'networkidle'});
   await count.waitFor();
   assert.equal(await count.textContent(),'1 / 9');
   await page.locator('[data-beginner-mark="five-pillars"]').click();
   assert.equal(await count.textContent(),'0 / 9');
   for(const id of await links.evaluateAll(xs=>xs.map(x=>x.dataset.beginnerLesson))) {
      await page.locator('[data-beginner-mark="'+id+'"]').click();
   }
   assert.equal(await count.textContent(),'9 / 9');
   assert(await page.locator('[data-beginner-complete]').isVisible());
   assert.equal(await page.locator('[data-beginner-next]').count(),0);
   await page.locator('#themeBtn').click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Light path overflow '+width);
   if(width===390||width===1280)await page.screenshot({path:'navigation-beginner-'+width+'-tg-light.png',fullPage:true});
   await page.locator('[data-back="library"]').click();
   assert(!page.url().includes('#beginner'));
   assert(await page.locator('.beginner-card').isVisible());
   await page.locator('#nav [data-tab="home"]').click();
   assert.match(await page.locator('.beginner-card').innerText(),/9 \/ 9/);
   await page.evaluate(()=>localStorage.setItem('nfs_beginner_read_v1','{"broken":true}'));
   await page.reload({waitUntil:'networkidle'});
   await page.locator('.hero [data-beginner]').click();
   await count.waitFor(); assert.equal(await count.textContent(),'0 / 9');
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('PASS beginner path: 3 widths, 2 themes, both languages, nine lessons, explicit completion, undo, resume, reload, malformed storage');
 }finally{await browser.close()}
 require('node:child_process').execFileSync(process.execPath,['tests/beginner-traditions.cjs'],{stdio:'inherit'});
})().catch(err=>{console.error(err);process.exitCode=1;});
