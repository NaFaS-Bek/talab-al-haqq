'use strict';
const {clickNav}=require('./navigation-action.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve('build/website');
// The only source of preview data is a separate, explicit local test fixture.
// Neither the app nor either packager sees a path to this file.
const preview=process.argv.includes('--preview');
const fixture=process.env.QN_DRAFTS?JSON.parse(fs.readFileSync(process.env.QN_DRAFTS,'utf8')):null;
const overrides=new Map();
const bank='data/complexQuestions.json';
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
assert(!fs.existsSync(path.join(root,bank)));
assert(!read('sw.js').includes(bank));
assert(read('complexQuestions.js').includes('const release = {"preview":false,"ids":[]}'));
if(fixture){
 assert.equal(fixture.items.length,20);
 for(const x of fixture.items){
   assert(x.reviewStatus==='pending'&&!x.hidden&&x.published!==true);
 }
}
if(preview){
 assert(fixture,'Set QN_DRAFTS to the isolated drafts.json');
 const release={preview:true,ids:fixture.items.map(x=>x.id)};
 overrides.set('complexQuestions.js',read('complexQuestions.js').replace(/const release = .*?;/,'const release = '+JSON.stringify(release)+';'));
 overrides.set(bank,JSON.stringify(fixture));
 const digest=v=>require('node:crypto').createHash('sha256').update(v).digest('hex');
 const worker=read('sw.js').replace(/^const RELEASE = (.+);$/m,(_,raw)=>{
   const {resources}=JSON.parse(raw);
   for(const [name,value] of overrides)resources[name]=digest(value);
   const sorted=Object.fromEntries(Object.keys(resources).sort().map(k=>[k,resources[k]]));
   return 'const RELEASE = '+JSON.stringify({resources:sorted,version:digest(JSON.stringify(sorted))})+';';
 });
 overrides.set('sw.js',worker);
}

const server=require('node:http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 const name=path.relative(root,f).split(path.sep).join('/');
 if(overrides.has(name)){
   res.setHeader('content-type',name.endsWith('.json')?'application/json':'application/javascript');
   return res.end(overrides.get(name));
 }
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
 browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
 const base='http://127.0.0.1:'+server.address().port+'/';
const {items,sources,topics}=preview?fixture:{items:[]};
const errors=[],watch=p=>{p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message))};
const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage();watch(p);
const state={nfs_favs:'["lib:prophet_muhammad"]',nfs_quran_bookmarks_v1:'["2:255"]',nfs_beginner_read_v1:'["five-pillars"]'};
await p.goto(base,{waitUntil:'networkidle'});
await p.evaluate(s=>Object.assign(localStorage,s),state);
await p.reload({waitUntil:'networkidle'});
await clickNav(p,'library');
if(!items.length){
 assert.equal(await p.locator('.cq-entry').count(),0);
 await p.goto(base+'#questions/ask');await p.reload({waitUntil:'networkidle'});
 assert.equal(await p.locator('.cq-course').count(),0);
 const hashes=['#questions',...(fixture?.items||[{id:'ask'}]).map(x=>'#questions/'+x.id)];
 const offline=await browser.newContext(),o=await offline.newPage();watch(o);
 let reads=0;
 o.on('request',req=>{if(req.url().endsWith('/'+bank))reads++});
 await o.goto(base);
 await o.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
 for(const off of [false,true]){
   await offline.setOffline(off);
   await o.setViewportSize({width:off?320:1280,height:840});
   await o.click('[data-language='+(off?'tg':'ru')+']');await o.click('#themeBtn');
   for(const h of hashes){
     await o.goto(base+h);await o.waitForURL('**/#library');
     await o.reload();await o.waitForSelector('.beginner-card');
     assert.equal(await o.locator('.cq-entry,.cq-course,[href^="#questions"]').count(),0);
   }
   await o.click('#qSearchBtn');await o.waitForSelector('#site-filter');
   assert.equal(await o.locator('#site-filter option[value=questions]').count(),0);
   assert.equal(await o.evaluate(()=>Object.hasOwn(siteSearch.stats(true).categories,'questions')),false);
   console.log('PASS private URLs blocked',hashes.length,off?'offline':'online');
 }
 assert.equal(reads,0);
 assert(!(await o.evaluate(async()=>{for(const k of await caches.keys())for(const r of await (await caches.open(k)).keys())if(r.url.includes('complexQuestions.json'))return true;return false})));
 assert.deepEqual(errors,[]);
 console.log('PASS public cache, no bank requests');
 return;
}
assert.equal(items.length,20);
assert.equal(new Set(items.map(x=>x.id)).size,20);
const go=async(p,id)=>{
 await p.evaluate(id=>location.hash='questions/'+id,id);
 await p.waitForSelector('details[data-id="'+id+'"]');
};
await p.click('.cq-entry');await p.waitForSelector('.cq-grid');
assert.equal(await p.locator('.cq-grid a').count(),20);
await p.fill('#cq-term','махр');assert.equal(await p.locator('.cq-grid a').count(),1);
await p.selectOption('#cq-topic','force');assert.equal(await p.locator('.cq-grid a').count(),0);
await p.fill('#cq-term','');assert.equal(await p.locator('.cq-grid a').count(),3);
await p.selectOption('#cq-topic','');await p.fill('#cq-term','ҳилол');
await p.click('.cq-grid a[href="#questions/eid"]');await p.goBack();await p.waitForSelector('#cq-term');
assert.equal(await p.inputValue('#cq-term'),'ҳилол');
await p.goForward();await p.waitForSelector('details[data-id="eid"]');
await p.reload();await p.waitForSelector('details[data-id="eid"]');
await p.goto(base+'#questions');await p.waitForSelector('.cq-grid');
for(const width of [320,390,1280,1920]){
 await p.setViewportSize({width,height:820});
 for(const lang of ['tg','ru']){
 await p.click('[data-language='+lang+']');
 for(let mode=0;mode<2;mode++){
 await p.click('#themeBtn');await p.evaluate(()=>location.hash='questions');await p.waitForSelector('.cq-grid');
 await p.fill('#cq-term','');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'grid '+width);
 for(const l of items){
 await go(p,l.id);
 await p.locator('.cq-course summary').focus();await p.keyboard.press('Enter');
 const r=await p.evaluate(()=>({w:document.documentElement.scrollWidth,body:document.querySelector('.cq-course').innerText,hrefs:[...document.querySelectorAll('.cq-course a')].map(a=>a.getAttribute('href'))}));
 assert(r.w<=width,l.id+': '+r.w);
 for(const s of [l.title,l.answer,l.evidence,l.discussion,l.limit,...l.refs.filter(k=>sources[k]).map(k=>sources[k].title)]){
 assert(s.ru.trim()&&s.tg.trim());assert(r.body.includes(s[lang]),lang+' '+l.id+' '+s[lang].slice(0,40)+' '+r.body.slice(0,130));}
 for(const k of l.refs)assert(r.hrefs.includes(sources[k]?.url||'#quran/'+k));
 }
 console.log('PASS',width,lang,await p.evaluate(()=>document.body.classList.contains('light')?'light':'dark'));
 }
 }
}
const offline=await browser.newContext(),o=await offline.newPage();watch(o);
await o.goto(base);
await o.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
await offline.setOffline(true);
await o.goto(base+'#questions/ask');await o.reload();
await o.click('.cq-course summary');await o.click('[data-language=tg]');
assert(await o.locator('.cq-course details').evaluate(d=>d.open));
await o.click('#qSearchBtn');await o.waitForSelector('#site-filter');
assert.equal(await o.locator('#site-filter option[value=questions]').count(),0);
for(const lang of ['tg','ru']){
 await o.click('[data-language='+lang+']');
 const seen=new Set();
 for(const x of items){
 await go(o,x.id);
 if(!seen.has(x.lesson)){
 await o.click('.cq-course [data-open]');await o.waitForSelector('.sheet');
 assert(await o.evaluate(k=>active?.key==='lib:basics_'+k,x.lesson),x.lesson);
 await o.keyboard.press('Escape');await o.waitForSelector('.sheet',{state:'hidden'});seen.add(x.lesson);
 }
 for(const k of x.refs.filter(k=>k.includes(':'))){
 await go(o,x.id);
 if(!await o.locator('.cq-course details').evaluate(d=>d.open))await o.click('.cq-course summary');
 await o.click('.cq-course a[href="#quran/'+k+'"]');await o.waitForSelector('[data-reading-ayah="'+k+'"]');
 await o.goBack();await o.waitForSelector('.cq-course details[data-id="'+x.id+'"]');
 }
 }
 console.log('PASS offline',lang);
}
for(const [k,v] of Object.entries(state))assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
assert.deepEqual(errors,[]);console.log('PASS stored state');
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});
