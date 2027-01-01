'use strict';
const {clickNav}=require('./navigation-action.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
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
 const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 const search=async q=>{
  await p.fill('#search',q);
  await p.press('#search','Enter');
 };
 await p.addInitScript(()=>performance.setResourceTimingBufferSize(2000));await p.goto(base,{waitUntil:'networkidle'});
 await p.click('#qSearchBtn');
 assert(await p.locator('#search').evaluate(el=>document.activeElement===el));
 assert(!await p.evaluate(()=>performance.getEntriesByType('resource').some(x=>x.name.includes('/data/quran/')&&x.name.endsWith('.json'))));
 const start=Date.now();
 await search('аль-Джухфы');
 await p.waitForSelector('.site-hit');
 console.log('first',Date.now()-start,await p.locator('.site-hit').first().innerText());
 await p.waitForFunction(()=>!siteSearch.stats().pending.length,null,{timeout:90000});
 console.log('all',Date.now()-start);
 const chunks=await p.evaluate(()=>performance.getEntriesByType('resource').filter(x=>x.name.includes('data/quran/')&&x.name.endsWith('json')).map(x=>x.name));
 assert.equal(chunks.length,new Set(chunks).size);console.log('unique blocks',chunks.length);
 const stats=await p.evaluate(()=>siteSearch.stats(true)); console.log(stats);
 assert.deepEqual(stats.errors,[]);
 assert.equal(stats.counts.verses,6236);assert.equal(stats.counts.surahs,114);
 assert.equal(Object.keys(stats.categories).length,18);
 assert.equal(stats.categories.hadith,68+(require('../data/hadith.json').directory||[]).length);
 assert.equal(stats.categories.people,41);
 assert.equal(stats.categories.about,2);
 assert.deepEqual([stats.categories.aqida,stats.categories.ethics,stats.categories.seerah,stats.categories.afterlife],[9,12,14,12]);
 const back=async q=>{
   await p.goBack();await p.waitForSelector('#site-filter');
   await p.waitForFunction(v=>document.querySelector('#search')?.value===v,q);
 };
 assert((await p.locator('.site-hit').first().getAttribute('data-result')).includes('paragraph-when_where'));
 assert(await p.locator('.site-hit').first().evaluate(el=>document.activeElement===el),'first result focus');await p.keyboard.press('Enter');await p.waitForSelector('#detail #paragraph-when_where');
 assert(await p.locator('#paragraph-when_where').evaluate(el=>el===document.activeElement));
 await back('аль-Джухфы');
 await p.waitForSelector('.site-hit');
 for(const [category,q] of Object.entries({name:'Аллах',dua:'Когда болит тело',prophet:'Идрис',caliph:'Абу Бакр',history:'АЛЬ ДЖУХФЫ',people:'Хадиджа',hadith:'6014',family:'Уважение, любовь',beginner:'Карта пяти столпов',study:'Намерение',story:'Юсуф',about:'проект',tools:'кибла',quran:'ٱللَّهُ'})){
   await p.selectOption('#site-filter',category);await search(q);
   assert(await p.locator('.site-hit').count(),category+' '+q);
   console.log(category,(await p.locator('.site-hit').first().getAttribute('data-result')));
 }
 await p.selectOption('#site-filter','');
 for(const q of ['','zzzqqxxqqq','wisdom_history_zayd_review']){
   await search(q);assert.equal(await p.locator('.site-hit').count(),0,q);
 }
 assert(await p.evaluate(()=>{const prev=query;query='аль-Джухфы';const found=textSearch(history.find(x=>x.id==='event_ghadir_khumm'));query=prev;return found}));
 for(const ref of ['2:255','٢:٢٥٥','۲:۲۵۵']){
   await search(ref);await p.waitForSelector('[data-reading-ayah="2:255"]');
   await back(ref);
 }
 await p.selectOption('#site-filter','people');await search('Хадиджа');
 await p.locator('.site-hit').filter({hasText:'Хадиджа'}).first().click();await p.waitForSelector('#detail .detailtitle');assert.match(await p.locator('#detail .detailtitle').textContent(),/Хадидж/i);await back('Хадиджа');
 await p.selectOption('#site-filter','about');
 for(const q of ['источник','манбаъ']){
   await search(q);
   assert(await p.locator('.site-hit').count()>0);
   assert(!(await p.locator('#site-results').innerText()).includes('NaFaS-Bek'));
 }
 await search('NaFaS-Bek');assert.equal(await p.locator('.site-hit').count(),0);
 await p.selectOption('#site-filter','');
 await search('қибла');await p.locator('.site-hit[data-result*=".pc-q"]').click();await p.waitForSelector('.pc-q:focus');
 await back('қибла');
 await search('Карта пяти столпов');await p.locator('.site-hit[data-result*="five-pillars-1"]').first().click();await p.waitForSelector('#course-five-pillars-1:focus');
 await back('Карта пяти столпов');
 await p.selectOption('#site-filter','story');await search('Юсуф');
 const staticHit=p.locator('a.site-hit[href*="#site-part-"]').first();
 await staticHit.click();await p.waitForURL(/stories.*#site-part-/);
 await p.waitForFunction(()=>document.activeElement.tabIndex===-1&&document.activeElement!==document.body);
 assert.match(await p.evaluate(()=>document.activeElement.textContent),/юсуф/i);
 await back('Юсуф');
 await p.selectOption('#site-filter','');
 await search('аль-Джухфы');
 await p.waitForFunction(()=>!siteSearch.stats().pending.length,null,{timeout:90000});
 const timing=await p.evaluate(()=>{
   const input=document.querySelector('#search'),times=[];
   const terms=['аль-Джухфы','صراط','раҳмат','календарь','милосердие','терпение','الحمد','Аллах'];
   for(let i=0;i<24;i++){
     input.value=terms[i%terms.length];input.dispatchEvent(new Event('input',{bubbles:true}));
     const t=performance.now();siteSearch.run();times.push(performance.now()-t);
   }
   return times.sort((a,b)=>a-b);
 });
 console.log('ms warm',timing[11],timing[22],timing[23]);
 for(const width of [320,390,1280]){
  await p.setViewportSize({width,height:844});
  for(const lang of ['ru','tg']){
   await p.click('[data-language='+lang+']');
   for(let i=0;i<2;i++){
    await p.click('#themeBtn');
    await search(lang==='ru'?'аль-Джухфы':'раҳмат');
    assert(await p.locator('.site-hit').count());
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
   }
  }
 }
 await p.selectOption('#site-filter','quran');
 const phrase=await p.evaluate(async()=>{const r=quranIndex().find(x=>x.number===2);return (await fetchRange(r,255)).get(255).note.ru.slice(0,86)});
 await search(phrase);await p.locator('.site-hit').filter({hasText:'2:255'}).first().click();
 await p.waitForSelector('[data-commentary="2:255"] .bodycopy:focus');
 await back(phrase);await p.selectOption('#site-filter','');
 await p.selectOption('#site-filter','hadith');
 for(const number of ['6014','٦٠١٤','۶۰۱۴']){
   await search(number);await p.waitForSelector('.site-hit[href="#hadith/wisdom_h_bukhari_6014"]');
   assert.equal(await p.locator('.site-hit').count(),1,number+' exact transmission number');
 }
 await search('добрососедство');
 await p.waitForSelector('.site-hit[href="#hadith/wisdom_h_kafi_2_4_24_10"]');
 await search('6014');await p.waitForSelector('.site-hit[href="#hadith/wisdom_h_bukhari_6014"]');
 assert.equal(await p.locator('.site-hit').count(),1);
 await p.locator('.site-hit').click();await p.waitForSelector('.hl-full');
 await p.locator('.hl-full a[href="#quran/4:36"]').click();await p.waitForSelector('[data-reading-ayah="4:36"]');
 await p.goBack();await p.waitForSelector('.hl-full');
 await back('6014');await p.selectOption('#site-filter','');
 await clickNav(p,'quran');await p.waitForSelector('#q-topic');
 await search('1:7');await p.waitForSelector('[data-reading-ayah="1:7"]');
 assert.deepEqual(errors,[]);
 console.log('PASS categories, anchors, filters, keyboard, layout, real hadith provider');
 const offline=await browser.newContext(),o=await offline.newPage();
 await o.goto(base);
 await o.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
 console.log('SW active');await offline.setOffline(true);
 await o.reload();await o.click('#qSearchBtn');await o.fill('#search','аль-Джухфы');
 await o.waitForSelector('.site-hit');
 await o.waitForFunction(()=>!siteSearch.stats().pending.length,null,{timeout:90000});
 assert.deepEqual(await o.evaluate(()=>siteSearch.stats().errors),[]);
 await o.locator('.site-hit[data-result*="event_ghadir_khumm"][data-result*="paragraph-when_where"]').first().click();
 await o.waitForSelector('#detail #paragraph-when_where:focus');
 await o.goBack();await o.waitForSelector('#site-filter');
 await o.selectOption('#site-filter','hadith');await o.fill('#search','6014');await o.press('#search','Enter');
 await o.waitForSelector('.site-hit[href="#hadith/wisdom_h_bukhari_6014"]');
 assert.equal(await o.locator('.site-hit').count(),1,'Offline exact transmission number');
 await o.locator('.site-hit[href="#hadith/wisdom_h_bukhari_6014"]').click();await o.waitForSelector('.hl-full');
 await o.locator('.hl-full a[href="#quran/4:36"]').click();await o.waitForSelector('[data-reading-ayah="4:36"] .verse-arabic');
 await o.click('#qSearchBtn');await o.selectOption('#site-filter','quran');await o.fill('#search','۲:۲۵۵');await o.press('#search','Enter');await o.waitForSelector('[data-reading-ayah="2:255"]');
 console.log('PASS offline');

 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
