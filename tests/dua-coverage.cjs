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
 const p=await page({viewport:{width:390,height:844}});await go(p);await p.click(more);
 const groups=await p.locator('[data-dua-group]').evaluateAll(es=>es.map(e=>e.dataset.duaGroup));
 const seen=new Set();
 for(const k of groups){
 await p.click(group(k));const a=await ids(p);assert(a.length>0&&a.length===new Set(a).size,k);
 for(const id of a){assert.equal(entries.find(x=>x.id===id).contentKind,'dua');seen.add(id)}
 await p.click('[data-back=dua]')}
 const extra=entries.filter(x=>x.contentKind==='dua'&&!seen.has(x.id)).map(x=>x.id);
 assert.deepEqual(extra.sort(),['h_tirmidhi_3391_evening','h_tirmidhi_3391_morning']);
 console.log('PASS',groups.length,'topics, 30 unique duas + separate timed pair');await p.fill('#search','Когда наступило утро');assert((await ids(p)).includes('h_tirmidhi_3391_morning'));
 for(const k of ['morning','evening','study','surahs','adhkar']){await go(p);await p.click(link(k));(await ids(p)).forEach(x=>seen.add(x))}
 assert.equal(seen.size,43);console.log('PASS all 43 IDs reachable');
 for(const [w,lang] of [[390,'ru'],[1280,'tg']]){
 await p.setViewportSize({width:w,height:910});await go(p);await p.click('[data-language='+lang+']');
 if(lang==='ru')await p.click('#themeBtn');
 await p.click(more);await p.screenshot({path:path.join(out,'catalog-'+lang+'.png')});
 await p.click(group('hardship'));await p.screenshot({path:path.join(out,'hardship-'+lang+'.png')});
 }
assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());