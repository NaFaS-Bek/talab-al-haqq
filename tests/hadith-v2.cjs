'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const d=require('../data/hadith.json'),old=require('../data/content.json').wisdom_hadith.items;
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
 const {partition}=await import('../tool/pack_hadith.mjs');
 const bank=[...d.additions,...d.items];
 const supplement=d.directory||[];
 const inputs=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):[],admitted=Array.from({length:d.packCount||0},(_,i)=>require('../data/hadith-'+(i+1)+'.json')).flat();
 assert.equal(admitted.length,supplement.length);
 assert(admitted.every(x=>x.reviewStatus==='editorial_reviewed'&&x.published===true&&x.expertReview===null&&x.publicationApproval));
 const printed=admitted.find(x=>x.id==='wisdom_h_bukhari_5999');
 assert(printed&&printed.arabicText==='لَلَّهُ أَرْحَمُ بِعِبَادِهِ مِنْ هَذِهِ بِوَلَدِهَا');
 assert.equal(printed.sourceEdition.url,'https://upload.wikimedia.org/wikipedia/commons/b/be/Bukhari_08.pdf#page=11');
 if(supplement.length){
  assert.equal(supplement.length,51);
  const baseCatalog={topics:d.topics,additions:d.additions,items:d.items};
  const regenerated=partition(baseCatalog,admitted);
  assert.deepEqual(regenerated.catalog,d);
  assert.deepEqual(regenerated.index, Object.assign(Object.create(null),require('../data/hadith-search.json')));
  assert.deepEqual(regenerated.chunks.flat(),admitted);
  const sample=admitted[0];
  for(const override of [{published:false},{hidden:true},{reviewStatus:'draft'},{reviewStatus:'hold_for_source_review'},{publicationApproval:null},{expertReview:{claimed:true}}]){
   assert.equal(partition(baseCatalog,[{...sample,...override}]).catalog.directory.length,0);
  }
  for(const x of admitted){
   assert.equal(x.sourceTerms,x.collection==='al_kafi'?'https://thaqalayn.com/terms':'https://sunnah.com/about');
   if(x.collection==='al_kafi'){assert.equal(x.sourceLicense,'https://creativecommons.org/licenses/by/4.0/');assert.deepEqual(x.grades.map(g=>g.value),['مجهول','صحيح']);}
  }
 }
 if(inputs.length){
  assert.equal(inputs.length,51);
  assert(inputs.every(x=>x.published===false&&x.reviewStatus==='draft'));
  assert.equal(partition({topics:d.topics,additions:d.additions,items:d.items},inputs).chunks.length,0);
  for(const x of inputs){
   for(const k of ['meaning','title','comment','narrator'])for(const lang of ['Ru','Tg'])assert(x[k+lang]?.trim());
   assert(x.arabicText&&x.grades.length&&x.locator&&x.sourceUrl);
  }
 }
 const ids=new Set([...bank,...supplement].map(x=>x.id));
 assert.equal(ids.size,68+supplement.length);
 const storage={nfs_favs:'["lib:basics_faith"]',nfs_quran_bookmarks_v1:'["2:255"]',nfs_beginner_read_v1:'["five-pillars"]'};
 await p.goto(base+'#hadith');
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
 await p.waitForSelector('.hl-card');
 await p.evaluate(s=>Object.assign(localStorage,s),storage);
 await ctx.setOffline(true);await p.reload();await p.waitForSelector('.hl-card');
 const c=p.locator('.hl-card'),q=p.locator('#hl-query');
 for(const width of [320,390,1280,1920]){
  await p.setViewportSize({width,height:860});
  for(const lang of ['ru','tg']){
   await p.click('[data-language='+lang+']');
   for(let j=0;j<2;j++){
    await p.click('#themeBtn');
    await p.click('[data-h-mode=topic]');await p.click('[data-h-reset]');await fits();
    await p.focus('[data-h-mode=books]');await p.keyboard.press('Enter');
    assert.equal(await p.locator('.hl-book').count(),4);await fits();
    await p.click('[data-h-book=bukhari]');assert.equal(await c.count(),24);await fits();
    await p.click('[data-h-page="2"]');assert.equal(await p.inputValue('#hl-page'),'2');
    const card=c.first().locator('a'),href=await card.getAttribute('href');
    await card.press('Enter');await p.waitForSelector('.hl-full');await fits();
    await p.goBack();await p.waitForSelector('#hl-page');assert.equal(await p.inputValue('#hl-page'),'2');
    assert.equal(await card.getAttribute('href'),href);assert.equal(await p.inputValue('[data-h-filter=collection]'),'bukhari');
    await p.click('[data-h-book=itreb]');assert.equal(await c.count(),1);
    await p.click('[data-h-book=al_kafi]');await q.fill('۲/۴/۲۴/۱۰');
    assert.equal(await c.count(),1);await fits();
    await p.click('[data-h-reset]');
   }
   console.log('PASS',width,lang,'light/dark offline');
  }
 }
 await p.click('[data-h-mode=topic]');
 for(const [needle,id] of [['٦٠١٤','bukhari_6014'],['۲/۴/۲۴/۱۰','kafi_2_4_24_10'],['2759b','muslim_2759']]){
  await q.fill(needle);assert.equal(await c.count(),1);assert((await c.locator('a').getAttribute('href')).includes(id));
 }
 for(const term of ['Абӯҳурайра','милосердие','جبريل']){
  await q.fill(term);await p.waitForSelector('.hl-card');
 }
 await p.click('[data-h-reset]');
 const rows=await p.evaluate(()=>hadithLibrary.publicSearchRows());
 assert.equal(rows.length,ids.size);assert.equal(new Set(rows.map(x=>x.href)).size,ids.size);
 await p.click('#qSearchBtn');await p.selectOption('#site-filter','hadith');
 for(const [term,id] of [['٢/٤/٢٤/١٠','kafi_2_4_24_10'],['۶۰۱۴','bukhari_6014'],['جبريل','bukhari_6014'],...(supplement.length?[['2699a','muslim_2699a']]:[])]){
  await p.fill('#search',term);await p.press('#search','Enter');
  await p.click('.site-hit[href="#hadith/wisdom_h_'+id+'"]');await p.waitForSelector('.hl-full');
  await p.goBack();await p.waitForSelector('#site-filter');
 }
 if(supplement.length){
  assert.equal(supplement.length,admitted.length);
  await p.reload();await p.waitForSelector('#site-filter');
  await go('#'+admitted[0].id);await p.waitForSelector('.hl-full');
  for(const lang of ['ru','tg']){
   await p.click('[data-language='+lang+']');
   for(const x of admitted){
    await go('#hadith/'+x.id);
    await p.waitForFunction(t=>document.querySelector('.hl-full h1')?.textContent===t,x[lang==='tg'?'titleTg':'titleRu']);
    assert.equal(await p.locator('.hl-full b').count(),x.grades.length);
    assert.match(await p.locator('.hl-full .hl-review-status').innerText(),lang==='ru'?/Независимая экспертиза не проведена/:/Арзёбии мустақил анҷом нашудааст/);
    assert.equal(await p.locator('.hl-full a[href="'+x.sourceTerms+'"]').count(),1);
    assert.equal(await p.locator('.hl-full a[href="'+x.sourceUrl+'"]').count()>=1,true);
    if(x.sourceEdition){assert.equal(await p.locator('.hl-full a[href="'+x.sourceEdition.url+'"]').count(),1);assert.match(await p.locator('.hl-full a[href="'+x.sourceEdition.url+'"]').innerText(),lang==='ru'?/том 8, стр. 8/:/ҷилди 8, саҳ. 8/);}
    const k=x.quran.ayahs[0];await p.click('.hl-links a[href="#quran/'+k+'"]');
    await p.waitForSelector('[data-reading-ayah="'+k+'"] .verse-arabic');
   }
   console.log('PASS',admitted.length,'reader links',lang);
  }
 }
 for(const [k,v] of Object.entries(storage))assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
 assert.deepEqual(errors,[]);console.log('PASS offline, search, state',ids.size);
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
