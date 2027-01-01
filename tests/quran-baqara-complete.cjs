const {clickNav}=require('./navigation-action.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const {surahStudies,quranCore}=vm.runInNewContext(['catalog','core'].map(n=>fs.readFileSync('data/quran/'+n+'.js','utf8')).join('\n')+';({surahStudies,quranCore})');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:840},serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
 await page.locator('#screen .hero h1').waitFor();
 await page.locator('#talab-lang-switch [data-language="tg"]').click();
 await clickNav(page,'quran');
 assert.equal(await page.locator('#screen [data-ayah]').count(),114);
 await page.selectOption('#q-topic','patience');assert.equal(await page.locator('#screen [data-ayah="2:1"]').count(),1);
 await page.selectOption('#q-topic','');await page.locator('#search').fill('ҳасад');await page.waitForSelector('[data-verse-results][data-ready]');
 assert.deepEqual(await page.locator('#screen .verse-hit').evaluateAll(x=>x.map(e=>e.dataset.ayah)),['2:90','2:109','4:54','45:17','48:15','59:9','113:5']);
 await page.locator('#search').fill('');
 const study=surahStudies.q_surah_2;const keys=[...study.ranges.flatMap(r=>[r.from,r.to]),249,255,281,286]; const blocks=new Set();
 page.on('request',r=>{if(/batch73-s2-.*\.json/.test(r.url()))blocks.add(r.url())});
 for(const v of [...new Set(keys)]){
  const key='2:'+v; const range=study.ranges.find(x=>x.from<=v&&v<=x.to);
  const verse=quranCore[key]||JSON.parse(fs.readFileSync('data/quran/'+range.file+'.json')).verses[key];
  await page.fill('#search',key);await page.press('#search','Enter');await page.waitForSelector('[data-commentary="'+key+'"] a');
  assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),verse.ar,key);
  assert.equal(await page.locator('[data-current-ayah] .verse-translation').textContent(),verse.tg,key);
  assert.equal(await page.locator('[data-commentary] .bodycopy').textContent(),verse.note.tg,key);
  assert.equal(await page.locator('[data-commentary] a').getAttribute('href'),'https://quran.com/'+key+'/tafsirs/'+verse.note.source);
  await page.locator('#talab-lang-switch [data-language="ru"]').click();
  assert.equal(await page.locator('[data-current-ayah] .verse-translation').textContent(),verse.ru,key);
  assert.equal(await page.locator('[data-commentary] .bodycopy').textContent(),verse.note.ru,key);
  await page.locator('[data-range] summary').click();await page.waitForSelector('[data-range-body] .arabic');
  const start=Math.floor((v-1)/10)*10+1;
  assert.equal(await page.locator('[data-range-start]').count(),29,key);
  assert.equal(await page.locator('[data-range-start][aria-pressed=true]').getAttribute('data-range-start'),String(start),key);
  assert.equal(await page.locator('[data-range-body] .arabic').count(),start===281?6:10,key);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow');
  await page.locator('#talab-lang-switch [data-language="tg"]').click();await page.click('[data-q-list]');
 }
 assert.equal(blocks.size,15); assert.deepEqual(errors,[]);
 console.log('Baqara',width,'15 ranges, 29 selectable pages,',new Set(keys).size,'verses, RU/TG PASS');
 await page.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
