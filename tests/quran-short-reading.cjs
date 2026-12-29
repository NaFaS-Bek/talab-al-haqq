'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const vm=require('node:vm');
const rows112=require('../data/pronunciation/112-114.json');
const rows109=require('../data/pronunciation/109-111.json');
const rows106=require('../data/pronunciation/106-108.json');
const rows103=require('../data/pronunciation/103-105.json');
const rows101=require('../data/pronunciation/101-102.json');
const rows99=require('../data/pronunciation/99-100.json');
const rows97=require('../data/pronunciation/97-98.json');
const rows96=require('../data/pronunciation/96.json');
const rows94=require('../data/pronunciation/94-95.json');
const rows93=require('../data/pronunciation/93.json');
const rows92=require('../data/pronunciation/92.json');
const rows91=require('../data/pronunciation/91.json');
const rows90=require('../data/pronunciation/90.json');
const rows89=require('../data/pronunciation/89.json');
const rows88=require('../data/pronunciation/88.json');
const rows87=require('../data/pronunciation/87.json');
const rows86=require('../data/pronunciation/86.json');
const rows85=require('../data/pronunciation/85.json');
const rows69=require('../data/pronunciation/69.json');
const rows70=require('../data/pronunciation/70.json');
const rows71=require('../data/pronunciation/71.json');
const rows72=require('../data/pronunciation/72.json');
const rows73=require('../data/pronunciation/73.json');
const rows74=require('../data/pronunciation/74.json');
const rows75=require('../data/pronunciation/75.json');
const rows76=require('../data/pronunciation/76.json');
const rows77=require('../data/pronunciation/77.json');
const rows78=require('../data/pronunciation/78.json');
const rows79=require('../data/pronunciation/79.json');
const rows80=require('../data/pronunciation/80.json');
const rows84=require('../data/pronunciation/84.json');
const rows83=require('../data/pronunciation/83.json');
const rows82=require('../data/pronunciation/82.json');
const rows81=require('../data/pronunciation/81.json');
const pack='data/pronunciation/112-114.json', pack2='data/pronunciation/109-111.json', pack3='data/pronunciation/106-108.json', pack4='data/pronunciation/103-105.json', pack5='data/pronunciation/101-102.json', pack6='data/pronunciation/99-100.json', pack7='data/pronunciation/97-98.json', pack8='data/pronunciation/96.json', pack9='data/pronunciation/94-95.json', pack10='data/pronunciation/93.json', pack11='data/pronunciation/92.json', pack12='data/pronunciation/91.json', pack13='data/pronunciation/90.json', pack14='data/pronunciation/89.json', pack15='data/pronunciation/88.json', pack16='data/pronunciation/87.json', pack17='data/pronunciation/86.json', pack18='data/pronunciation/85.json';
const counts={69:52,70:44,71:28,72:28,73:20,74:56,75:40,76:31,77:50,78:40,79:46,80:42,81:29,82:19,83:36,84:25,85:22,86:17,87:19,88:26,89:30,90:20,91:15,92:21,93:11,94:8,95:8,96:19,97:5,98:8,99:8,100:11,101:11,102:8,103:3,104:9,105:5,106:4,107:7,108:3,109:6,110:3,111:5,112:4,113:5,114:6};
const rows=[...rows69,...rows70,...rows71,...rows72,...rows73,...rows74,...rows75,...rows76,...rows77,...rows78,...rows79,...rows80,...rows81,...rows82,...rows83,...rows84,...rows85,...rows86,...rows87,...rows88,...rows89,...rows90,...rows91,...rows92,...rows93,...rows94,...rows96,...rows97,...rows99,...rows101,...rows103,...rows106,...rows109,...rows112];
const dataset=new Map([[pack,rows112],[pack2,rows109],[pack3,rows106],[pack4,rows103],[pack5,rows101],[pack6,rows99],[pack7,rows97],[pack8,rows96],[pack9,rows94],[pack10,rows93],[pack11,rows92],[pack12,rows91],[pack13,rows90],[pack14,rows89],[pack15,rows88],[pack16,rows87],[pack17,rows86],[pack18,rows85],['data/pronunciation/69.json',rows69],['data/pronunciation/70.json',rows70],['data/pronunciation/71.json',rows71],['data/pronunciation/72.json',rows72],['data/pronunciation/73.json',rows73],['data/pronunciation/74.json',rows74],['data/pronunciation/75.json',rows75],['data/pronunciation/76.json',rows76],['data/pronunciation/77.json',rows77],['data/pronunciation/78.json',rows78],['data/pronunciation/79.json',rows79],['data/pronunciation/80.json',rows80],['data/pronunciation/81.json',rows81],['data/pronunciation/82.json',rows82],['data/pronunciation/83.json',rows83],['data/pronunciation/84.json',rows84]]);
const hashes=new Map([[pack,'ee283f0ad18bc92e8bb52755434a58d108651b1b313f11f8b3008f8a376e2bd7'],[pack2,'07714cfdedbf8fc6d105a7fbad3dc0623a4530e942b50f932b6d42c8f71c828c'],[pack3,'75a00d6e62853b77fca9b889a47e78bd110120643f7f9bc8a1f1a9b83fdbec72'],[pack4,'a3cd5237398789b8b0286de7fc5a1fc6d0f599a293ecbc15691fe6de831f1cac'],[pack5,'34b566951d9d67639263b50f94b2aa4ab799f21fd83d7da676fc649d0ac27ba5'],[pack6,'b2283eb6a465fa1335156df59e4b574fdcc5274ef70c1122f4c8521ca58bd592'],[pack7,'c5511ab4a935637544ea32e3e4026c854677befc078bf1207c074a5c381e2f68'],[pack8,'2b5daf51d8c6150f6004a97bef8123815b28791cb1c9cefa772fc6bcb90521fb'],[pack9,'4c1824bb2e1638848e7ffefb4b8a3aabc36cf83040be8293b9c9b072bafc490b'],[pack10,'5eb8b0de21b4b17cf43c54ed638f8781df53029fd25055431c76840a83e15131'],[pack11,'9a8287a7324b8f2c3261781d31f6d008efd45575fa325bb203d14e08bbdd7b9f'],[pack12,'d46e6b5abfff847dec75dfc249aa5d8b75f3cc4d44cc335747ce65c5c40f0d24'],[pack13,'d924f45c000e4e606be316c6849f49b9b43119ffaa6a7f88014069bcb61e35e6'],[pack14,'77b4222e81ab7669a6817906bafaa6bfcfd2c9cc6181050f6820bc64694349d0'],[pack15,'87423a1a850230f3af31f817a4f68c60d7113281fddb3c4f3948a2ca1ea86066'],[pack16,'8c286c3f015e5adaca5cc91b04f0a5b49e2b5e821f6e24c96b4bc43e59f7c002'],[pack17,'6f3b411400f0f3697f2b2082e90007e005343f5d17a8f326f0917f83fcc9205a'],[pack18,'9bdf697985994395299d9c30fc2e7cb060328d55c647f5dcac0a1a3dc94da691'],['data/pronunciation/69.json','70dfe8bede4b065642fff98c858415d1a582e37c57943bb47774f8394905ebd3'],['data/pronunciation/70.json','0ef0d2252afc99611a31f3b3ddf42ffb4d5d03bc42af0288d416917cbab38774'],['data/pronunciation/71.json','1e72093891fd3647aba24790d648ae65cd48acb1d432ebb966d03b7e31dbc9ae'],['data/pronunciation/72.json','a17a5cede8106e4da16153f0a27aff33cb337c3f3af0d9fe38f0051aa30fcf82'],['data/pronunciation/73.json','349b3d4eafd42f344eca918f1e340d6933243ac825197961128c4c5226758c19'],['data/pronunciation/74.json','22d5ecef855f66f390920fd04f31c1db4b41e4e244331af114334179f1c71cff'],['data/pronunciation/75.json','a1d0baddb54b4e39b331a4e3976299677945eb38a22ccfd1645c94fb6eb31080'],['data/pronunciation/76.json','d0370f1ba783f16a5124564c2191ac46ecbee0afb96c6adeb09bada6d91038d0'],['data/pronunciation/77.json','ba6f426a3018ec4c4f26f150baf9c727f99c10b83516f7c5bafd204d86eb9e39'],['data/pronunciation/78.json','b9cd686f690f16d0d7985666f94a92dfae34e2c6b9a7d0a55b5baa17ff3cd366'],['data/pronunciation/79.json','979f71439b0ccda0baeb7de87005ed508e02c6c11dea4cd89365731444f734ba'],['data/pronunciation/80.json','95cddc0687f0dcb5f898a37c07532681da69130503a40f816a7eaf15f96f1afc'],['data/pronunciation/81.json','eb869018ccf32ab49521861f8b64a3d8714f6d88ae1f35e1dbc836137f89da5e'],['data/pronunciation/82.json','42ce48b83235ac197898f35d646346ded4b823aed7206942ce950856933585cf'],['data/pronunciation/83.json','8441642d9f93fdb68b2e38474e79e2169dde81f03d2cde9420d06a6db5fe44bc'],['data/pronunciation/84.json','f82d41c12e17d69a0aef8f87d75b8cb861e2f3e4d63e808e07c5227c0f8a2f30']]);
for(const [path,expected] of hashes)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex'),expected,'Exact Codex input bytes '+path);
assert.deepEqual(rows.map(x=>[x.surah,x.ayah]),Object.entries(counts).flatMap(([s,n])=>Array.from({length:n},(_,i)=>[Number(s),i+1])));
for(const x of rows) {
  assert(x.ru&&x.tg&&x.notes);
  assert.equal(x.ru===x.tg,(x.surah===107&&x.ayah===1)||(x.surah===85&&[12,19].includes(x.ayah))||(x.surah===84&&x.ayah===22)||(x.surah===74&&[15,21,36].includes(x.ayah))||(x.surah===70&&x.ayah===22),'Reviewed equal RU/TG spelling is valid only when explicitly supplied');
  assert(!/[қҳғҷ]/i.test(x.ru)&&!x.tg.includes('аа'));
  assert.equal(x.links.ayah,`https://quran.com/${x.surah}/${x.ayah}`);
  assert.equal(x.links.word_by_word,`https://corpus.quran.com/wordbyword.jsp?chapter=${x.surah}&verse=${x.ayah}`);
  assert.equal(x.links.tajweed,`https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number=${x.surah}`);
  assert.equal(x.links.recitation_husary,`https://everyayah.com/data/Husary_128kbps/${String(x.surah).padStart(3,'0')}${String(x.ayah).padStart(3,'0')}.mp3`);
}
const release=JSON.parse(fs.readFileSync('sw.js','utf8').match(/^const RELEASE = (.*);$/m)[1]);
for(const [path,expected] of hashes)assert.equal(release.resources[path],expected);
const core=vm.runInNewContext(fs.readFileSync('data/quran/core.js','utf8')+';quranCore');
const catalog=vm.runInNewContext(fs.readFileSync('data/quran/catalog.js','utf8')+';surahStudies');
const originalArabic=Object.fromEntries(rows.map(({surah,ayah})=>{
 const key=surah+':'+ayah;
 const study=Object.values(catalog).find(s=>s.first.startsWith(surah+':'));
 const range=study.ranges.find(x=>x.from<=ayah&&ayah<=x.to);
 const chunk=require('../data/quran/'+range.file+'.json');
 return [key,core[key]?.ar||chunk.verses[key].ar];
}));
const source=fs.readFileSync('quran.js','utf8');
(async()=>{
  let requests=0,mode='bad',lang='ru';
  const context=vm.createContext({document:{addEventListener(){}},isTajik:()=>lang==='tg',clean:x=>String(x),fetch:async(url)=>{
    requests++;assert(dataset.has(url));
    if(mode==='bad') return {ok:false};
    if(mode==='invalid')return{ok:true,json:async()=>dataset.get(url).slice(0,-1)};
    return{ok:true,json:async()=>dataset.get(url)};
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
  assert.equal((await evalJS('loadShortReading(109)')).size,14);
  await Promise.all([evalJS('loadShortReading(110)'),evalJS('loadShortReading(111)')]);
  assert.equal(requests,4,'One separate request for next pack');
  assert.equal((await evalJS('loadShortReading(106)')).size,14);
  await Promise.all([evalJS('loadShortReading(107)'),evalJS('loadShortReading(108)')]);
  assert.equal(requests,5,'One separate request for third pack');
  assert.equal((await evalJS('loadShortReading(103)')).size,17);
  await Promise.all([evalJS('loadShortReading(104)'),evalJS('loadShortReading(105)')]);
  assert.equal(requests,6,'One separate request for fourth pack');
  assert.equal((await evalJS('loadShortReading(101)')).size,19);
  await evalJS('loadShortReading(102)');
  assert.equal(requests,7,'One separate request for fifth pack');
  assert.equal((await evalJS('loadShortReading(99)')).size,19);
  await evalJS('loadShortReading(100)');
  assert.equal(requests,8,'One separate request for sixth pack');
  assert.equal((await evalJS('loadShortReading(97)')).size,13);
  await evalJS('loadShortReading(98)');
  assert.equal(requests,9,'One separate request for seventh pack');
  assert.equal((await evalJS('loadShortReading(96)')).size,19);
  await evalJS('loadShortReading(96)');
  assert.equal(requests,10,'One separate request for eighth pack');
  assert.equal((await evalJS('loadShortReading(94)')).size,16);
  await evalJS('loadShortReading(95)');
  assert.equal(requests,11,'One separate request for ninth pack');
  assert.equal((await evalJS('loadShortReading(93)')).size,11);
  await evalJS('loadShortReading(93)');
  assert.equal(requests,12,'One separate request for tenth pack');
  assert.equal((await evalJS('loadShortReading(92)')).size,21);
  await evalJS('loadShortReading(92)');
  assert.equal(requests,13,'One separate request for eleventh pack');
  assert.equal((await evalJS('loadShortReading(91)')).size,15);
  await evalJS('loadShortReading(91)');
  assert.equal(requests,14,'One separate request for twelfth pack');
  assert.equal((await evalJS('loadShortReading(90)')).size,20);
  await evalJS('loadShortReading(90)');
  assert.equal(requests,15,'One separate request for thirteenth pack');
  assert.equal((await evalJS('loadShortReading(89)')).size,30);
  await evalJS('loadShortReading(89)');
  assert.equal(requests,16,'One separate request for pack 14');
  assert.equal((await evalJS('loadShortReading(88)')).size,26);
  await evalJS('loadShortReading(88)');
  assert.equal(requests,17,'One separate request for pack 15');
  assert.equal((await evalJS('loadShortReading(87)')).size,19);
  await evalJS('loadShortReading(87)');
  assert.equal(requests,18,'One separate request for pack 16');
  assert.equal((await evalJS('loadShortReading(86)')).size,17);
  await evalJS('loadShortReading(86)');
  assert.equal(requests,19,'One separate request for pack 17');
  assert.equal((await evalJS('loadShortReading(85)')).size,22);
  await evalJS('loadShortReading(85)');
  assert.equal(requests,20,'One separate request for pack 18');
  for(const [surah,total] of [[84,25],[83,36],[82,19],[81,29],[80,42],[79,46],[78,40],[77,50],[76,31],[75,40],[74,56],[73,20],[72,28],[71,28],[70,44],[69,52]]) {
    const before=requests;
    assert.equal((await evalJS(`loadShortReading(${surah})`)).size,total);
    await evalJS(`loadShortReading(${surah})`);
    assert.equal(requests,before+1,'One independent request for pack '+surah);
  }
  assert.equal(requests,36);
  for(const row of rows) {
    lang='ru';assert(evalJS(`fatihaLine(${row.surah},${row.ayah})`).replace(/<span class="q-sakt-mark"[^>]*>ۜ<\/span>/g,'ۜ').includes(row.ru));
    lang='tg';assert(evalJS(`fatihaLine(${row.surah},${row.ayah})`).replace(/<span class="q-sakt-mark"[^>]*>ۜ<\/span>/g,'ۜ').includes(row.tg));
  }
  assert.equal(evalJS('fatihaLine(112,5)'),'');
  assert.match(evalJS('shortReadingGuide(114)'),/2, 4 ё 6/);
  assert(!evalJS('shortReadingGuide(113)').includes('2, 4 ё 6'));
  assert.match(evalJS('shortReadingGuide(111)'),/ⁿ/);
  assert.match(evalJS('shortReadingGuide(109)'),/⁴/);
  assert(!evalJS('shortReadingGuide(112)').includes('ⁿ'));
  assert(!evalJS('shortReadingGuide(110)').includes('2, 4 ё 6'));
  assert.match(evalJS('shortReadingGuide(106)'),/мадди лин/);
  assert.match(evalJS('shortReadingGuide(107)'),/2, 4 ё 6/);
  assert(!evalJS('shortReadingGuide(108)').includes('2, 4 ё 6'));
  assert.match(evalJS('shortReadingGuide(104)'),/то-марбута/);
  assert.match(evalJS('shortReadingGuide(105)'),/2, 4 ё 6/);
  assert(!evalJS('shortReadingGuide(103)').includes('2, 4 ё 6'));
  assert.match(evalJS('shortReadingGuide(101)'),/هْ/);
  assert.match(evalJS('shortReadingGuide(102)'),/вy|ву/);
  assert.match(evalJS('shortReadingGuide(99)'),/ⁿ пеш аз й/);
  assert.match(evalJS('shortReadingGuide(100)'),/қалқала/);
  assert.match(evalJS('shortReadingGuide(98)'),/98:5/);
  assert.match(evalJS('shortReadingGuide(98)'),/98:6/);
  assert.match(evalJS('shortReadingGuide(98)'),/98:8/);
  assert(!evalJS('shortReadingGuide(97)').includes('98:8'));
  assert.match(evalJS('shortReadingGuide(96)'),/96:15 → 96:16/);
  assert.match(evalJS('shortReadingGuide(96)'),/96:16 → 96:17/);
  assert.match(evalJS('shortReadingGuide(96)'),/иқлоб/);
  assert(!evalJS('shortReadingGuide(97)').includes('96:15 → 96:16'));
  assert.match(evalJS('shortReadingGuide(94)'),/з̣/);
  assert(!evalJS('shortReadingGuide(95)').includes('94:3 з̣'));
  assert.match(evalJS('shortReadingGuide(95)'),/2, 4 ё 6/);
  assert.match(evalJS('shortReadingGuide(93)'),/⁶/);
  assert.match(evalJS('shortReadingGuide(93)'),/93:5 т̣ии/);
  assert(!evalJS('shortReadingGuide(94)').includes('93:5 т̣ии'));
  assert.match(evalJS('shortReadingGuide(92)'),/з̣з̣/);
  assert.match(evalJS('shortReadingGuide(92)'),/уу⁴/);
  assert(!evalJS('shortReadingGuide(93)').includes('92:14 з̣з̣'));
  assert.match(evalJS('shortReadingGuide(91)'),/савво/);
  assert.match(evalJS('shortReadingGuide(91)'),/91:14 ду ғунна/);
  assert(!evalJS('shortReadingGuide(92)').includes('савво'));
  assert.match(evalJS('shortReadingGuide(90)'),/мадди лин/);
  assert.match(evalJS('shortReadingGuide(90)'),/ай-и дуюм/);
  assert(!evalJS('shortReadingGuide(91)').includes('ай-и дуюм'));
  assert.match(evalJS('shortReadingGuide(85)'),/з̣/);
  assert.match(evalJS('shortReadingGuide(86)'),/қувватиⁿ/);
  assert.match(evalJS('shortReadingGuide(87)'),/фасавво/);
  assert.match(evalJS('shortReadingGuide(88)'),/2, 4 ё 6/);
  assert.match(evalJS('shortReadingGuide(89)'),/89:4/);
  assert.match(evalJS('shortReadingGuide(89)'),/89:23/);
  for(const lng of ['ru','tg']){
    lang=lng;
    assert.match(evalJS('fatihaLine(83,14)'), lng==='ru'?/без вдоха/:/бе нафас гирифтан/);
    assert.match(evalJS('fatihaLine(84,21)'), lng==='ru'?/место земного поклона/:/ҷои саҷдаи тиловат/);
    assert(!evalJS('fatihaLine(83,13)').includes('q-reading-note'));
    assert.match(evalJS('fatihaLine(69,28)'),lng==='ru'?/без вдоха/:/бе нафас гирифтан/);
    assert.match(evalJS('shortReadingGuide(69)'),/⁶/);
    assert.match(evalJS('shortReadingGuide(70)'),/70:43/);
    assert.match(evalJS('shortReadingGuide(71)'),/71:21/);
    assert.match(evalJS('shortReadingGuide(72)'),/72:23/);
    assert.match(evalJS('fatihaLine(75,27)'),/q-sakt-mark/);
    assert.match(evalJS('fatihaLine(75,27)'),lng==='ru'?/без вдоха/:/бе нафас гирифтан/);
    for(const [s,i] of [[73,20],[74,31],[76,4],[76,15],[76,16]])assert.match(evalJS(`fatihaLine(${s},${i})`),/q-reading-note/);
    assert.match(evalJS('shortReadingGuide(77)'),/77:20/);
    assert.match(evalJS('shortReadingGuide(78)'),/78:37/);
    assert.match(evalJS('shortReadingGuide(79)'),/⁶/);
    assert.match(evalJS('shortReadingGuide(80)'),/⁶/);
    assert.match(evalJS('shortReadingGuide(81)'),/ض/);
    assert.match(evalJS('shortReadingGuide(82)'),/шайʼаⁿ/);
    assert.match(evalJS('shortReadingGuide(83)'),/⁶/);
    assert.match(evalJS('shortReadingGuide(84)'),/۩/);
  }
  console.log('PASS 913 exact bilingual records, 3652 exact sources, manifest, lazy retry/deduplication, separate caches and localized guidance');
  if(process.env.SHORT_READING_STATIC==='1')return;
  const {chromium}=require('playwright');
  const browser=await chromium.launch();
  try{
    const offline=process.env.PILOT_OFFLINE==='1';
    for(const width of offline?[390]:[320,1280]){
      const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:offline?'allow':'block'});
      const page=await ctx.newPage();page.setDefaultTimeout(10000);
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      let packRequests=0;page.on('request',r=>{if([...dataset.keys()].some(path=>r.url().endsWith(path)))packRequests++});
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
      await line.waitFor();assert.equal(await line.textContent(),rows112[0].ru);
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
          await el('[data-neighbors] summary').click();
          const next=el('[data-adjacent] .q-fatiha-hint');await next.waitFor();
          assert.equal(await next.textContent(),expected[1][lng]);
          await el('[data-range] summary').click();
          // The Quran reader deliberately splits some short surahs (e.g. 107) into reading ranges.
          // Visit and assert EVERY range, not just the first one; do not assume one range per surah.
          const study=Object.values(catalog).find(s=>s.first.startsWith(surah+':'));
          const size=study.readingPageSize;
          const ranges=Array.from(study.ranges).flatMap(({from,to})=>Number.isInteger(size)&&size>0?
            Array.from({length:Math.ceil((to-from+1)/size)},(_,i)=>({from:from+i*size,to:Math.min(to,from+(i+1)*size-1)})):[{from,to}]);
          assert.equal(ranges.reduce((total,r)=>total+r.to-r.from+1,0),n);
          assert.deepEqual(await el('[data-range-start]').allTextContents(),ranges.map(r=>r.from+'–'+r.to));
          for(const [index,{from,to}] of ranges.entries()){
            if(index>0)await el('[data-range-start="'+from+'"]').click();
            await el('[data-current-ayah="'+surah+':'+from+'"]').waitFor();
            await el('[data-range-body] [data-reading-ayah="'+surah+':'+from+'"] .q-fatiha-hint').waitFor();
            const all=el('[data-range-body] .q-fatiha-hint');
            assert.equal(await all.count(),to-from+1);
            assert.deepEqual(await all.allTextContents(),expected.slice(from-1,to).map(x=>x[lng]));
            const targets=({'69':[28],'73':[20],'74':[31],'75':[27],'76':[4,15,16],'83':[14],'84':[21]})[surah]||[];
            for(const targeted of targets.filter(i=>i>=from&&i<=to)){
              const note=el('[data-range-body] [data-reading-ayah="'+surah+':'+targeted+'"] .q-reading-note');
              assert(await note.isVisible(),'Visible localized ayah-specific note');
              assert.match(await note.textContent(),surah==='83'||surah==='75'||surah==='69'?(lng==='ru'?/без вдоха/:/бе нафас гирифтан/):surah==='84'?/۩/:surah==='76'?(lng==='ru'?/остановке/:/ист/):(lng==='ru'?/одном дыхании/:/як нафас/));
              await toggle.click();assert(!(await note.isVisible()));await toggle.click();assert(await note.isVisible());
            }

            const ar=Array.from({length:to-from+1},(_,i)=>originalArabic[surah+':'+(from+i)]);
            assert.deepEqual(await el('[data-range-body] .verse-arabic').allTextContents(),ar);
            assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
          }
          await el('[data-range] summary').click();
        }
      }
      await open();await el('#q-jump-surah').selectOption('2');await el('#q-jump-form button').click();
      await el('[data-current-ayah="2:1"]').waitFor();assert.equal(await toggle.count(),0);
      assert.deepEqual(errors,[]);
      if(!offline)assert.equal(packRequests,35,'Failed first request and successful retry, one request per other batch');
      console.log('PASS short-surah reading '+width+'px '+(offline?'offline':'online')+' RU/TG, all verses, toggles, retry, no homepage fetch, no other surah leakage');
      await ctx.close();
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
