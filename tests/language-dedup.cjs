const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(process.env.RA_ROOT||'build/website');
const server=require('node:http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port+'/';
 const channel=process.env.CHROME_CHANNEL;
 let browser;
 try{
 const files=fs.readdirSync(root).filter(n=>n.endsWith('.html')).sort();
 const changed='child-rights child-safety children custody difficult-passages filial-duties mahr nikah parent-duties prophetic-example rights teen-dialogue'.split(' ').flatMap(k=>['family-'+k+'.html','family-'+k+'-tg.html']);
 assert.equal(files.length,49);
 assert(process.env.BASE_ROOT,'Exact #208 baseline required');
 const original=f=>fs.readFileSync(path.join(process.env.BASE_ROOT,f),'utf8');
 for(const f of [...files,'i18n.js']){
   let text=fs.readFileSync(path.join(root,f),'utf8');
   if(f==='index.html'){
     const marker=/<button id="drawerToggle"[^>]*>[^]*?<\/button>\n<nav id="sectionDrawer"[^>]*>[^]*?<\/nav>/;
     assert.equal((text.match(new RegExp(marker.source,'g'))||[]).length,1);
     text=text.replace(marker,'');
   }
   if(changed.includes(f))text=text.replace(/<noscript>(<a [^>]+hreflang="(?:tg|ru)"[^>]*>[^<]+<\/a>)<\/noscript>/,'$1');
   assert(text===original(f),'unexpected diff '+f);
 }
 console.log('PASS 49 files including 24 reversible wrappers, separate index drawer, i18n.js unchanged');
 browser=await chromium.launch(channel?{channel}:{});
 const ctx=await browser.newContext({viewport:{width:390,height:844}});
 const p=await ctx.newPage();p.setDefaultTimeout(7500);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const group=p.getByRole('group',{name:'Язык сайта / Забони сомона',exact:true});
 async function check(f){
   await group.first().waitFor();
   assert.equal(await group.count(),1,f);assert.equal(await group.getByRole('button').count(),2,f);
   assert.equal(await p.locator('header a[lang="ru"]:visible,header a[lang="tg"]:visible').count(),0,f);
   const lang=f.endsWith('-tg.html')?'tg':'ru';
   assert.equal(await group.locator('[aria-pressed=true]').count(),1,f);
   assert.equal(await group.locator('[data-language='+lang+']').getAttribute('aria-pressed'),'true',f);
 }
 await p.goto(base);
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:100000});
 for(const f of files){await p.goto(base+f);await check(f);}
 console.log('PASS 49 pages single group and two buttons, no duplicate language link');
 const fallback=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block',viewport:{width:390,height:844}});
 const q=await fallback.newPage();
 for(const f of [...changed,'five-pillars.html','five-pillars-tg.html']){
   await q.goto(base+f);
   const l=q.locator('header a[lang]:visible');
   assert.equal(await l.count(),1,f);
   assert.equal(await l.getAttribute('href'),f.endsWith('-tg.html')?f.replace('-tg.html','.html'):f.replace('.html','-tg.html'));
 }
 await q.goto(base+'family-children.html');await q.click('header a[lang=tg]');assert(q.url().endsWith('family-children-tg.html'));
 console.log('PASS 24 + 2 no JS fallback links, navigation');
 for(const off of [false,true]){
   await ctx.setOffline(off);
   for(const width of [390,1280])for(const theme of ['dark','light']){
     await p.setViewportSize({width,height:844});
     await p.evaluate(t=>localStorage.setItem('nfs_theme',JSON.stringify(t)),theme);
     const url=l=>base+'family-children'+(l==='tg'?'-tg':'')+'.html?test=1#section-6';
     await p.goto(url('ru'));await check('family-children.html');
     for(const lang of ['tg','ru']){
       await Promise.all([p.waitForURL(url(lang)),group.locator('[data-language='+lang+']').click()]);
       await check(lang==='tg'?'family-children-tg.html':'family-children.html');
       assert.equal(await p.evaluate(()=>JSON.parse(localStorage.nfs_lang)),lang);
       assert.equal(await p.locator('html').getAttribute('data-talab-theme'),theme);
       assert(await p.locator('#section-6').count());assert.equal(p.url(),url(lang));
       assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     }
     console.log('PASS RU-TG-RU ?test=1#section-6',off?'offline':'online',width,theme);
   }
   await p.goto(base+'five-pillars.html');await group.locator('[data-language=tg]').click();await p.waitForURL('**/five-pillars-tg.html');await check('five-pillars-tg.html');
   await group.locator('[data-language=ru]').click();await p.waitForURL('**/five-pillars.html');
 }
 assert.deepEqual(errs,[]);console.log('PASS control and page errors');
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});