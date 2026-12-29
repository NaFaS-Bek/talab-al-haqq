'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const vm=require('node:vm');
const rows=require('../data/pronunciation/112-114.json');
const pack='data/pronunciation/112-114.json';
const packHash=crypto.createHash('sha256').update(fs.readFileSync(pack)).digest('hex');
assert.equal(packHash,'ee283f0ad18bc92e8bb52755434a58d108651b1b313f11f8b3008f8a376e2bd7','Exact Codex input bytes');
const counts={112:4,113:5,114:6};
assert.deepEqual(rows.map(x=>[x.surah,x.ayah]),Object.entries(counts).flatMap(([s,n])=>Array.from({length:n},(_,i)=>[Number(s),i+1])));
for(const x of rows) {
  assert(x.ru&&x.tg&&x.ru!==x.tg&&x.notes);
  assert(!/[қҳғҷ]/i.test(x.ru)&&!x.tg.includes('аа'));
  assert.equal(x.links.ayah,`https://quran.com/${x.surah}/${x.ayah}`);
  assert.equal(x.links.word_by_word,`https://corpus.quran.com/wordbyword.jsp?chapter=${x.surah}&verse=${x.ayah}`);
  assert.equal(x.links.tajweed,`https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=${x.surah}`);
  assert.equal(x.links.recitation_husary,`https://everyayah.com/data/Husary_128kbps/${x.surah}${String(x.ayah).padStart(3,'0')}.mp3`);
}
const release=JSON.parse(fs.readFileSync('sw.js','utf8').match(/^const RELEASE = (.*);$/m)[1]);
assert.equal(release.resources[pack],packHash);
const source=fs.readFileSync('quran.js','utf8');
(async()=>{
  let requests=0,mode='bad',lang='ru';
  const context=vm.createContext({document:{addEventListener(){}},isTajik:()=>lang==='tg',clean:x=>String(x),fetch:async(url)=>{
    requests++;assert.equal(url,pack);
    if(mode==='bad') return {ok:false};
    if(mode==='invalid')return{ok:true,json:async()=>rows.slice(0,14)};
    return{ok:true,json:async()=>rows};
  }});
  vm.runInContext(source,context);
  const evalJS=s=>vm.runInContext(s,context);
  assert.equal(await evalJS('loadShortReading(2)'),null);
  assert.equal(requests,0);
  assert.equal(evalJS('hasCyrillicReading(2)'),false);
  assert.equal(evalJS('hasCyrillicReading(1)'),true);
  assert.equal(evalJS('fatihaLine(112,1)'),'');
  await assert.rejects(evalJS('loadShortReading(112)'));
  mode='invalid';await assert.rejects(evalJS('loadShortReading(113)'));
  mode='good';await Promise.all([evalJS('loadShortReading(112)'),evalJS('loadShortReading(114)')]);
  assert.equal(requests,3);
  assert.equal((await evalJS('loadShortReading(113)')).size,15);
  assert.equal(requests,3);
  for(const row of rows) {
    lang='ru';assert(evalJS(`fatihaLine(${row.surah},${row.ayah})`).includes(row.ru));
    lang='tg';assert(evalJS(`fatihaLine(${row.surah},${row.ayah})`).includes(row.tg));
  }
  assert.equal(evalJS('fatihaLine(112,5)'),'');
  assert.match(evalJS('shortReadingGuide(114)'),/2, 4 ё 6/);
  assert(!evalJS('shortReadingGuide(113)').includes('2, 4 ё 6'));
  console.log('PASS 15 exact bilingual records, 60 exact sources, manifest, lazy retry/deduplication and localized guidance');
  if(process.env.SHORT_READING_STATIC==='1')return;
  const {chromium}=require('playwright');
  const browser=await chromium.launch();
  try{
    const offline=process.env.PILOT_OFFLINE==='1';
    for(const width of offline?[390]:[320,1280]){
      const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:offline?'allow':'block'});
      const page=await ctx.newPage();page.setDefaultTimeout(10000);
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      let packRequests=0;page.on('request',r=>{if(r.url().endsWith(pack))packRequests++});
      const el=s=>page.locator(s);
      await page.goto(process.env.PILOT_URL||'http://127.0.0.1:8765/');
      await el('#screen .hero h1').waitFor({timeout:30000});
      if(offline){
        await page.waitForFunction(()=>navigator.serviceWorker?.controller && document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',null,{timeout:120000});
        await ctx.setOffline(true);
        await page.reload({waitUntil:'domcontentloaded'});
      }else{
        assert.equal(packRequests,0,'No pronunciation request on home');
        let failOnce=true;
        await page.route('**/data/pronunciation/112-114.json',route=>{
          if(failOnce){failOnce=false;return route.abort();}
          return route.continue();
        });
      }
      await el('#qSearchBtn').click();
      await el('#search').fill('112:1');await el('#search').press('Enter');
      await el('[data-commentary="112:1"] a').waitFor({state:'attached'});
      if(!offline){
        const retry=el('[data-short-reading-retry]');await retry.waitFor();
        assert(await el('[data-current-ayah] .verse-arabic').isVisible());
        await retry.click();
      }
      const line=el('[data-current-ayah] .q-fatiha-hint');
      const toggle=el('.q-fatiha-toggle');
      await line.waitFor();assert.equal(await line.textContent(),rows[0].ru);
      assert.equal(await toggle.getAttribute('aria-pressed'),'true');
      await toggle.click();assert(!await line.isVisible());await toggle.click();assert(await line.isVisible());
      const tools=el('[data-reader-tools]');
      const open=async()=>{if(!await tools.evaluate(t=>t.open))await tools.locator('summary').click()};
      await open();await el('#q-reader-mode').selectOption('arabic');assert(!await line.isVisible());assert(!await toggle.isVisible());
      await el('#q-reader-mode').selectOption('study');assert(await line.isVisible());
      for(const lng of ['ru','tg']){
        if(lng==='tg')await el('[data-language="tg"]').click();
        for(const [surah,n] of Object.entries(counts)){
          await open();await el('#q-jump-surah').selectOption(surah);await el('#q-jump-form button').click();
          await el(`[data-current-ayah="${surah}:1"]`).waitFor();
          await el('[data-commentary] a').waitFor({state:'attached'});
          await line.waitFor();
          const expected=rows.filter(x=>x.surah===Number(surah));
          assert.equal(await line.textContent(),expected[0][lng]);
          assert.deepEqual(await el('[data-current-ayah] .verse-card').evaluate(node=>Array.from(node.children).slice(1).map(n=>n.className)),['arabic verse-arabic','bodycopy q-fatiha-hint','verse-translation']);
          await el('[data-range] summary').click();
          const all=el('[data-range-body] .q-fatiha-hint');await all.first().waitFor();
          assert.equal(await all.count(),n);
          assert.deepEqual(await all.allTextContents(),expected.map(x=>x[lng]));
          const ar=await page.evaluate(s=>Array.from({length:Number(s[1])},(_,i)=>quranCore[s[0]+':'+(i+1)].ar),[surah,n]);
          assert.deepEqual(await el('[data-range-body] .verse-arabic').allTextContents(),ar);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
          await el('[data-range] summary').click();
          await el('[data-neighbors] summary').click();
          const next=el('[data-adjacent] .q-fatiha-hint');await next.waitFor();
          assert.equal(await next.textContent(),expected[1][lng]);
        }
      }
      await open();await el('#q-jump-surah').selectOption('2');await el('#q-jump-form button').click();
      await el('[data-current-ayah="2:1"]').waitFor();assert.equal(await toggle.count(),0);
      assert.deepEqual(errors,[]);
      if(!offline)assert.equal(packRequests,2,'Failed first request and successful retry, one shared cache');
      console.log('PASS short-surah reading '+width+'px '+(offline?'offline':'online')+' RU/TG, all verses, toggles, retry, no homepage fetch, no other surah leakage');
      await ctx.close();
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
