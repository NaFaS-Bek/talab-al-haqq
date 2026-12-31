'use strict';
/*
 * Real Playwright service-worker tests against a complete locally built PWA.
 * HTTP servers on :8766 (valid) and :8767 (one intentionally tampered file)
 * must already be running. No network service or external religious data needed.
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8766/';
const broken='http://127.0.0.1:8767/';
const dir=path.resolve('build/website');
const files=fs.readdirSync(dir).filter(p=>p.endsWith('.html')).sort();
assert(files.length>=22,'Offline package must include every curriculum page');

function sha256(bytes){return createHash('sha256').update(bytes).digest('hex')}
function releaseOf(code){
  const match=code.match(/^const RELEASE = (\{[^\r\n]+\});\r?$/m);
  assert(match,'Generated service worker missing embedded release');
  return JSON.parse(match[1]);
}
function makeUpdate(){
  const swPath=path.join(dir,'sw.js');
  const indexPath=path.join(dir,'index.html');
  const old=fs.readFileSync(swPath,'utf8');
  const release=releaseOf(old);
  const marker='<!-- test-only second offline release; not copied into project sources -->';
  fs.appendFileSync(indexPath,'\n'+marker+'\n');
  release.resources['index.html']=sha256(fs.readFileSync(indexPath));
  // Source manifest paths are sorted; JSON serialization preserves insertion order.
  // Preserve the Python manifest's canonical lexicographic key order.
  release.version=sha256(JSON.stringify(release.resources));
  const next=old.replace(/^const RELEASE = \{[^\r\n]+\};\r?$/m,
    'const RELEASE = '+JSON.stringify(release)+';');
  assert.notEqual(next,old,'SW update should change source');
  fs.writeFileSync(swPath,next);
  return {version:release.version,marker};
}
function stored(page,key){return page.evaluate(k=>localStorage.getItem(k),key)}
async function workerStatus(page){
  return page.evaluate(()=>new Promise((resolve,reject)=>{
    const worker=navigator.serviceWorker.controller;
    if(!worker){reject(Error('Service worker does not control this page'));return}
    const channel=new MessageChannel();
    const abort=setTimeout(()=>reject(Error('Worker status timed out')),12000);
    channel.port1.onmessage=e=>{clearTimeout(abort);channel.port1.close();resolve(e.data)};
    worker.postMessage({type:'NFS_PWA_STATUS'},[channel.port2]);
  }));
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const context=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844}});
  const page=await context.newPage();
  const jsErrors=[];
  page.on('pageerror',e=>jsErrors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('#screen .hero h1').waitFor({state:'visible',timeout:30000});
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker?.controller),null,{timeout:120000});
  await page.waitForFunction(()=>document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',
    null,{timeout:120000});
  const initial=await workerStatus(page);
  assert.equal(initial.state,'ready','All cached assets must be verified before offline ready');
  assert(initial.total>=30,'Incomplete offline resource inventory');
  assert(/^[0-9a-f]{64}$/.test(initial.version),'Missing content version hash');

  // The homepage presents the project alone in both language modes.
  for(const lang of ['ru','tg','ru']){
    const control=page.locator('#talab-lang-switch [data-language="'+lang+'"]');
    if(await control.getAttribute('aria-pressed')!=='true') await control.click();
    await page.locator('#screen .trust-card').waitFor();
    assert(!/NaFaS-Bek/i.test(await page.locator('#screen .trust-card').innerText()),'Personal founder name must not be displayed on '+lang+' homepage');
    assert(await page.locator('#screen .trust-card [data-project-name]').count()===1,'Project attribution missing');
    const aboutPage=lang==='tg'?'about-tg.html':'about.html';
    assert(await page.locator('#screen .trust-card a[href="'+aboutPage+'#rights"]').count()===1,'Localized reuse terms link missing');
  }

  // Real UI interactions before disconnecting: theme, favorite, counter, reading.
  await page.locator('.bottom [data-tab="library"]').click();
  await page.locator('#search').fill('Адам');
  await page.locator('[data-open="lib:prophet_adam"]').first().click();
  await page.locator('#detail [data-fav]').click();
  await page.keyboard.press('Escape');
  await page.locator('#themeBtn').click();
  await page.locator('.bottom [data-tab="dua"]').click();
  await page.locator('[data-dua-group="morning"]').click();
  const firstDua=page.locator('[data-open^="dua:"]').first();
  const countKey=await firstDua.getAttribute('data-open');
  await firstDua.click();
  assert(await page.locator('#detail [data-count="plus"]').count()>0,
    'A real dhikr should have a count control');
  await page.locator('#detail [data-count="plus"]').click();
  await page.keyboard.press('Escape');
  await page.locator('#nav [data-tab="home"]').click();
  await page.locator('.hero [data-beginner]').click();
  await page.locator('[data-beginner-mark="five-pillars"]').click();
  await page.locator('[data-course-count]').waitFor();
  await page.locator('[data-course-stage="five-pillars"] > summary').click();
  await page.locator('[data-course-mark="five-pillars-1"]').click();
  assert.equal(await page.locator('[data-course-count]').textContent(),'1 / 23');
  await page.locator('#nav [data-tab="home"]').click();
  await page.locator('#nav [data-tab="quran"]').click();
  await page.locator('#search').fill('113:4');await page.locator('#search').press('Enter');
  await page.waitForSelector('[data-commentary="113:4"] a');
  await page.locator('[data-q-bookmark="113:4"]').click();
  await page.locator('#nav [data-tab="home"]').click();
  const migratedWisdomIds=['wisdom_q_5_2','wisdom_q_5_39','wisdom_q_7_23','wisdom_q_7_205'];
  const wisdomSnapshot=()=>page.evaluate(ids=>ids.map(id=>{
    const card=db.wisdom_quran.items.find(x=>x.id===id);
    if(!card?.arabicText || !card?.meaningRu) throw Error('Missing hydrated Wisdom record '+id);
    return [card.id,card.arabicText,card.meaningRu];
  }),migratedWisdomIds);
  const wisdomBefore=await wisdomSnapshot();
  const baseline={
    favs:await stored(page,'nfs_favs'),
    counts:await stored(page,'nfs_counts'),
    theme:await stored(page,'nfs_theme'),
    reading:await stored(page,'nfs_reading'),
    beginner:await stored(page,'nfs_beginner_read_v1'),
    course:await stored(page,'nfs_beginner_path_v1'),
    bookmarks:await stored(page,'nfs_quran_bookmarks_v1')
  };
  assert(baseline.favs?.includes('lib:prophet_adam'),'Favorite must be saved');
  assert(baseline.counts?.includes(countKey.split(':')[1]),'Dhikr count must be saved');
  assert(baseline.reading?.includes('last'),'Reading progress must be saved');

  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#screen .hero h1').waitFor();
  assert.deepEqual(await wisdomSnapshot(),wisdomBefore,'Migrated Wisdom strings must survive offline reload');
  await page.locator('.hero [data-beginner]').click();
  assert.equal(await page.locator('[data-beginner-count]').textContent(),'1 / 9');
  await page.locator('[data-course-count]').waitFor();
  assert.equal(await page.locator('[data-course-count]').textContent(),'1 / 23','Independent course progress offline');
  await page.locator('[data-beginner-next]').click();
  await page.waitForURL('**/pillar-shahada.html?from=beginner');
  await page.locator('#beginner-lesson-end a').click();
  await page.waitForURL('**/#beginner');
  await page.locator('[data-beginner-count]').waitFor();
  assert.equal(await page.locator('[data-beginner-count]').textContent(),'1 / 9','Offline open should not change checklist');
  await page.locator('#nav [data-tab="quran"]').click();
  // Only explicitly saved verse bookmarks are available on the personal dashboard.
  await page.locator('#navMore').click();await page.locator('#nav [data-tab="progress"]').click();
  await page.waitForURL('**/#progress');
  assert.equal(await page.locator('[data-progress-bookmarks]').textContent(),'1');
  await page.locator('.progress-bookmarks [data-q-open-saved="113:4"]').click();
  await page.waitForSelector('[data-commentary="113:4"] a');
  assert.equal(await page.locator('[data-q-bookmark="113:4"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-reader-tools] summary').click();
  await page.locator('#q-jump-surah').selectOption('104');
  await page.locator('#q-jump-verse').fill('3');
  await page.locator('#q-jump-form button[type=submit]').click();
  await page.waitForSelector('[data-commentary="104:3"] a');
  assert.equal(await page.locator('[data-current-ayah]').getAttribute('data-current-ayah'),'104:3','Offline tools open the exact verse');
  await page.locator('[data-q-list]').click();
  // Cold search index, with the network already disconnected.
  for(const [phrase,key] of [['кого со всех сторон окружил его грех','2:81'],['ни дремота, ни сон','2:255'],['ба андозаи тавонаш бор намегузорад','2:286'],['голова запылала сединой','19:4'],['сухани беҳуда намешунаванд','19:62'],['وهن العظم مني','19:4'],['развяжи узел моего языка','20:27'],['донишамро биафзо','20:114'],['Если будет что-либо весом с горчичное зерно','21:47'],['барои Иброҳим сардиву саломатӣ','21:69'],['Ни мясо, ни кровь не достигают','22:37'],['дайрҳо, калисоҳо, куништҳо','22:40'],['не возлагаем на душу ничего сверх','23:62'],['дар ҷойгоҳи мубораке фуруд овар','23:29'],['сияющая жемчужная звезда','24:35'],['бигзор онҳое','24:58'],['укрепить им твоё сердце','25:32'],['миёни ин ду роҳи миёнаро','25:67'],['ты изнуряешь себя скорбью','26:3'],['бо тарозуи дуруст вазн кунед','26:182'],['словно это он','27:42'],['тахти бузурге дорад','27:23'],['я нуждаюсь в любом благе','28:24'],['бадиро бо некӣ дур мекунанд','28:54'],['самое непрочное жилище','29:41'],['некӯтарин шева баҳс','29:46'],['различие ваших языков и цветов кожи','30:22'],['фарох ва танг мекунад','30:37'],['не отворачивай щеки от людей','31:18'],['нохуштарин овозҳо','31:19'],['их бока удаляются от постелей','32:16'],['замини бегиёҳ','32:27'],['говорите верное слово','33:70'],['амонатро ба осмонҳо','33:72'],['встаньте ради Аллаха по двое','34:46'],['фосилаи сафарҳоямонро дур гардон','34:19'],['злой замысел объемлет','35:43'],['пардаи донаи хурмо','35:13'],['Кто оживит истлевшие кости','36:78'],['дастҳояшон бо Мо сухан мегӯянд','36:65'],['выкуп великой жертвой','37:107'],['гиёҳи яқтин','37:146'],['поместили на его престол тело','38:34'],['фармонравоии ӯро қавӣ гардондем','38:20'],['Не отчаивайтесь в милости Аллаха','39:53'],['Аз раҳмати Аллоҳ ноумед нашавед','39:53'],['Своё дело поручаю Аллаху','40:44'],['Кори худро ба Аллоҳ месупорам','40:44'],['отвечай тем, что лучше','41:34'],['Аз нишонаҳои Ӯ он аст, ки заминро хушк мебинӣ','41:39'],['решает свои дела через взаимный совет','42:38'],['пас аз ноумед шудани онҳо','42:28'],['дурён этот спутник','43:38'],['рӯдҳои аз зери ман равон','43:51'],['небо принесёт явный дым','44:10'],['либоси абрешими нозуку ғафс','44:53'],['в переменах ветров','45:5'],['ҳар умматро ба зону','45:28'],['даруй мне способность благодарить','46:15'],['дар роҳи рост устувор монданд','46:13'],['сердца закрыты своими замками','47:24'],['тадаббур намекунанд','47:24'],['присягали тебе под деревом','48:18'],['бо сарҳои тарошида','48:27'],['самый достойный из вас перед Аллахом','49:13'],['садояшонро паст мекунанд','49:3'],['ближе к нему, чем его шейная вена','50:16'],['наздаш нигаҳбони омода ҳаст','50:18'],['рассеивающими прах','51:1'],['дар саҳаргоҳон омурзиш металабиданд','51:18'],['сокровищницы твоего Господа','52:37'],['ҳангоми нопадид шудани ситораҳо','52:49'],['Сердце не опровергло того, что он увидел','53:11'],['ситораи Шиъро','53:49'],['Час приблизился, и Луна раскололась','54:1'],['навбати нӯшидан соҳиби худро дорад','54:28'],['Солнце и Луна следуют точному счёту','55:5'],['ду чашмаи фавворазан ҳаст','55:66'],['разве вы создаёте из него человека','56:59'],['ҷуз покшудагон ба он даст намерасонанд','56:79'],['справедливость. Мы ниспослали железо','57:25'],['ду насиб аз раҳмати Худ','57:28'],['слышит ваш разговор','58:1'],['дар маҷлисҳо ҷой кушоед','58:11'],['приготовил на завтра','59:18'],['мол танҳо миёни сарватмандони шумо','59:7'],['тайного расположения','60:1'],['барои дин бо шумо наҷангидаанд','60:8'],['прочно сложенное здание','61:4'],['дар замин пароканда шавед','62:10'],['لا تلهكم اموالكم','63:9'],['горькие последствия своих поступков','64:5'],['муҳлати интизории заноне','65:4'],['اتمم لنا نورنا','66:8'],['складывающих крылья','67:19'],['соҳибони боғро','68:17'],['سبع ليال وثمانية ايام','69:7'],['расплавленному металлу','70:8'],['ангушт ба гӯшҳояшон','71:7'],['قرانا عجبا','72:1'],['дайте Аллаху добрый заём','73:20'],['лашкарҳои парвардигоратро','74:31'],['الن نجمع عظامه','75:3'],['примесью камфоры','76:5'],['сешоха','77:30'],['وجعلنا الليل لباسا','78:10'],['Господь позвал его в священной долине Тува','79:16'],['бонги гӯшкаркунанда','80:33'],['واذا النجوم انكدرت','81:2'],['могилы будут разворочены','82:4'],['оби Тасним','83:27'],['вечерним заревом','84:16'],['дар Лавҳи Маҳфуз','85:22'],['النجم الثاقب','86:3'],['свитках Ибрахима','87:19'],['ба шутурон','88:17'],['нашедшая покой','89:27'],['ағбаи душвор','90:11'],['قد افلح من زكى','91:9'],['قد افلح من تزكى','87:14'],['огне, который полыхает','92:14'],['светлым утром','93:1'],['ведь вместе с тяготой','94:5'],['инжиром','95:1'],['واسجد واقترب','96:19'],['шаби қадр аз','97:3'],['боғҳои ҷовидонист','98:8'],['бессмертным','104:3'],['вазни заррае некӣ','99:7'],['نار حامية','101:11'],['إياك نعبد وإياك نستعين','1:5'],['грубо отталкивает сироту','107:2']]){
    await page.fill('#search',phrase);
    // New surahs can introduce legitimate earlier matches for the same phrase.
    if(['28:54','39:53','47:24'].includes(key)){
      await page.waitForSelector('[data-verse-results][data-ready]');
      const expected=key==='28:54'?['13:22','28:54']:key==='39:53'?['12:87','39:53']:phrase==='тадаббур намекунанд'?['4:82','47:24']:['47:24'];
      assert.deepEqual(await page.locator('.verse-hit').evaluateAll(hits=>hits.map(hit=>hit.dataset.ayah)),expected);
      await page.locator('.verse-hit[data-ayah="'+key+'"]').click();
    } else await page.press('#search','Enter');
    // The first offline full-corpus search reads 500 cached chunks. Retain the exact match, allow cold-index startup on slow runners.
    await page.waitForSelector('[data-commentary="'+key+'"] a',{timeout:key==='2:81'?120000:8000});
    assert.equal(await page.locator('[data-current-ayah]').getAttribute('data-current-ayah'),key);
    await page.click('[data-q-list]');
  }
  await page.fill('#search','قد افلح من');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.deepEqual(await page.locator('.verse-hit').evaluateAll(hits=>hits.map(h=>h.dataset.ayah)),['87:14','91:9']);
  await page.click('.verse-hit[data-ayah="87:14"]');
  await page.waitForSelector('[data-commentary="87:14"] a');
  await page.click('[data-q-list]');
  await page.fill('#search','العالمين');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.equal(await page.locator('.verse-hit').count(),15);
  const moreVerseResults=page.locator('[data-verse-results] > button.action');
  while(await moreVerseResults.count()) await moreVerseResults.click();
  assert.deepEqual(await page.locator('.verse-hit').evaluateAll(hits=>hits.map(h=>h.dataset.ayah)),['1:2','2:47','2:122','2:131','2:251','3:33','3:42','3:97','5:20','5:28','5:115','6:45','6:71','6:86','6:162','7:54','7:61','7:67','7:80','7:104','7:121','7:140','10:10','10:37','15:70','26:16','26:23','26:47','26:77','26:98','26:109','26:127','26:145','26:164','26:165','26:180','26:192','27:8','27:44','28:30','29:6','29:10','29:28','32:2','37:79','37:87','37:182','39:75','40:64','40:65','40:66','41:9','43:46','44:32','45:16','45:36','56:80','59:16','69:43','81:29','83:6']);
  await page.click('.verse-hit[data-ayah="81:29"]');
  await page.waitForSelector('[data-commentary="81:29"] a');
  await page.click('[data-q-list]');
  await page.fill('#search','Горе в тот день тем, кто отвергает истину');
  await page.waitForSelector('[data-verse-results][data-ready]');
  assert.deepEqual(await page.locator('.verse-hit').evaluateAll(hits=>hits.map(h=>h.dataset.ayah)),['77:15','77:19','77:24','77:28','77:34','77:37','77:40','77:45','77:47','77:49']);
  await page.click('.verse-hit[data-ayah="77:49"]');
  await page.waitForSelector('[data-commentary="77:49"] a');
  await page.click('[data-q-list]');
  await page.fill('#search','сироту');
  await page.waitForSelector('[data-verse-results][data-ready]');
  for(const key of ['76:8','90:15','93:9','107:2']){
    assert.equal(await page.locator('.verse-hit[data-ayah="'+key+'"]').count(),1,key);
  }
  await page.click('.verse-hit[data-ayah="93:9"]');
  await page.waitForSelector('[data-commentary="93:9"] a');
  await page.click('[data-q-list]');
  for(const key of ['1:5','109:1','107:3','107:4','111:5','20:135','19:20','19:21','19:98','18:110','17:111','16:128','15:99','14:52','13:43','12:111','11:123','10:109','9:1','9:20','9:21','9:129','8:75','7:206','6:165','5:6','5:120','4:1','4:20','4:21','4:43','4:176','3:1','3:20','3:21','3:61','3:195','3:200']){
    await page.locator('#search').fill(key);
    await page.locator('#search').press('Enter');
    await page.locator('[data-commentary] a').waitFor({timeout:5000});
    assert.equal(await page.locator('[data-commentary]').getAttribute('data-commentary'),key);
    if(key==='5:6'||key==='4:43'){
      const note=key==='5:6'?require('../data/quran/batch70-s5-a.json').verses[key].note:require('../data/quran/batch71-s4-c.json').verses[key].note;
      assert.equal(await page.locator('[data-commentary] .bodycopy').textContent(),note.ru);
      await page.locator('[data-language="tg"]').click();
      await page.waitForSelector('[data-commentary="'+key+'"] a');
      assert.equal(await page.locator('[data-commentary] .bodycopy').textContent(),note.tg);
      await page.locator('[data-language="ru"]').click();
    }
    await page.locator('[data-q-list]').click();
  }

  for(const name of files){
    const response=await page.goto(new URL(name,base).href,{waitUntil:'domcontentloaded',timeout:15000});
    assert.equal(response?.status(),200,'Cached offline navigation failed: '+name);
    const expectedBrand=name.endsWith('-tg.html')?'Талаб ал-Ҳаққ':'Талаб аль-Хакк';
    assert((await page.title()).includes(expectedBrand),'Offline page has wrong title: '+name);
    assert.equal(await page.locator('html').getAttribute('lang'),name.endsWith('-tg.html')?'tg':'ru',
      'Offline page has wrong document language: '+name);
  }
  // The service worker also resolves clean Workers URLs to the verified HTML bytes.
  for(const [stem,anchor] of [['about',''],['stories','#story-abubakr'],['family-rights','#disagreements']]){
    const suffix='?from=offline'+anchor;
    for(const lang of ['tg','ru']){
      const clean=stem+(lang==='tg'?'-tg':'');
      const response=await page.goto(new URL(clean+suffix,base).href,{waitUntil:'domcontentloaded'});
      assert.equal(response?.status(),200,'Offline clean URL: '+clean);
      assert.equal(await page.locator('html').getAttribute('lang'),lang,'Offline clean URL locale: '+clean);
      assert((await page.title()).includes(lang==='tg'?'Талаб ал-Ҳаққ':'Талаб аль-Хакк'),'Offline clean URL title: '+clean);
      const other=lang==='tg'?'ru':'tg';
      const target=stem+(other==='tg'?'-tg':'')+'.html'+suffix;
      await Promise.all([page.waitForURL(new URL(target,base).href,{waitUntil:'domcontentloaded',timeout:15000}),
        page.locator('#talab-lang-switch [data-language="'+other+'"]').click()]);
      assert.equal(await page.locator('html').getAttribute('lang'),other,'Offline clean URL locale switch: '+clean);
    }
  }
  // Return to the original Russian locale before checking the saved application state.
  await page.goto(new URL('about.html',base).href,{waitUntil:'domcontentloaded'});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('#screen .hero h1').waitFor({state:'visible',timeout:18000});
  await page.waitForFunction(()=>document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн');
  assert.deepEqual(await workerStatus(page),{state:'ready',version:initial.version,
    activeVersion:initial.activeVersion,total:initial.total},'Offline ready should remain verified');
  for(const [name,key] of Object.entries({
    favs:'nfs_favs',counts:'nfs_counts',theme:'nfs_theme',reading:'nfs_reading',beginner:'nfs_beginner_read_v1',course:'nfs_beginner_path_v1',bookmarks:'nfs_quran_bookmarks_v1'
  }))assert.equal(await stored(page,key),baseline[name],
    'Offline navigation must not erase '+key);
  const offlineJson=await page.evaluate(async()=>{
    const r=await fetch('./data/content.json');
    return {status:r.status,json:await r.json()};
  });
  assert.equal(offlineJson.status,200,'Main catalog must be available offline');
  assert(offlineJson.json.catalog?.entries,'Downloaded Quran/dua catalog is incomplete');

  // Update from release v1 to v2 after reconnecting, without clearing local data.
  const {version:v2,marker}=makeUpdate();
  assert.notEqual(v2,initial.version,'Update needs a new content-addressed version');
  // The page stays open: reconnecting must discover the new release
  // by the 'online' listener installed during its last offline load.
  const updateNetwork=new Set();
  const trackUpdateRequest=request=>{
    if(request.serviceWorker() && request.url().startsWith(base)){
      updateNetwork.add(new URL(request.url()).pathname.slice(1));
    }
  };
  context.on('request',trackUpdateRequest);
  // A stale local byte sequence must never be copied merely on the matching manifest hash.
  await page.evaluate(async version=>{
    const name=(await caches.keys()).find(n=>n.endsWith(':content:'+version));
    const cache=await caches.open(name);
    await cache.put(new URL('style.css',location.href),new Response('tampered cached CSS'));
  },initial.version);
  await context.setOffline(false);
  await page.waitForFunction(()=>Boolean(document.querySelector('#updateBanner')&&!document.querySelector('#updateBanner').hidden),
    null,{timeout:120000});
  context.off('request',trackUpdateRequest);
  assert(updateNetwork.has('index.html'),'Only the changed HTML needs a fresh verified fetch');
  assert(updateNetwork.has('style.css'),'A corrupted cached resource must be fetched again');
  assert(!updateNetwork.has('data/content.json'),'Unchanged content must not download again');
  assert(!updateNetwork.has('app.js'),'Unchanged application must not download again');
  console.log('Incremental network downloads:',[...updateNetwork].sort().join(', '));
  // Wait for the controllerchange-triggered reload to settle. Polling the
  // controller before its navigation finishes can briefly see the old client.
  const upgradeNavigation=page.waitForNavigation({waitUntil:'domcontentloaded',timeout:120000});
  await page.locator('#reloadUpdate').click();
  await upgradeNavigation;
  await page.locator('#screen .hero h1').waitFor({state:'visible',timeout:30000});
  await page.waitForFunction(async expected=>{
    if(!navigator.serviceWorker.controller)return false;
    const response=await new Promise(resolve=>{
      const ch=new MessageChannel();
      ch.port1.onmessage=e=>{ch.port1.close();resolve(e.data)};
      navigator.serviceWorker.controller.postMessage({type:'NFS_PWA_STATUS'},[ch.port2]);
    });
    return response.state==='ready'&&response.activeVersion===expected;
  },v2,{timeout:120000});
  await page.waitForFunction(()=>document.querySelector('#offlineStatus')?.textContent==='Доступно офлайн',
    null,{timeout:30000});
  const upgraded=await workerStatus(page);
  assert.equal(upgraded.activeVersion,v2,'New worker must be active after accepting update');
  // Eviction of an individual resource repairs only that resource, without installing again.
  await page.evaluate(async version=>{
    const name=(await caches.keys()).find(n=>n.endsWith(':content:'+version));
    await (await caches.open(name)).delete(new URL('about.html',location.href));
  },v2);
  assert.equal((await workerStatus(page)).state,'ready','A missing resource repairs on status check');
  assert.equal((await workerStatus(page)).version,v2,'Repair must not change the release');
  for(const [name,key] of Object.entries({
    favs:'nfs_favs',counts:'nfs_counts',theme:'nfs_theme',reading:'nfs_reading',beginner:'nfs_beginner_read_v1',course:'nfs_beginner_path_v1',bookmarks:'nfs_quran_bookmarks_v1'
  }))assert.equal(await stored(page,key),baseline[name],
    'Update must preserve existing user data: '+key);
  await context.setOffline(true);
  await page.goto(base,{waitUntil:'domcontentloaded'});
  const newHtml=await page.evaluate(async()=>await(await fetch('./index.html')).text());
  assert(newHtml.includes(marker),'Updated offline cache must serve v2 content');
  await page.locator('#screen .hero h1').waitFor({state:'visible',timeout:15000});
  assert.equal((await workerStatus(page)).activeVersion,v2,'Update must still work offline');
  // Historical sources must be readable in Tajik even without a network or an external site.
  await page.locator('#talab-lang-switch [data-language="tg"]').click();
  await page.locator('#nav [data-tab="library"]').click();
  await page.locator('[data-knowledge-group="events"]').click();
  await page.locator('#screen [data-open="history:event_quran_transmission"]').click();
  const eventSource=page.locator('#detail #materialSource');
  await eventSource.locator(':scope > summary').click();
  const eventRecord=eventSource.locator('.source-record').filter({has:page.locator('a[href="https://sunnah.com/bukhari:4986"]')});
  assert.equal(await eventRecord.locator('[data-library-source-tg="excerptRu"]').count(),1);
  assert.match(await eventRecord.locator('[data-library-source-tg="excerptRu"]').innerText(),/Зайд/);
  await page.keyboard.press('Escape');
  await page.locator('[data-back="library"]').click();
  await page.locator('[data-knowledge-group="caliphs"]').click();
  await page.locator('#screen [data-open="caliph:person_abu_bakr"]').click();
  const biographySource=page.locator('#detail #materialSource');
  await biographySource.locator(':scope > summary').click();
  const biographyRecord=biographySource.locator('.source-record').filter({has:page.locator('a[href="https://sunnah.com/bukhari:4986"]')});
  assert.equal(await biographyRecord.locator('[data-library-source-summary][lang="tg"]').count(),1);
  assert.equal(await biographyRecord.locator('[data-library-source-tg="excerptRu"]').count(),0,'Biography must retain its own source record');
  await context.close();

  // Tampered file served against a signed manifest must fail install atomically.
  const corruptContext=await browser.newContext({serviceWorkers:'allow'});
  const corrupt=await corruptContext.newPage();
  await corrupt.goto(broken,{waitUntil:'domcontentloaded'});
  await corrupt.locator('#screen .hero h1').waitFor({state:'visible',timeout:30000});
  await corrupt.waitForFunction(()=>document.querySelector('#offlineStatus')?.textContent.includes('Офлайн-загрузка не завершена'),
    null,{timeout:90000});
  assert.equal(await corrupt.evaluate(()=>!!navigator.serviceWorker.controller),false,
    'Corrupted offline release must not claim control');
  const cacheReady=await corrupt.evaluate(async()=>{
    const names=await caches.keys();
    return names.some(n=>n.includes(':content:'));
  });
  assert.equal(cacheReady,false,'Partial/incomplete signed releases must not be retained as ready');
  await corruptContext.close();
  assert.deepEqual(jsErrors,[],'Offline PWA caused JavaScript errors');
  console.log('PASS: initial verified install for '+initial.total+' assets, '+
    files.length+' offline HTML navigations, catalog, favorite/count/theme/reading preservation, '+
    'content-addressed update, and tampered-asset rejection');
  console.log('NOT CERTIFIED: all real iOS Safari devices, arbitrary quota exhaustion, external online links');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
