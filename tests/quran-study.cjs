'use strict';
const assert = require('node:assert/strict');
const db = require('./load-catalog.cjs').db;
const cards = [...db.catalog.entries,...db.catalog_additions.entries];

module.exports = async function checkStudy(page) {
  await checkLibrary(page);
  const panel = page.locator('#detail [data-study]');
  const search = page.locator('#search');
  await page.locator('[data-dua-group="study"]').click();
  assert.equal(await page.locator('[data-open^="dua:"]').count(),7);
  for (const [n, ids] of [[1,[94,926,14]], [103,[926,94,90]], [108,[926,94,90]], [109,[15,94,90]], [112,[94,926]], [113,[926,94,90]], [114,[926,94]]]) {
    const card = cards.find(c=>c.id==='q_surah_'+n);
    await search.fill(n+':'+card.segments.length);
    assert.equal(await page.locator('[data-open^="dua:"]').count(),1);
    await page.locator('[data-open="dua:'+card.id+'"]').click();
    for (const lang of ['tg','ru']) {
      if (lang==='ru') await page.evaluate(()=>document.querySelector('[data-language="ru"]').click());
      await panel.locator('summary').scrollIntoViewIfNeeded();
      assert.equal(await panel.getAttribute('lang'),lang);
      assert.equal(await panel.evaluate(el=>el.open && el.scrollWidth<=el.clientWidth+2),true);
      assert.deepEqual(await panel.locator('a').evaluateAll(as=>as.map(a=>a.href)),
        ids.map(id=>'https://quran.com/'+n+':1/tafsirs/'+id));
      assert.equal(await panel.locator('h3').count(),3);
      assert.match(await panel.innerText(),lang==='tg'?/Заминаи нузул/:/Контекст ниспослания/);
      assert.deepEqual(await page.locator('#detail .verse-arabic').allTextContents(),card.segments.map(s=>s.arabicText));
      assert.equal(await page.locator('#detail [data-tg-meaning]').count(),lang==='tg'?card.segments.length:0);
    }
    await page.keyboard.press('Escape');
    await page.locator('[data-language="tg"]').click();
  }
  for(const term of ['Қуртубӣ','Куртуби']) {
    await search.fill(term);
    assert.equal(await page.locator('[data-open="dua:q_surah_113"]').count(),1);
  }
  await page.locator('[data-back="dua"]').click();
};

async function checkLibrary(page) {
  const menu=page.locator('#nav [data-tab="quran"]');
  assert.equal(await menu.innerText(),'Қуръон');
  await menu.click();
  const search=page.locator('#search');
  const results=page.locator('#screen [data-ayah]');
  assert.equal(await results.count(),74);
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/quran\/.+\.json/.test(r.name)).length),0);
  await page.selectOption('#q-topic','patience');
  assert.deepEqual(await results.evaluateAll(list=>list.map(el=>el.dataset.ayah)),['42:1','46:1','47:1','50:1','52:1','68:1','70:1','73:1','74:1','76:1','90:1','103:1']);
  await page.selectOption('#q-topic','');
  await search.fill('ҳасад');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.deepEqual(await page.locator('#screen .verse-hit').evaluateAll(list=>list.map(el=>el.dataset.ayah)),['45:17','48:15','59:9','113:5']);
  assert.deepEqual(await results.evaluateAll(list=>list.map(el=>el.dataset.ayah)),['45:17','48:15','59:9','113:5','113:1']);
  await search.fill('1:8');
  assert.equal(await results.count(),0);
  await page.click('[data-q-clear]');
  const requests=[];
  const onRequest=r=>{if(/quran\/.+\.json/.test(r.url())) requests.push(r.url())};
  page.on('request',onRequest);
  const keys=['1:5','103:3','108:2','109:1','112:1','113:4','114:2'];
  for(const key of keys){
    await search.fill(key);
    await search.press('Enter');
    const card=cards.find(c=>c.id==='q_surah_'+key.split(':')[0]);
    const segment=card.segments.find(s=>s.verseKey===key);
    assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),segment.arabicText);
    const link=page.locator('[data-commentary] a');
    assert.equal(await link.getAttribute('href'),'https://quran.com/'+key+'/tafsirs/'+({'109:1':15,'114:2':15,'112:1':94}[key]||926));
    const tg=await page.locator('[data-commentary] .bodycopy').textContent();
    await page.click('[data-language="ru"]');
    assert.equal(await page.locator('[data-current-ayah] .verse-translation').textContent(),segment.translationRu);
    assert.notEqual(await page.locator('[data-commentary] .bodycopy').textContent(),tg);
    await page.click('[data-neighbors] summary');
    await page.waitForSelector('[data-adjacent] .arabic');
    assert.equal(await page.locator('[data-neighbors] .arabic').count(),['1:5','108:2','113:4','114:2'].includes(key)?2:1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.click('[data-language="tg"]');
    if(key==='1:5'){
      await page.click('.q-topics [data-ayah="1:6"]');
      await page.waitForSelector('[data-commentary="1:6"] a');
    }
    await page.click('[data-q-list]');
    assert.equal(await search.inputValue(),key);
  }
  await search.fill('107:3');
  await search.press('Enter');
  await page.waitForSelector('[data-commentary="107:3"] a');
  assert.equal(requests.length,3);
  assert(requests[2].endsWith('batch3-a.json'));
  await page.click('.q-topics [data-ayah="107:4"]');
  await page.waitForSelector('[data-commentary="107:4"] a');
  await page.waitForSelector('[data-adjacent] .arabic');
  assert.equal(requests.length,4);
  assert(requests[3].endsWith('batch3-b.json'));
  assert.equal(await page.locator('[data-adjacent] .arabic').count(),2);
  await page.click('[data-range] summary');
  await page.waitForSelector('[data-range-body] .arabic');
  assert.equal(await page.locator('[data-range-body] .arabic').count(),4);
  await page.click('[data-range-start="1"]');
  await page.waitForSelector('[data-range-body] .arabic');
  assert.equal(await page.locator('[data-range-body] .arabic').count(),3);
  await page.click('[data-q-list]');
  for(const key of ['111:5','110:3','107:7','106:1','105:4','94:8','95:5','96:8','96:9','97:4','98:8','89:14','89:15','90:9','90:10','90:11','91:5','92:9','92:11','92:12','92:19','93:11','84:1','84:15','84:16','85:11','85:12','85:21','86:10','86:11','87:13','87:14','88:4','88:7','88:16','88:17','88:18','88:19',
    '79:14','79:15','79:33','79:34','79:37','80:7','80:10','80:11','80:23','80:24','80:34','81:14','81:15','82:8','82:9','83:6','83:7','83:17','83:18','83:22',
    '76:12','76:13','76:22','76:23','77:9','77:15','77:16','77:19','77:28','77:29','77:40','77:41','77:49','78:16','78:17','78:30','78:31',
    '73:10','73:11','73:20','74:10','74:11','74:15','74:20','74:30','74:31','74:43','74:44','74:47','74:48','75:15','75:16','75:23','75:25','75:26',
    '70:2','70:18','70:19','70:29','70:35','70:36','70:38','71:13','71:14','71:15','72:6','72:15','72:16',
    '67:6','67:14','67:15','68:4','68:16','68:17','68:33','68:34','68:42','68:43','68:44','69:12','69:13','69:24','69:25','69:26','69:33','69:37','69:38','69:41',
    '64:2','64:7','64:9','64:10','64:11','64:12','64:13','65:2','65:4','65:7','65:8','66:2','66:5','66:6','66:8',
    '61:2','61:6','61:9','61:10','62:4','62:8','62:9','62:10','63:6','63:8','63:9','63:11','60:1','60:2','60:3','60:4','60:5','60:6','60:7','60:8','60:9','60:10','60:11','60:12','60:13','59:1','59:2','59:3','59:4','59:5','59:6','59:7','59:8','59:9','59:10','59:11','59:12','59:13','59:14','59:15','59:16','59:17','59:18','59:19','59:20','59:21','59:22','59:23','59:24','58:1','58:2','58:3','58:4','58:5','58:6','58:7','58:8','58:9','58:10','58:11','58:12','58:13','58:14','58:15','58:16','58:17','58:18','58:19','58:20','58:21','58:22','57:1','57:2','57:3','57:4','57:5','57:6','57:7','57:8','57:9','57:10','57:11','57:12','57:13','57:14','57:15','57:16','57:17','57:18','57:19','57:20','57:21','57:22','57:23','57:24','57:25','57:26','57:27','57:28','57:29','56:1','56:2','56:3','56:4','56:5','56:6','56:7','56:8','56:9','56:10','56:11','56:12','56:13','56:14','56:15','56:16','56:17','56:18','56:19','56:20','56:21','56:22','56:23','56:24','56:25','56:26','56:27','56:28','56:29','56:30','56:31','56:32','56:33','56:34','56:35','56:36','56:37','56:38','56:39','56:40','56:41','56:42','56:43','56:44','56:45','56:46','56:47','56:48','56:49','56:50','56:51','56:52','56:53','56:54','56:55','56:56','56:57','56:58','56:59','56:60','56:61','56:62','56:63','56:64','56:65','56:66','56:67','56:68','56:69','56:70','56:71','56:72','56:73','56:74','56:75','56:76','56:77','56:78','56:79','56:80','56:81','56:82','56:83','56:84','56:85','56:86','56:87','56:88','56:89','56:90','56:91','56:92','56:93','56:94','56:95','56:96','55:1','55:2','55:3','55:4','55:5','55:6','55:7','55:8','55:9','55:10','55:11','55:12','55:13','55:14','55:15','55:16','55:17','55:18','55:19','55:20','55:21','55:22','55:23','55:24','55:25','55:26','55:27','55:28','55:29','55:30','55:31','55:32','55:33','55:34','55:35','55:36','55:37','55:38','55:39','55:40','55:41','55:42','55:43','55:44','55:45','55:46','55:47','55:48','55:49','55:50','55:51','55:52','55:53','55:54','55:55','55:56','55:57','55:58','55:59','55:60','55:61','55:62','55:63','55:64','55:65','55:66','55:67','55:68','55:69','55:70','55:71','55:72','55:73','55:74','55:75','55:76','55:77','55:78','54:1','54:2','54:3','54:4','54:5','54:6','54:7','54:8','54:9','54:10','54:11','54:12','54:13','54:14','54:15','54:16','54:17','54:18','54:19','54:20','54:21','54:22','54:23','54:24','54:25','54:26','54:27','54:28','54:29','54:30','54:31','54:32','54:33','54:34','54:35','54:36','54:37','54:38','54:39','54:40','54:41','54:42','54:43','54:44','54:45','54:46','54:47','54:48','54:49','54:50','54:51','54:52','54:53','54:54','54:55','53:1','53:2','53:3','53:4','53:5','53:6','53:7','53:8','53:9','53:10','53:11','53:12','53:13','53:14','53:15','53:16','53:17','53:18','53:19','53:20','53:21','53:22','53:23','53:24','53:25','53:26','53:27','53:28','53:29','53:30','53:31','53:32','53:33','53:34','53:35','53:36','53:37','53:38','53:39','53:40','53:41','53:42','53:43','53:44','53:45','53:46','53:47','53:48','53:49','53:50','53:51','53:52','53:53','53:54','53:55','53:56','53:57','53:58','53:59','53:60','53:61','53:62','52:1','52:2','52:3','52:4','52:5','52:6','52:7','52:8','52:9','52:10','52:11','52:12','52:13','52:14','52:15','52:16','52:17','52:18','52:19','52:20','52:21','52:22','52:23','52:24','52:25','52:26','52:27','52:28','52:29','52:30','52:31','52:32','52:33','52:34','52:35','52:36','52:37','52:38','52:39','52:40','52:41','52:42','52:43','52:44','52:45','52:46','52:47','52:48','52:49','51:1','51:2','51:3','51:4','51:5','51:6','51:7','51:8','51:9','51:10','51:11','51:12','51:13','51:14','51:15','51:16','51:17','51:18','51:19','51:20','51:21','51:22','51:23','51:24','51:25','51:26','51:27','51:28','51:29','51:30','51:31','51:32','51:33','51:34','51:35','51:36','51:37','51:38','51:39','51:40','51:41','51:42','51:43','51:44','51:45','51:46','51:47','51:48','51:49','51:50','51:51','51:52','51:53','51:54','51:55','51:56','51:57','51:58','51:59','51:60','50:1','50:2','50:3','50:4','50:5','50:6','50:7','50:8','50:9','50:10','50:11','50:12','50:13','50:14','50:15','50:16','50:17','50:18','50:19','50:20','50:21','50:22','50:23','50:24','50:25','50:26','50:27','50:28','50:29','50:30','50:31','50:32','50:33','50:34','50:35','50:36','50:37','50:38','50:39','50:40','50:41','50:42','50:43','50:44','50:45','49:1','49:2','49:3','49:4','49:5','49:6','49:7','49:8','49:9','49:10','49:11','49:12','49:13','49:14','49:15','49:16','49:17','49:18','48:1','48:2','48:3','48:4','48:5','48:6','48:7','48:8','48:9','48:10','48:11','48:12','48:13','48:14','48:15','48:16','48:17','48:18','48:19','48:20','48:21','48:22','48:23','48:24','48:25','48:26','48:27','48:28','48:29','47:1','47:2','47:3','47:4','47:5','47:6','47:7','47:8','47:9','47:10','47:11','47:12','47:13','47:14','47:15','47:16','47:17','47:18','47:19','47:20','47:21','47:22','47:23','47:24','47:25','47:26','47:27','47:28','47:29','47:30','47:31','47:32','47:33','47:34','47:35','47:36','47:37','47:38','46:1','46:2','46:3','46:4','46:5','46:6','46:7','46:8','46:9','46:10','46:11','46:12','46:13','46:14','46:15','46:16','46:17','46:18','46:19','46:20','46:21','46:22','46:23','46:24','46:25','46:26','46:27','46:28','46:29','46:30','46:31','46:32','46:33','46:34','46:35','45:1','45:2','45:3','45:4','45:5','45:6','45:7','45:8','45:9','45:10','45:11','45:12','45:13','45:14','45:15','45:16','45:17','45:18','45:19','45:20','45:21','45:22','45:23','45:24','45:25','45:26','45:27','45:28','45:29','45:30','45:31','45:32','45:33','45:34','45:35','45:36','45:37','44:1','44:2','44:3','44:4','44:5','44:6','44:7','44:8','44:9','44:10','44:11','44:12','44:13','44:14','44:15','44:16','44:17','44:18','44:19','44:20','44:21','44:22','44:23','44:24','44:25','44:26','44:27','44:28','44:29','44:30','44:31','44:32','44:33','44:34','44:35','44:36','44:37','44:38','44:39','44:40','44:41','44:42','44:43','44:44','44:45','44:46','44:47','44:48','44:49','44:50','44:51','44:52','44:53','44:54','44:55','44:56','44:57','44:58','44:59','43:1','43:2','43:3','43:4','43:5','43:6','43:7','43:8','43:9','43:10','43:11','43:12','43:13','43:14','43:15','43:16','43:17','43:18','43:19','43:20','43:21','43:22','43:23','43:24','43:25','43:26','43:27','43:28','43:29','43:30','43:31','43:32','43:33','43:34','43:35','43:36','43:37','43:38','43:39','43:40','43:41','43:42','43:43','43:44','43:45','43:46','43:47','43:48','43:49','43:50','43:51','43:52','43:53','43:54','43:55','43:56','43:57','43:58','43:59','43:60','43:61','43:62','43:63','43:64','43:65','43:66','43:67','43:68','43:69','43:70','43:71','43:72','43:73','43:74','43:75','43:76','43:77','43:78','43:79','43:80','43:81','43:82','43:83','43:84','43:85','43:86','43:87','43:88','43:89','42:1','42:2','42:3','42:4','42:5','42:6','42:7','42:8','42:9','42:10','42:11','42:12','42:13','42:14','42:15','42:16','42:17','42:18','42:19','42:20','42:21','42:22','42:23','42:24','42:25','42:26','42:27','42:28','42:29','42:30','42:31','42:32','42:33','42:34','42:35','42:36','42:37','42:38','42:39','42:40','42:41','42:42','42:43','42:44','42:45','42:46','42:47','42:48','42:49','42:50','42:51','42:52','42:53']){
    if(key==='60:1'||key==='57:1'||key==='56:1'||key==='55:1'||key==='54:1'||key==='53:1'||key==='52:1'||key==='51:1'||key==='50:1'||key==='49:1'||key==='48:1'||key==='47:1'||key==='46:1'||key==='45:1'||key==='44:1'||key==='43:1'||key==='42:1') await page.setViewportSize({width:320,height:844});
    await search.fill(key);
    await search.press('Enter');
    await page.waitForSelector('[data-commentary] a');
    const verse=allVerses.get(key);
    assert.equal(await page.locator('[data-commentary] a').getAttribute('href'),'https://quran.com/'+key+'/tafsirs/'+verse.note.source);
    for(const lang of ['tg','ru']){
      if(lang==='ru') await page.click('[data-language="ru"]');
      await page.waitForSelector('[data-commentary] a');
      assert.equal(await page.locator('[data-current-ayah] .arabic').textContent(),verse.ar);
      assert.equal(await page.locator('[data-current-ayah] .verse-translation').textContent(),verse[lang]);
      assert.equal(await page.locator('[data-commentary] .bodycopy').textContent(),verse.note[lang]);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    await page.click('[data-language="tg"]');
    await page.click('[data-q-list]');
  }
  await page.setViewportSize({width:390,height:844});
  page.off('request',onRequest);
  assert.equal(requests.length,173);
  await require('./quran-search.cjs').checkSearch(page);
  await page.click('#nav [data-tab="dua"]');
}

const fs = require('node:fs');
const {surahStudies,quranTopics,quranCore}=require('node:vm').runInNewContext(
  fs.readFileSync('data/quran/catalog.js','utf8')+'\n'+fs.readFileSync('data/quran/core.js','utf8')+';({surahStudies,quranTopics,quranCore})');
const allVerses=new Map();
const totals={1:7,42:53,43:89,44:59,45:37,46:35,47:38,48:29,49:18,50:45,51:60,52:49,53:62,54:55,55:78,56:96,57:29,58:22,59:24,60:13,61:14,62:11,63:11,64:18,65:12,66:12,67:30,68:52,69:52,70:44,71:28,72:28,73:20,74:56,75:40,76:31,77:50,78:40,79:46,80:42,81:29,82:19,83:36,84:25,85:22,86:17,87:19,88:26,89:30,90:20,91:15,92:21,93:11,94:8,95:8,96:19,97:5,98:8,99:8,100:11,101:11,102:8,103:3,104:9,105:5,106:4,107:7,108:3,109:6,110:3,111:5,112:4,113:5,114:6};
const sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
const official=[];
for(const [n,count] of Object.entries(totals)){
  const study=surahStudies['q_surah_'+n];
  assert.equal(study.count,count);
  assert.equal(study.first,n+':1');
  assert(study.topics.length && study.topics.every(t=>quranTopics[t]?.length===2));
  for(const lang of ['ru','tg']){
    assert.equal(study.review[lang],count);
    for(const field of ['tafsir','context','lesson']) assert(study[lang][field]?.trim());
  }
  let next=1;
  for(const {from,to,file} of study.ranges){
    assert.equal(from,next);
    assert(to>=from && to<=count);
    assert.match(file,/^[a-z0-9-]+$/);
    const data=require('../data/quran/'+file+'.json');
    for(let i=from;i<=to;i++){
      const key=n+':'+i;
      assert(!allVerses.has(key));
      assert.notEqual(!!quranCore[key],!!data.verses?.[key],key);
      const verse=quranCore[key]||data.verses[key];
      const note=verse.note||data[key];
      assert(verse.ar.trim() && verse.ru.trim() && verse.tg.trim());
      assert(note.ru.trim() && note.tg.trim() && note.ru!==note.tg);
      assert.equal(note.source,({'42:5':94,'42:11':94,'42:13':90,'42:23':94,'42:24':94,'42:39':94,'42:40':90,'42:43':94,'42:51':94,'42:52':94,'43:5':94,'43:12':94,'43:18':90,'43:61':94,'43:67':94,'43:74':90,'43:81':90,'43:86':90,'43:89':90,'44:3':90,'44:10':90,'44:16':94,'44:18':94,'44:24':94,'44:29':90,'44:33':94,'44:37':90,'44:45':90,'44:54':94,'44:56':94,'45:14':94,'45:23':94,'45:28':94,'46:10':94,'46:15':94,'46:21':94,'46:35':94,'47:4':94,'47:6':94,'47:22':94,'47:35':90,'48:1':94,'48:2':94,'48:10':90,'48:16':94,'48:21':94,'48:26':94,'48:29':94,'50:16':94,'50:18':90,'50:21':90,'50:23':90,'50:30':94,'50:35':90,'50:40':90,'50:45':94,'51:3':90,'51:4':94,'51:7':94,'51:10':94,'51:17':94,'51:19':90,'51:22':94,'51:24':94,'51:29':94,'51:36':90,'51:47':90,'51:49':94,'51:56':94,'51:59':94,'52:2':90,'52:4':90,'52:6':94,'52:21':94,'52:35':94,'52:47':94,'52:48':90,'52:49':90,'53:1':94,'53:5':94,'53:9':94,'53:10':94,'53:11':94,'53:13':90,'53:16':90,'53:18':90,'53:21':90,'53:32':94,'53:33':90,'53:34':94,'53:39':94,'53:48':94,'53:49':90,'54:1':90,'54:14':90,'54:19':90,'54:45':90,'54:49':90,'55:6':94,'55:15':94,'55:19':94,'55:20':94,'55:22':94,'55:29':94,'55:31':94,'55:33':90,'55:35':90,'55:60':90,'55:62':94,'55:72':94,'56:10':94,'56:11':94,'56:13':94,'56:14':94,'56:35':90,'56:36':94,'56:37':90,'56:39':90,'56:40':90,'56:75':94,'56:78':94,'56:79':90,'56:82':94,'56:85':90,'56:86':94,'56:89':94,'56:91':90,'57:3':94,'57:10':94,'57:12':94,'57:14':94,'57:19':90,'57:27':90,'57:28':90,'58:1':94,'58:2':94,'58:3':90,'58:4':90,'58:7':94,'58:8':94,'58:9':94,'58:11':90,'58:12':90,'58:13':90,'58:22':90,'59:2':94,'59:5':94,'59:6':90,'59:7':90,'59:8':94,'59:9':94,'59:14':90,'59:15':90,'59:18':90,'59:21':94,'59:22':94,'59:23':94,'59:24':94,'60:1':94,'60:4':94,'60:7':94,'60:8':90,'60:9':90,'60:10':94,'60:11':90,'60:12':90,'60:13':90,'61:2':94,'61:6':94,'61:10':94,'62:4':94,'62:10':90,'63:6':94,'63:9':90,'63:11':90,'64:2':94,'64:7':94,'64:9':94,'64:12':90,'64:13':90,'65:2':90,'65:4':94,'66:2':90,'67:6':14,'68:3':94,'68:4':94,'68:5':94,'68:8':94,'68:21':94,'68:30':94,'68:34':90,'69:20':94,'69:21':94,'69:22':94,'69:26':14,'69:28':94,'69:33':14,'69:34':94,'69:41':90,'70:2':94,'70:19':94,'70:29':90,'70:35':90,'70:38':94,'71:13':94,'72:6':90,'74:15':94,'74:20':94,'74:43':90,'74:44':90,'75:23':90,'76:22':94,'77:9':94,'77:19':90,'77:24':90,'77:34':90,'77:37':90,'77:40':90,'77:45':90,'77:47':90,'77:49':90,'79:37':94,'80:7':94,'80:29':94,'80:34':90,'80:35':90,'80:38':94,'80:40':94,'81:15':94,'82:8':94,'82:12':94,'83:9':94,'83:10':90,'83:20':94,'83:22':90,'84:1':94,'85:11':94,'85:21':94,'88:4':90,'88:7':90,'88:18':94,'88:19':94,'90:9':90,'91:5':90,'92:9':90,'92:19':94,'106:1':15,'107:4':15,'109:1':15,'114:2':15,'112:1':94,'1:1':94}[key]||926));
      allVerses.set(key,{...verse,note});
      const prefix=i===1 && n!=='1' ? (study.basmala??quranCore['1:1'].ar)+' ' : '';
      official.push(key+'|'+prefix+verse.ar);
    }
    next=to+1;
  }
  assert.equal(next,count+1);
  assert.equal(study.review.tafsir,count);
}
assert.equal(allVerses.size,1971);
assert.equal(Object.keys(surahStudies).length,74);
// Exact 1971 official export lines with their original leading basmalas, no Unicode normalization.
assert.equal(sha(official.join('\n')),'3e2813fd3141536602988a355d5c4180bfa74fcc9dca65976771ffe5f6cde751');
// Preserve all prior fields of the seven cards including identifiers, translations and source URLs.
const stable=x=>JSON.stringify(x,(_,v)=>v && typeof v==='object'&&!Array.isArray(v)
  ?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
const rawCards=JSON.parse(fs.readFileSync('data/content.json','utf8')).wisdom_quran.items;
for (const [id,hash] of Object.entries({
  wisdom_q_42_38:'80281dbb0c37e0a32961f6be742d05fa43cf3e2b3257fea012ac0d3d05c322d0',
  wisdom_q_49_6:'aaae8df31a2506908aa8e304041b9b7f373c615b75cf5078283d04c9673b1724',
  wisdom_q_49_11:'7cece2d9c00524d496130fdb1a5d3304206829c8a87c9593f323ada9f664d8c4',
  wisdom_q_49_12:'bf5158f439c683b24a802567274018044166cd818fc8e91841010d4136069aa7',
  wisdom_q_57_18:'375212ab37f1c22807e612c27a8e0912252948e195bd1775cb8828e4bd31c28c',
  wisdom_q_60_8:'3fb9c6e100487ae7c7aa742cf70b7be1b6e4c74f4db1d4c1d252a8e746ddcfa9',
  wisdom_q_62_10:'2d7fd484727fc51f52c11936ff9499310526a00b2241e1b63e6e9c7ad6671e90',
  wisdom_q_63_9:'a80adae9ad85d87a4928ae5276ad1ddca4466eeb94549a6cc0f2be2e6f351355',
  wisdom_q_66_8:'cec583a0f29ba60b85c580317f8bd8787b4699dacc2bff319687950ac77ed02d'
})) {
  const raw=rawCards.find(c=>c.id===id);
  assert(!('arabicText' in raw) && !('meaningRu' in raw),id);
  assert.equal(sha(stable(db.wisdom_quran.items.find(c=>c.id===id))),hash,id);
}
const {meanings}=require('./load-catalog.cjs');
const legacy=cards.filter(x=>x.excerptKind==='full_surah').map(c=>[c,meanings[c.id]]);
assert.equal(sha(stable(legacy)),'6606b10f78a44089338f5711ec2907d99868fbf69295e17f79c9902274716ef2');
