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
 const tick=p=>p.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))));
 const app=async(p,url,lang,light)=>{
   await p.goto(base+'#'+url,{waitUntil:'domcontentloaded'});
   await p.waitForSelector(url==='beginner'?'.beginner-overview':url.startsWith('hadith')?'.hl-full':'[data-current-ayah] .verse-translation');
   if(await p.evaluate(()=>document.documentElement.lang)!==lang)await p.click('[data-language='+lang+']');
   if(await p.evaluate(()=>document.body.classList.contains('light'))!==light)await p.click('#themeBtn');
   await tick(p);
 };
 const guide=async p=>{
   await p.click('.q-guide-open:visible');await p.waitForSelector('.q-guide-details summary');
   if(!await p.locator('.q-guide-details').first().evaluate(x=>x.open))await p.locator('.q-guide-details summary').first().click();
   await tick(p);
 };
 const fits=async(p,label)=>{
   const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.verse-card,.verse-translation,.q-fatiha-hint,.q-guide-dialog,.hl-full,.lesson-content,#detail,.reading-tools,.sheet,.arabic')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2).map(x=>[x.tagName,x.className,x.scrollWidth,x.clientWidth]));
   assert(!bad.length,label+JSON.stringify(bad));
 };

 browser=await chromium.launch(channel?{channel}:{});
 const names=fs.readdirSync(root).filter(n=>n.endsWith('.html')&&n!=='index.html');
 const errors=[],bad=[];
 for(const light of [true,false]){
 const ctx=await browser.newContext({serviceWorkers:'block'});
 await ctx.addInitScript(light=>{
   localStorage.setItem('nfs_theme',JSON.stringify(light?'light':'dark'));
   localStorage.setItem('nfs_reading_percent_v1','175');
 },light);
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
 for(const file of names){
   await p.goto(base+file);await tick(p);
   assert.equal(await p.inputValue('#reading-size'),'175',file);
   assert.equal(await p.evaluate(()=>document.body.classList.contains('light')),light,file);
   assert(await p.locator('.lesson-content [style*="--reading-px"]').count(),file);
   for(const width of [320,390,1280,1920]){
    await p.setViewportSize({width,height:860});await tick(p);
    try{await fits(p,file+' '+width)}catch(e){bad.push(e.message)}
   }
 }
 await ctx.close();console.log('checked',names.length,light?'light':'dark');
 }
 console.log('overflow',bad.length,[...new Set(bad)].slice(0,10));assert(!bad.length);assert.deepEqual(errors,[]);
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});