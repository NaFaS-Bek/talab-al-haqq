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
 const channel=process.env.CHROME_CHANNEL||'chrome';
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

 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'talab-reading-'));
 const launch=()=>chromium.launchPersistentContext(dir,{channel,viewport:null,serviceWorkers:'block',args:['--window-size=1280,920']});
 browser=await launch();
 let p=browser.pages()[0];
 await app(p,'quran/1:5','ru',true);
 await p.selectOption('#reading-size','175');
 const initial=await p.evaluate(()=>[innerWidth,devicePixelRatio]);
 await browser.close();browser=await launch();
 p=browser.pages()[0];
 await app(p,'quran/1:5','ru',true);
 assert.equal(await p.inputValue('#reading-size'),'175');
 console.log('PASS browser restart');
 const cfg=await browser.newPage();await cfg.goto('chrome://settings/appearance');
 await cfg.selectOption('#zoomLevel',{label:'200%'});
 await p.bringToFront();await p.waitForTimeout(600);
 await p.reload();await p.waitForTimeout(600);
 const zoom=await p.evaluate(()=>[innerWidth,devicePixelRatio]);
 console.log('browser viewport and DPR',initial,zoom);
 assert.equal(zoom[1],initial[1]*2);
 for(const lang of ['ru','tg'])for(const light of [false,true]){
   await app(p,'quran/1:5',lang,light);await fits(p,'zoom Quran');
   await guide(p);await fits(p,'zoom guide');await p.keyboard.press('Escape');
   await app(p,'hadith/wisdom_h_bukhari_6014',lang,light);await fits(p,'zoom hadith');
   await p.goto(base+'stories'+(lang==='tg'?'-tg':'')+'.html');await tick(p);await fits(p,'zoom stories');
 }
 console.log('PASS 200% Chrome + 175% text');
 await browser.close();browser=null;fs.rmSync(dir,{recursive:true,force:true});
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});