const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),assert=require('node:assert/strict'),path=require('path');
const out=path.resolve('build/dua-split-screens');fs.mkdirSync(out,{recursive:true});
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

 const expected=entries.filter(x=>x.contentKind==='dua'&&x.categoryIds.some(k=>['hardship','health','anxiety'].includes(k)));
 const verify=async(p,a)=>{assert.deepEqual((await ids(p)).sort(),a.map(x=>x.id).sort());assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))};
 assert.equal(expected.length,14);
 const tests=[['головная боль','h_muslim_2202'],['дарди сар','h_muslim_2202'],['Аллоҳумма раббан нос','h_bukhari_5743'],['Аллахумма инни','h_bukhari_6369'],['дарди бадан','h_muslim_2202'],['ربنا افرغ','q_2_250'],['ташвиш','h_bukhari_6369'],['Терпение и стойкость','q_2_250']];
 const extra=[['сипос','q_27_19'],['шукр','q_27_19'],['желание','q_5_114'],['орзу','q_5_114'],['за близких','q_17_24'],['наздикон','q_17_24']];
 const widthOK=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 for(const width of [320,390,1280]){
 const p=await page({viewport:{width,height:844},serviceWorkers:width===390?'allow':'block'});
 await go(p);
 if(width===390){
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#offlineStatus').textContent==='Доступно офлайн',null,{timeout:85000});await p.context().setOffline(true);await p.reload();
 }
 for(const lang of ['ru','tg']){
 await p.click('[data-language='+lang+']');
 assert.equal(await p.innerText('.sectionhead:has(button[data-tab=dua]) h2'),lang==='ru'?'Дуа':'Дуо');await p.focus(more);await p.keyboard.press('Enter');await p.waitForURL('**/#dua');
 assert.equal(await p.locator('.sectionhead:has(button[data-tab=dua]) h2').count(),0);
 assert.deepEqual((await p.locator('[data-dua-group]').evaluateAll(es=>es.slice(0,4).map(e=>e.dataset.duaGroup))),['hardship','gratitude','requests','others']);
 for(const [k,n] of [['gratitude',4],['requests',5],['others',5]]){
 await p.click(group(k));await p.waitForURL('**/#dua/'+k);const a=await ids(p);assert.equal(new Set(a).size,n);assert.equal(a.length,n);await widthOK(p);
 await p.reload();await p.waitForSelector('#search');assert.deepEqual(await ids(p),a);await p.goBack();await p.waitForSelector(group(k))}
 for(const [q,id] of [...tests,...extra]){
 await p.fill('#search',q);const a=await ids(p);assert(a.includes(id),q);assert.equal(new Set(a).size,a.length)}
 await p.fill('#search','');await p.click(group('hardship'));await p.waitForURL('**/#dua/hardship');
 await verify(p,expected);
 await p.click('#themeBtn');
 assert.match(await p.innerText(group('hardship-health')),lang==='ru'?/болезни и боли/:/беморӣ ва дард/);
 assert.match(await p.innerText(group('hardship-trials')),lang==='ru'?/тревоге и испытаниях/:/изтироб ва озмоишҳо/);
 for(const [q,id] of tests){await p.fill('#search',q);const found=await ids(p);assert(found.includes(id),q+' '+found);assert.equal(found.length,new Set(found).size)}
 await p.fill('#search','неттакойстроки');await verify(p,[]);await p.fill('#search','');
 for(const g of ['health','trials']){
 const a=expected.filter(x=>x.categoryIds.includes('health')===(g==='health'));
 await p.click(group('hardship-'+g));await p.waitForURL('**/#dua/hardship-'+g);await verify(p,a);
 await p.reload();await p.waitForSelector('#search');await verify(p,a);
 await p.locator('[data-open^="dua:"]').first().click();await p.waitForSelector('#detail [data-fav]');await p.click('#modal button[data-close]');await p.waitForURL('**/#dua/hardship-'+g);
 await p.goBack();await p.waitForURL('**/#dua/hardship');await verify(p,expected);
 await p.goForward();await p.waitForURL('**/#dua/hardship-'+g);await p.click(group('hardship'));await verify(p,expected);
 }
 console.log('PASS',width,lang,width===390?'offline':'online');await go(p)
 }
 if(width===390){
 await p.click(more);await p.click(group('hardship'));await p.fill('#search','дарди сар');await p.click('[data-language=ru]');assert.equal(await p.inputValue('#search'),'дарди сар');assert((await ids(p)).includes('h_muslim_2202'));
 await p.click('#qSearchBtn');await p.selectOption('#site-filter','dua');
 for(const [q,id] of [...tests,...extra]){await p.fill('#search',q);await p.waitForTimeout(360);await p.locator('[data-result*="'+id+'"]').first().waitFor();const a=await p.locator('[data-result]').evaluateAll(es=>es.map(e=>e.dataset.result));assert.equal(a.length,new Set(a).size)}
 console.log('PASS global search offline');
 }await p.close();
 }
assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());