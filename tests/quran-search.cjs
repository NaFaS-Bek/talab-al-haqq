'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');

async function checkIndex(){
  const files=['catalog','core','search'].map(name=>fs.readFileSync('data/quran/'+name+'.js','utf8'));
  const {surahStudies,quranCore,verseSearch}=vm.runInNewContext(files.join('\n')+';({surahStudies,quranCore,verseSearch})');
  const rows=Object.values(surahStudies).map(meta=>({meta,number:Number(meta.first.split(':')[0])}));
  const allowed=new Set(rows.map(r=>r.number));
  const read=new Set();
  const index=await verseSearch.build(rows,quranCore,file=>{
    assert(!read.has(file));
    read.add(file);
    return require('../data/quran/'+file+'.json');
  });
  assert.equal(read.size,27);
  assert.equal(index.length,531);
  const find=q=>verseSearch.find(index,q,allowed,'ru');
  for(const entry of index){
    for(const lang of ['ar','ru','tg']){
      const text=entry[lang];
      const hit=find(text).find(h=>h.key===entry.key);
      assert(hit,'Missing '+lang+' '+entry.key);
      assert.equal(hit.text,text);
    }
  }
  assert.equal(find('  \u064E  ').length,0);
  assert.equal(find('НЕСУЩЕСТВУЮЩЕЕСЛОВО').length,0);
  assert.equal(find('ВАЗа').length,0);
  assert.equal(find('وَٱلْعَٰدِيَٰتِ')[0].key,'100:1');
  assert.equal(find('والعاديات')[0].key,'100:1');
  assert.equal(find('نار حامية')[0].key,'101:11');
  assert.equal(find('ВАЗНИ   заррае некӣ')[0].key,'99:7');
  assert.equal(find('БОГАТСТВО, СДЕЛАЕТ')[0].key,'104:3');
  assert.equal(find('قد افلح من').map(x=>x.key).join(','),'87:14,91:9');
  assert.equal(find('праведные пребудут в блаженстве').map(x=>x.key).join(','),'82:13,83:22');
  assert.equal(find('القارعة').map(x=>x.key).join(','),'101:1,101:2,101:3');
  assert.equal(verseSearch.find(index,'القارعة',new Set([99]),'tg').length,0);
  console.log('PASS 531 verses × 3 texts, script variants, phrases, filters and unique chunk reads');
}

async function checkSearch(page){
  const search=page.locator('#search');
  const matches=page.locator('.verse-hit');
  await search.fill('القارعة');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.equal(await matches.count(),3);
  assert.equal(await matches.first().locator('[lang="ar"]').getAttribute('dir'),'rtl');
  await matches.nth(1).click();
  await page.waitForSelector('[data-commentary="101:2"] a');
  await page.click('[data-q-list]');
  assert.equal(await search.inputValue(),'القارعة');
  await page.selectOption('#q-topic','wealth');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.equal(await matches.count(),0);
  await page.selectOption('#q-topic','');
  for(const [phrase,key] of [['священной долине Тува','79:16'],['бонги гӯшкаркунанда','80:33'],['واذا النجوم انكدرت','81:2'],['могилы будут разворочены','82:4'],['оби Тасним','83:27'],['вечерним заревом','84:16'],['дар Лавҳи Маҳфуз','85:22'],['النجم الثاقب','86:3'],['свитках Ибрахима','87:19'],['ба шутурон','88:17'],['нашедшая покой','89:27'],['ағбаи душвор','90:11'],['قد افلح من زكى','91:9'],['قد افلح من تزكى','87:14'],['огне, который полыхает','92:14'],['светлым утром','93:1'],['ведь вместе с тяготой','94:5'],['инжиром','95:1'],['واسجد واقترب','96:19'],['шаби қадр аз','97:3'],['боғҳои ҷовидонист','98:8'],['  БЕССМЕРТНЫМ','104:3'],['вазни заррае некӣ','99:7'],['نار حامية','101:11'],['о дарованных благах','102:8'],['комилан огоҳ','100:11']]){
    await search.fill(phrase);
    await search.press('Enter');
    await page.waitForSelector('[data-commentary="'+key+'"] a');
    if(key==='104:3') assert.match(await page.locator('[data-match-translation]').textContent(),/бессмертным/);
    if(key.endsWith(':11')) assert.equal(await page.inputValue('#q-page'),'11');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.click('[data-q-list]');
  }
  await search.fill('а');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.equal(await matches.count(),15);
  await page.click('[data-verse-results] button.action');
  assert.equal(await matches.count(),30);
  const key=await matches.nth(20).getAttribute('data-ayah');
  await matches.nth(20).click();
  await page.waitForSelector('[data-current-ayah="'+key+'"]');
  await page.click('[data-q-list]');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.equal(await matches.nth(20).getAttribute('data-ayah'),key);
  await search.fill('несуществующееслово');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.equal(await matches.count(),0);
  await search.fill('');
}
module.exports={checkIndex,checkSearch};
if(require.main===module) checkIndex().catch(e=>{console.error(e);process.exitCode=1;});
