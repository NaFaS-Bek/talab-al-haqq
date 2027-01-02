const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),assert=require('node:assert/strict'),path=require('path');
const out=path.resolve('build/dua-navigation-screens');fs.mkdirSync(out,{recursive:true});
const data=require(path.resolve('data/content.json')),entries=[...data.catalog.entries,...data.catalog_additions.entries];
const server=http.createServer((req,res)=>{
 let file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';
 if(!/^[a-zA-Z0-9._/-]+$/.test(file)||file.includes('..')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
 res.setHeader('content-type',({js:'application/javascript',css:'text/css',json:'application/json',html:'text/html',woff2:'font/woff2',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'})[file.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(file).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/',b=await chromium.launch();
 const ids=p=>p.locator('#screen [data-open^="dua:"]').evaluateAll(es=>es.map(e=>e.dataset.open.slice(4)));
 const more='#screen .sectionhead button[data-tab="dua"]', group=k=>'[data-dua-group="'+k+'"]',link=k=>'[data-tab="dua"][data-filter="'+k+'"]';
 const errors=[];const page=async(opts={})=>{let p=await b.newPage({serviceWorkers:'block',...opts});p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(String(e)));return p};
 const go=async(p,h='')=>{await p.goto(base+h);await p.waitForSelector('#screen '+(h?'#search':'.daily-grid'))};
 try{
 console.log('Chrome',b.version());
 if(process.argv.includes('--before')){
 const p=await page({viewport:{width:390,height:844}});await go(p);console.log('home',await ids(p));await p.click(more);
 console.log('more',p.url(),await p.locator('[data-dua-group]').evaluateAll(es=>es.map(e=>e.dataset.duaGroup)));
 await p.screenshot({path:path.join(out,'before.png')});await p.click(group('hardship'));console.log('existing hardship',await ids(p));
 return}
const mode=process.argv[2]||'all';
 const match=h=>u=>u.hash===h;
 const hard=entries.filter(x=>x.categoryIds.some(k=>['hardship','health','anxiety'].includes(k))&&x.contentKind==='dua').map(x=>x.id);
 assert.equal(hard.length,14);assert.equal(new Set(entries.map(x=>x.id)).size,43);
 const widthOK=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url());
 const hero=['h_muslim_2202','h_bukhari_6369','q_27_19'];const debt='h_bukhari_6369';
 const homeIds=p=>p.locator('#screen .sectionhead:has(button[data-tab=dua]) ~ [data-open]').evaluateAll(es=>es.map(e=>e.dataset.open.slice(4)));
 const check=async p=>{await p.waitForURL(match('#dua/hardship'));await p.waitForSelector('[data-open="dua:q_2_250"]');assert.deepEqual((await ids(p)).sort(),[...hard].sort());await widthOK(p)};
 if(['all','main'].includes(mode)){
 for(const width of [320,390,1280,1920]){
 const p=await page({viewport:{width,height:844}});
 for(const lang of ['ru','tg'])for(const light of [false,true]){
 await go(p);
 if(await p.getAttribute('html','lang')!==lang)await p.click('[data-language="'+lang+'"]');
 if(await p.evaluate(()=>document.body.classList.contains('light'))!==light)await p.click('#themeBtn');
 assert.equal(await p.getAttribute('html','lang'),lang);
 assert.equal(await p.evaluate(()=>document.body.classList.contains('light')),light);
 await widthOK(p);assert.deepEqual(await homeIds(p),hero);
 assert.match(await p.innerText(more),lang==='ru'?/Смотреть всё/:/Ҳамаро дидан/);
 await p.locator(more).evaluate(e=>e.scrollIntoView({block:'center'}));
 if([390,1280].includes(width)&&light===(lang==='ru'))await p.screenshot({path:path.join(out,'home-'+width+'-'+lang+'.png')});
 if(light){await p.focus(more);await p.keyboard.press('Enter')}else await p.click(more);
 await p.waitForURL(match('#dua'));await p.click(group('hardship'));await check(p);
 assert.match(await p.innerText('#screen h2'),lang==='ru'?/Дуа в трудные моменты/:/Дуоҳо дар лаҳзаҳои душвор/);
 if([390,1280].includes(width)&&light===(lang==='ru'))await p.screenshot({path:path.join(out,'list-'+width+'-'+lang+'.png')});
 await p.goBack();await p.waitForURL(match('#dua'));await p.goBack();await p.waitForSelector(more);assert.equal(new URL(p.url()).hash,'');
 await p.goForward();await p.waitForURL(match('#dua'));await p.goForward();await check(p);await p.reload();await check(p);
 await p.click('[data-back=dua]');await p.waitForURL(match('#dua'));await widthOK(p);
 assert.equal(await p.locator('[data-dua-group=study],[data-dua-group=surahs],[data-dua-group=morning],[data-dua-group=evening]').count(),0);
 await p.click(group('hardship'));await check(p);
 }
 console.log('PASS home -> hardship, keyboard, back/forward, reload, RU/TG light/dark',width);await p.close();
 }}
 if(['all','links'].includes(mode)){
 const p=await page({viewport:{width:390,height:844}});await go(p,'#dua/hardship');await check(p);
 await p.fill('#search','тяжести долгов');assert.deepEqual(await ids(p),[debt]);
 await p.fill('#search','');await check(p);
 await p.click('[data-open="dua:'+debt+'"]');await p.click('[data-fav="dua:'+debt+'"]');await p.click('#modal button[data-close]');await check(p);
 await p.goto(base+'#favorites');await p.waitForSelector('[data-open="dua:'+debt+'"]');await p.reload();await p.waitForSelector('[data-open="dua:'+debt+'"]');
 await p.click('#qSearchBtn');await p.selectOption('#site-filter','dua');await p.fill('#search','тяжести долгов');
 await p.locator('[data-result*="h_bukhari_6369"]').first().click();await p.waitForSelector('#detail [data-fav]');assert(new URL(p.url()).hash.endsWith('dua:'+debt));
 await p.click('#modal button[data-close]');await p.waitForSelector('#site-filter');
 console.log('PASS direct, search, fav, reload, global search');
 const seen=new Set();await go(p,'#dua');
 const cats=await p.locator('[data-dua-group]').evaluateAll(es=>es.map(e=>e.dataset.duaGroup));
 for(const k of cats){
 await p.click(group(k));const a=await ids(p);assert(a.length>0&&new Set(a).size===a.length,k);
 for(const id of a){assert.equal(entries.find(x=>x.id===id).contentKind,'dua');seen.add(id)}
 await p.click('[data-back=dua]');
 }
 for(const q of ['азкары','сура','а']){await p.fill('#search',q);for(const id of await ids(p))assert.equal(entries.find(x=>x.id===id).contentKind,'dua')}
 console.log('PASS categories',cats.length,'unique prayers',seen.size);
 for(const k of ['morning','evening','surahs','study','adhkar']){
 await go(p);await p.click(link(k));await p.waitForURL(match('#dua/'+k));const a=await ids(p);console.log(k,a.length);
 if(['morning','evening'].includes(k))assert.deepEqual(a,data.library.collections.find(c=>c.id===k).entryIds);
 else assert.equal(a.length,k==='adhkar'?2:7);
 a.forEach(x=>seen.add(x));await p.goBack();await p.waitForSelector(more);
 }
 assert.equal(seen.size,43);await go(p,'#dua/returning');assert.deepEqual(await ids(p),['h_muslim_2018a']);
 await go(p);await p.click('.feature-quran');await p.waitForSelector('.q-catalog');
 await p.goto(base+'#material/dua:q_surah_1');await p.waitForSelector('#detail [data-fav]');await p.reload();await p.waitForSelector('#detail [data-fav]');
 console.log('PASS 43/43 accessible, old direct link, Quran');await p.close()
 }
if(['all','pages'].includes(mode)){
 const pages=fs.readdirSync('.').filter(f=>f.endsWith('.html')).sort();assert.equal(pages.length,49);
 for(const f of pages){const s=fs.readFileSync(f,'utf8');assert(/<h1[ >]/i.test(s),f);assert(f==='index.html'||s.includes('href="./"'),f)}
 for(const width of [390,1280]){
 const p=await page({viewport:{width,height:844}});
 for(const file of pages){
 assert.equal((await p.goto(base+file)).status(),200);await widthOK(p);assert.equal(await p.locator('h1').count(),1,file);
 if(file!=='index.html'){assert.equal(await p.getAttribute('html','lang'),file.endsWith('-tg.html')?'tg':'ru');await p.locator('a[href="./"]:visible').first().click()}
 await p.click(more);await p.click(group('hardship'));await check(p);console.log('PASS',width,file);
 }await p.close();
 }}
 if(['all','offline'].includes(mode)){
 const p=await page({serviceWorkers:'allow',viewport:{width:390,height:844}});await go(p);
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#offlineStatus').textContent==='Доступно офлайн',null,{timeout:100000});
 const status=await p.evaluate(()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=e=>r(e.data);navigator.serviceWorker.controller.postMessage({type:'NFS_PWA_STATUS'},[c.port2])}));
 assert.equal(status.state,'ready');console.log('ready',status.total,status.version);
 await p.context().setOffline(true);await p.reload();await p.click(more);await p.click(group('hardship'));await check(p);
 await p.click('[data-language=tg]');await p.reload();await check(p);assert.equal(await p.getAttribute('html','lang'),'tg');
 await p.click('[data-open="dua:q_2_250"]');await p.waitForSelector('#detail [data-fav]');await p.click('#modal button[data-close]');await check(p);
 for(const k of ['morning','evening','study']){await go(p);await p.click(link(k));assert.equal((await ids(p)).length,7)}
 await p.click('#qSearchBtn');await p.selectOption('#site-filter','dua');await p.fill('#search','тяжести долгов');await p.locator('[data-result*="h_bukhari_6369"]').first().click();await p.waitForSelector('#detail [data-fav]');
 console.log('PASS offline RU/TG hardship, reading, study, morning/evening, search');await p.close();
 }
assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());