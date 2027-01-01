'use strict';
const {clickNav}=require('./navigation-action.cjs');
const assert=require('node:assert/strict'),db=require('../data/content.json'),caliphs=require('../data/caliph_history.json'),{chromium}=require('playwright');
const events=db.history.events,people=db.history.people.filter(p=>p.titleTg),stories=db.history.peopleStories,sourceIds=new Set([...db.history.sources,...caliphs.sources].map(s=>s.id));
assert.equal(events.length,27);assert.equal(events.flatMap(x=>x.paragraphs).length,122);assert.equal(events.flatMap(x=>x.paragraphs).filter(p=>p.disputeTg).length,38);
assert.equal(people.length,8);assert.equal(people.flatMap(x=>x.paragraphs).length,33);assert.equal(stories.length,8);
assert.equal(new Set(people.map(p=>p.id)).size,8);assert(people.every(p=>!caliphs.profiles.some(c=>c.id===p.id)));
for(const x of [...events,...people]){assert(x.titleTg&&x.dateTg&&x.placeTg&&x.summaryTg);assert(x.paragraphs.every(p=>p.headingTg&&p.textTg&&Boolean(p.disputeRu)===Boolean(p.disputeTg)));assert([...x.sourceIds,...x.paragraphs.flatMap(p=>p.sourceIds)].every(id=>sourceIds.has(id)));}
for(const x of stories){const p=people.find(p=>p.id===x.personId);assert(p?.storyIds.includes(x.id));assert(x.titleRu&&x.titleTg&&x.textRu&&x.textTg&&x.gradeRu&&x.gradeTg&&x.attributionRu&&x.attributionTg);assert(x.sourceIds.every(id=>sourceIds.has(id)));}
console.log('PASS 27 events, 8 unique people, 8 stories, bilingual fields and sources');
(async()=>{const browser=await chromium.launch();try{
 for(const [w,lang] of [[320,'ru'],[390,'tg'],[1280,'tg']]){
  const page=await browser.newPage({viewport:{width:w,height:820},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/');await page.locator('#screen .hero h1').waitFor();await page.locator('#talab-lang-switch [data-language="'+lang+'"]').click();
  await clickNav(page,'library');await page.locator('[data-knowledge-group="events"]').click();
  assert.equal(await page.locator('#screen [data-open^="history:"]').count(),27);
  for(const x of events){await page.locator('#screen [data-open="history:'+x.id+'"]').click();assert.equal(await page.locator('#detail .detailtitle').textContent(),lang==='tg'?x.titleTg:x.titleRu);if(lang==='tg'){assert.equal(await page.locator('#detail [data-tg-history-event]').count(),1);assert.equal(await page.locator('#detail [data-tg-untranslated]').count(),0);}assert.equal(await page.locator('#detail [id^="paragraph-"]').count(),x.paragraphs.length);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.keyboard.press('Escape');}
  await page.locator('[data-back="library"]').click();await page.locator('[data-knowledge-group="people"]').click();assert.equal(await page.locator('#screen [data-open^="person:"]').count(),8);
  for(const x of people){await page.locator('#screen [data-open="person:'+x.id+'"]').click();assert.equal(await page.locator('#detail .detailtitle').textContent(),lang==='tg'?x.titleTg:x.titleRu);assert.equal(await page.locator('#detail [data-person-story]').count(),1);assert.equal(await page.locator('#detail [id^="paragraph-"]').count(),x.paragraphs.length);if(lang==='tg'){assert.equal(await page.locator('#detail [data-tg-history-person]').count(),1);assert.equal(await page.locator('#detail [data-tg-untranslated]').count(),0);}await page.keyboard.press('Escape');}
  assert.deepEqual(errors,[]);await page.close();console.log('PASS history',lang,w);
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
