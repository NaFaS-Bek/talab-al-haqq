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
  assert.equal(read.size,500);
  assert.equal(index.length,6236);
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
  assert.equal(verseSearch.find(index,'ҳасад',allowed,'tg').map(x=>x.key).join(','),'2:90,2:109,4:54,45:17,48:15,59:9,113:5');
  assert.equal(find('الحمد لله رب العالمين').map(x=>x.key).join(','),'1:2,6:45,10:10,37:182,39:75,40:65');
  assert.equal(find('الله لا اله الا هو الحي القيوم').map(x=>x.key).join(','),'2:255,3:2');
  assert.equal(find('العالمين').map(x=>x.key).join(','),'1:2,2:47,2:122,2:131,2:251,3:33,3:42,3:97,5:20,5:28,5:115,6:45,6:71,6:86,6:162,7:54,7:61,7:67,7:80,7:104,7:121,7:140,10:10,10:37,15:70,26:16,26:23,26:47,26:77,26:98,26:109,26:127,26:145,26:164,26:165,26:180,26:192,27:8,27:44,28:30,29:6,29:10,29:28,32:2,37:79,37:87,37:182,39:75,40:64,40:65,40:66,41:9,43:46,44:32,45:16,45:36,56:80,59:16,69:43,81:29,83:6');
  // The repeated refrain of Surah 55 occurs at 31 distinct verse addresses.
  const refrainKeys=[13,16,18,21,23,25,28,30,32,34,36,38,40,42,45,47,49,51,53,55,57,59,61,63,65,67,69,71,73,75,77].map(n=>'55:'+n).join(',');
  for(const field of ['ar','ru','tg']) assert.equal(find(index.find(x=>x.key==='55:13')[field]).map(x=>x.key).join(','),refrainKeys);
  for(const field of ['ar','ru','tg']) {
    assert.equal(find(index.find(x=>x.key==='54:17')[field]).map(x=>x.key).join(','),'54:17,54:22,54:32,54:40');
  }
  assert.equal(find('ВАЗа').map(x=>x.key).join(','),'34:39,77:2');
  assert.equal(find('وَٱلْعَٰدِيَٰتِ')[0].key,'100:1');
  assert.equal(find('والعاديات')[0].key,'100:1');
  for(const query of ['وجعلنا الليل لباسا','وجعلنا اليل لباسا']){
    const hit=find(query);
    assert.equal(hit.length,1);
    assert.equal(hit[0].key,'78:10');
    assert.equal(hit[0].text,index.find(x=>x.key==='78:10').ar);
  }
  for(const query of ['قُرْءَانًا عَجَبًا','قرآنا عجبا','قرانا عجبا']){
    const hit=find(query);
    assert.equal(hit.length,1);
    assert.equal(hit[0].key,'72:1');
    assert.equal(hit[0].text,index.find(x=>x.key==='72:1').ar);
  }
  assert.equal(find('نار حامية')[0].key,'101:11');
  assert.equal(find('ВАЗНИ   заррае некӣ')[0].key,'99:7');
  assert.equal(find('БОГАТСТВО, СДЕЛАЕТ')[0].key,'104:3');
  assert.equal(find('قد افلح من').map(x=>x.key).join(','),'87:14,91:9');
  assert.equal(find('праведные пребудут в блаженстве').map(x=>x.key).join(','),'82:13,83:22');
  for(const field of ['ar','ru','tg']){
    const repeated=index.find(x=>x.key==='77:15')[field];
    assert.equal(find(repeated).map(x=>x.key).join(','),(field==='ar'?'52:11,':'')+'77:15,77:19,77:24,77:28,77:34,77:37,77:40,77:45,77:47,77:49'+(field==='ar'?',83:10':''));
  }
  assert.equal(find('القارعة').map(x=>x.key).join(','),'69:4,101:1,101:2,101:3');
  assert.equal(verseSearch.find(index,'القارعة',new Set([99]),'tg').length,0);
  console.log('PASS 6236 verses × 3 texts, script variants, phrases, filters and unique chunk reads');
}

async function checkSearch(page){
  const search=page.locator('#search');
  const matches=page.locator('.verse-hit');
  await search.fill('القارعة');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.deepEqual(await matches.evaluateAll(hits=>hits.map(h=>h.dataset.ayah)),['69:4','101:1','101:2','101:3']);
  assert.equal(await matches.first().locator('[lang="ar"]').getAttribute('dir'),'rtl');
  await page.click('.verse-hit[data-ayah="101:2"]');
  await page.waitForSelector('[data-commentary="101:2"] a');
  await page.click('[data-q-list]');
  assert.equal(await search.inputValue(),'القارعة');
  await page.selectOption('#q-topic','wealth');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.equal(await matches.count(),0);
  await page.selectOption('#q-topic','');
  for(const [phrase,key] of [['кого со всех сторон окружил его грех','2:81'],['ни дремота, ни сон','2:255'],['ба андозаи тавонаш бор намегузорад','2:286'],['голова запылала сединой','19:4'],['сухани беҳуда намешунаванд','19:62'],['وهن العظم مني','19:4'],['развяжи узел моего языка','20:27'],['донишамро биафзо','20:114'],['Если будет что-либо весом с горчичное зерно','21:47'],['барои Иброҳим сардиву саломатӣ','21:69'],['Ни мясо, ни кровь не достигают','22:37'],['дайрҳо, калисоҳо, куништҳо','22:40'],['не возлагаем на душу ничего сверх','23:62'],['дар ҷойгоҳи мубораке фуруд овар','23:29'],['сияющая жемчужная звезда','24:35'],['бигзор онҳое','24:58'],['укрепить им твоё сердце','25:32'],['миёни ин ду роҳи миёнаро','25:67'],['ты изнуряешь себя скорбью','26:3'],['бо тарозуи дуруст вазн кунед','26:182'],['словно это он','27:42'],['тахти бузурге дорад','27:23'],['я нуждаюсь в любом благе','28:24'],['бадиро бо некӣ дур мекунанд','28:54'],['самое непрочное жилище','29:41'],['некӯтарин шева баҳс','29:46'],['различие ваших языков и цветов кожи','30:22'],['фарох ва танг мекунад','30:37'],['не отворачивай щеки от людей','31:18'],['нохуштарин овозҳо','31:19'],['их бока удаляются от постелей','32:16'],['замини бегиёҳ','32:27'],['говорите верное слово','33:70'],['амонатро ба осмонҳо','33:72'],['встаньте ради Аллаха по двое','34:46'],['фосилаи сафарҳоямонро дур гардон','34:19'],['злой замысел объемлет','35:43'],['пардаи донаи хурмо','35:13'],['Кто оживит истлевшие кости','36:78'],['дастҳояшон бо Мо сухан мегӯянд','36:65'],['выкуп великой жертвой','37:107'],['гиёҳи яқтин','37:146'],['поместили на его престол тело','38:34'],['фармонравоии ӯро қавӣ гардондем','38:20'],['Не отчаивайтесь в милости Аллаха','39:53'],['Аз раҳмати Аллоҳ ноумед нашавед','39:53'],['Своё дело поручаю Аллаху','40:44'],['Кори худро ба Аллоҳ месупорам','40:44'],['отвечай тем, что лучше','41:34'],['Аз нишонаҳои Ӯ он аст, ки заминро хушк мебинӣ','41:39'],['решает свои дела через взаимный совет','42:38'],['пас аз ноумед шудани онҳо','42:28'],['дурён этот спутник','43:38'],['рӯдҳои аз зери ман равон','43:51'],['небо принесёт явный дым','44:10'],['либоси абрешими нозуку ғафс','44:53'],['в переменах ветров','45:5'],['ҳар умматро ба зону','45:28'],['даруй мне способность благодарить','46:15'],['дар роҳи рост устувор монданд','46:13'],['сердца закрыты своими замками','47:24'],['тадаббур намекунанд','47:24'],['присягали тебе под деревом','48:18'],['бо сарҳои тарошида','48:27'],['самый достойный из вас перед Аллахом','49:13'],['садояшонро паст мекунанд','49:3'],['ближе к нему, чем его шейная вена','50:16'],['наздаш нигаҳбони омода ҳаст','50:18'],['рассеивающими прах','51:1'],['дар саҳаргоҳон омурзиш металабиданд','51:18'],['сокровищницы твоего Господа','52:37'],['ҳангоми нопадид шудани ситораҳо','52:49'],['Сердце не опровергло того, что он увидел','53:11'],['ситораи Шиъро','53:49'],['Час приблизился, и Луна раскололась','54:1'],['навбати нӯшидан соҳиби худро дорад','54:28'],['Солнце и Луна следуют точному счёту','55:5'],['ду чашмаи фавворазан ҳаст','55:66'],['разве вы создаёте из него человека','56:59'],['ҷуз покшудагон ба он даст намерасонанд','56:79'],['справедливость. Мы ниспослали железо','57:25'],['ду насиб аз раҳмати Худ','57:28'],['слышит ваш разговор','58:1'],['дар маҷлисҳо ҷой кушоед','58:11'],['приготовил на завтра','59:18'],['мол танҳо миёни сарватмандони шумо','59:7'],['тайного расположения','60:1'],['барои дин бо шумо наҷангидаанд','60:8'],['прочно сложенное здание','61:4'],['дар замин пароканда шавед','62:10'],['لا تلهكم اموالكم','63:9'],['горькие последствия своих поступков','64:5'],['муҳлати интизории заноне','65:4'],['اتمم لنا نورنا','66:8'],['складывающих крылья','67:19'],['соҳибони боғро','68:17'],['سبع ليال وثمانية ايام','69:7'],['расплавленному металлу','70:8'],['ангушт ба гӯшҳояшон','71:7'],['قرانا عجبا','72:1'],['дайте Аллаху добрый заём','73:20'],['лашкарҳои парвардигоратро','74:31'],['الن نجمع عظامه','75:3'],['примесью камфоры','76:5'],['сешоха','77:30'],['وجعلنا الليل لباسا','78:10'],['Господь позвал его в священной долине Тува','79:16'],['бонги гӯшкаркунанда','80:33'],['واذا النجوم انكدرت','81:2'],['могилы будут разворочены','82:4'],['оби Тасним','83:27'],['вечерним заревом','84:16'],['дар Лавҳи Маҳфуз','85:22'],['النجم الثاقب','86:3'],['свитках Ибрахима','87:19'],['ба шутурон','88:17'],['нашедшая покой','89:27'],['ағбаи душвор','90:11'],['قد افلح من زكى','91:9'],['قد افلح من تزكى','87:14'],['огне, который полыхает','92:14'],['светлым утром','93:1'],['ведь вместе с тяготой','94:5'],['инжиром','95:1'],['واسجد واقترب','96:19'],['шаби қадр аз','97:3'],['боғҳои ҷовидонист','98:8'],['  БЕССМЕРТНЫМ','104:3'],['вазни заррае некӣ','99:7'],['نار حامية','101:11'],['о дарованных благах','102:8'],['комилан огоҳ','100:11']]){
    await search.fill(phrase);
    // These phrases now have two valid verse hits. Verify both, then open the requested verse.
    if(['28:54','39:53','47:24'].includes(key)){
      await page.waitForSelector('[data-verse-results][data-ready]');
      const expected=key==='28:54'?['13:22','28:54']:key==='39:53'?['12:87','39:53']:phrase==='тадаббур намекунанд'?['4:82','47:24']:['47:24'];
      assert.deepEqual(await matches.evaluateAll(hits=>hits.map(hit=>hit.dataset.ayah)),expected);
      await page.locator('.verse-hit[data-ayah="'+key+'"]').click();
    } else await search.press('Enter');
    await page.waitForSelector('[data-commentary="'+key+'"] a');
    if(key==='104:3'){
      const selector=await page.locator('html').getAttribute('lang')==='tg'?'[data-match-translation]':'[data-current-ayah] .verse-translation';
      assert.match(await page.locator(selector).textContent(),/бессмертным/);
    }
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
