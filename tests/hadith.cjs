'use strict';
const {clickNav}=require('./navigation-action.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const d=require('../data/hadith.json'),old=require('../data/content.json').wisdom_hadith.items;
const items=d.additions.concat(d.items),supplement=d.directory||[];
const total=items.length+supplement.length,visibleCount=total>68?24:68;
assert.deepEqual(old.map(x=>x.id),d.additions.map(x=>x.id));
for(const k of ['id','canonicalKey'])assert.equal(new Set(items.map(x=>x[k])).size,68);
assert.equal(items.filter(x=>x.type==='hadith').length,67);
assert.equal(items.filter(x=>x.type==='modern_explanation').length,1);
assert(!JSON.stringify(d).match(/hold_for_source_review|wisdom_history_zayd_review|chatgpt\.com/i));
for(const x of items){
 assert(x.titleTg&&x.commentTg&&x.meaningTg&&x.topics.every(t=>d.topics.some(y=>y.id===t)));
 if(x.type==='hadith')assert(x.grades.length&&x.grades.every(g=>g.scholar&&g.basis&&g.value&&g.sourceUrl));
 for(const id of x.relatedIds||[])assert(items.some(y=>y.id===id));
}
const verses=[...new Set(items.flatMap(x=>x.quran.ayahs))];
assert.equal(verses.length,72);
const root=path.resolve('build/website');
const server=require('node:http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
 browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
 const base='http://127.0.0.1:'+server.address().port+'/';
 const ctx=await browser.newContext({reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(5000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 const go=async h=>{await p.evaluate(h=>location.hash=h,h);await p.waitForFunction(h=>location.hash===h,h)};
 const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+p.url());
 await p.goto(base+'#hadith');
 // First SW activation triggers a site reload. Start interactions on the controlled page.
 await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
 await p.waitForFunction(()=>performance.getEntriesByType('navigation')[0]?.type==='reload');
 await p.waitForSelector('.hl-card');
 await p.evaluate(keys=>{for(const key of keys){let [s,a]=key.split(':').map(Number),row=quranIndex().find(r=>r.number===s);if(!row||a<1||a>row.meta.count)throw Error(key)}},verses);
 for(const width of [320,390,1280]){
 await p.setViewportSize({width,height:820});
 for(const lang of ['ru','tg']){
 await p.locator('[data-language='+lang+']').first().click();
 await p.waitForSelector('.hl-card');
 assert.equal(await p.textContent('.hl h1'),lang==='tg'?'Ҳадисҳо':'Хадисы');
 for(let i=0;i<2;i++){
 await p.click('#themeBtn'); await fits();
 assert.equal(await p.locator('.hl-card').count(),visibleCount);
 assert.match(await p.locator('#hl-count').innerText(),new RegExp(' · '+total+'$'));
 if(width===390&&lang==='tg')await p.locator('#hl-options').evaluate(el=>el.open=false);
 if(process.env.SHOTS&&((width===390&&lang==='tg')||(width===1280&&lang==='ru'))&&i===(width===390?1:0))await p.screenshot({path:process.env.SHOTS+'/'+width+'.png'});
 }
 if(width<1000){
 await p.click('#navMore');
 await clickNav(p,'hadith');
 }
 const q=p.locator('#hl-query');
 await q.fill('6014');assert.equal(await p.locator('.hl-card').count(),1);
 await q.fill('جبريل');await p.waitForSelector('.hl-card');assert(await p.locator('.hl-card').count()>0);
 await q.fill('zzzz123');assert.equal(await p.locator('.hl-card').count(),0);
 await p.click('[data-h-reset]');
 await p.locator('#hl-options').evaluate(el=>el.open=true);
 await p.selectOption('[data-h-filter=tradition]','imami');await fits();
 await p.locator('.hl-card a[href="#hadith/wisdom_h_kafi_2_4_24_10"]').press('Enter');await p.waitForSelector('.hl-full');
 assert.equal(await p.locator('.hl-full b').count(),2);await fits();
 await p.goBack();await p.waitForSelector('.hl-card');assert.equal(await p.locator('.hl-card').count(),1+supplement.filter(x=>x.collection==='al_kafi').length);
 await p.click('[data-h-reset]');
 await p.selectOption('[data-h-filter=collection]','itreb');
 await p.click('.hl-card a');await p.waitForSelector('.hl-full');assert.equal(await p.locator('.hl-full .arabic').count(),0);
 await p.click('.hl-full a[href="#hadith"]');await p.click('[data-h-reset]');
 await p.selectOption('[data-h-filter=topic]','family');assert(await p.locator('.hl-card').count()>=5);
 await p.click('[data-h-reset]');
 console.log('PASS',width,lang);
 }}
 for(const lang of ['ru','tg']){
   await p.click('[data-language='+lang+']');
   for(const x of items){
     await go('#hadith/'+x.id);
     await p.waitForFunction(title=>document.querySelector('.hl-full h1')?.textContent===title,lang==='ru'?(x.titleRu||old.find(o=>o.id===x.id).titleRu):x.titleTg);
     assert.deepEqual(await p.locator('.hl-links a').evaluateAll(as=>as.map(a=>a.hash)),x.quran.ayahs.map(k=>'#quran/'+k));
     assert.equal(await p.locator('.hl-full b').count(),x.grades.length);
     assert.equal(await p.locator('.hl-full .arabic').count(),x.type==='hadith'?1:0);
     if(x.textKind==='selected_excerpt')assert((await p.textContent('.hl-full')).includes(lang==='ru'?'Отрывок':'Порча'));
   }
 }
 await go('#hadith/wisdom_history_zayd_review');await p.waitForSelector('.hl-full',{state:'detached'});
 assert(!await p.locator('.hl-full').count());
 await go('#hadith');await p.waitForSelector('#hl-query');
 for(const [q,n] of [['1',1],['5642',1],['2759b',1],['2/4/24/10',1],['Абӯҳурайра',1],['Саҳеҳи Бухорӣ',50]]){
   await p.fill('#hl-query',q);const len=await p.locator('.hl-card').count();
   if(q==='Абӯҳурайра')assert(len>=1);else if(q==='Саҳеҳи Бухорӣ'){assert.equal(len,total>68?24:n,q);assert.match(await p.locator('#hl-count').innerText(),new RegExp(' · '+(50+supplement.filter(x=>x.collection==='bukhari').length)+'$'));}else assert.equal(len,n,q);
 }
 await p.fill('#hl-query','хадис');
 const card=p.locator('.hl-card a').nth(total>68?20:30);await card.scrollIntoViewIfNeeded();
 const y=await p.evaluate(()=>scrollY);assert(y>0);await card.click();await p.waitForSelector('.hl-full');
 await p.goBack();await p.waitForSelector('.hl-card');assert(Math.abs(await p.evaluate(()=>scrollY)-y)<6);
 assert.equal(await p.inputValue('#hl-query'),'хадис');
 await clickNav(p,'library');await p.fill('#search','6014');await p.click('#hadith-hits a');
 await p.waitForSelector('.hl-full');
 await p.click('a[href="#quran/4:36"]');await p.waitForSelector('[data-reading-ayah="4:36"]');
 await p.goBack();await p.waitForSelector('.hl-full');
 await go('#wisdom_h_bukhari_6007');await p.waitForSelector('.hl-full a[href*="bukhari:6007"]');
 await p.click('#qSearchBtn');await p.fill('#search','6014');await p.press('#search','Enter');await p.click('.site-hit[href="#hadith/wisdom_h_bukhari_6014"]');
 await p.waitForSelector('.hl-full');
 await p.goto(base+'family-filial-duties.html');await p.click('a[href*="#hadith/"]');await p.waitForSelector('.hl-full');
 await clickNav(p,'library');await p.fill('#search','Намерение');await p.click('[data-open="lib:basics_intention"]');
 await p.click('#detail a[href="#hadith/wisdom_h_bukhari_1"]');await p.waitForSelector('.hl-full');
 await p.goto(base+'#beginner');await p.waitForSelector('.beginner-overview');
 await p.evaluate(()=>navigator.serviceWorker.ready);
 await ctx.setOffline(true);
 await p.reload();await p.waitForSelector('.beginner-overview');
 await go('#hadith');await p.waitForSelector('.hl-card');
 await p.reload();await p.waitForSelector('.hl-card');
 await p.fill('#hl-query','6014');await p.click('.hl-card a');
 await p.click('a[href="#quran/4:36"]');await p.waitForSelector('[data-reading-ayah="4:36"]');
 await p.reload();await p.waitForSelector('[data-reading-ayah="4:36"]');
 for(const k of verses){
   await go('#quran/'+k);
   await p.waitForSelector('[data-reading-ayah="'+k+'"] .verse-arabic');
   assert(/[\u0600-\u06ff]/u.test(await p.textContent('[data-reading-ayah="'+k+'"] .verse-arabic')),k+' Arabic text in offline mode');
 }
 console.log('PASS all 72 offline ayahs');
 assert.deepEqual(errors,[]);console.log('PASS navigation, keyboard, search, PWA offline, Quran');
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
