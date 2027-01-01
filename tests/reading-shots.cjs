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

 const dest=process.env.RA_SHOTS;
 assert(dest);
 browser=await chromium.launch({channel});
 for(const [id,w,lang,light,size,route,focus] of [
 ['01-settings',390,'ru',false,115,'quran/1:5',''],
 ['02-signs',390,'tg',true,100,'quran/1:5','[data-current-ayah] .bodycopy'],
 ['03-verse',320,'ru',false,175,'quran/1:5','[data-current-ayah] .bodycopy'],
 ['04-guide',390,'ru',true,100,'guide','.q-guide-signs dt'],
 ['05-hadith',1280,'tg',false,130,'hadith/wisdom_h_bukhari_6014','.hl-full .arabic'],
 ['06-lesson',390,'tg',true,150,'family-mahr-tg.html','.lesson-content h1'],
 ['07-story',1920,'ru',false,175,'stories.html','.lesson-content h1'],
 ['08-dua',390,'ru',true,130,'dua:h_muslim_2202','#detail .source-inline .bodycopy'],
 ['09-history',1280,'tg',false,150,'history:event_first_revelation','#detail .bodycopy'],
 ['10-beginner',320,'tg',true,115,'beginner','.beginner-overview p']
 ]){
   if(process.env.RA_IDS&&!process.env.RA_IDS.split(',').includes(id.split('-')[0]))continue;
   const ctx=await browser.newContext({viewport:{width:w,height:w>1000?960:860}});
   const p=await ctx.newPage();p.setDefaultTimeout(7500);
   const before=process.env.RA_BEFORE==='1';
   await ctx.addInitScript(({light,lang,size,before})=>{
     localStorage.setItem('nfs_theme',JSON.stringify(light?'light':'dark'));
     localStorage.setItem('nfs_lang',JSON.stringify(lang));
     if(!before)localStorage.setItem('nfs_reading_percent_v1',String(size));
   },{light,lang,size,before});
   await p.goto(base);
   await p.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
   if(route==='beginner')await p.goto('about:blank');
   if(route.endsWith('.html'))await p.goto(base+route);
   else{
     const modal=/^(dua|history):/.test(route);
     await app(p,modal||route==='guide'?'quran/1:5':route,lang,light);
     if(modal)await p.evaluate(k=>show(k),route);
     if(route==='guide')await guide(p);
   }
   if(focus){
     const x=route==='guide'?p.locator(focus).filter({hasText:'ء'}).first():p.locator(focus).first();
     await x.waitFor();await tick(p);
     await x.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   }
   if(id==='08-dua')await p.evaluate(()=>{const a=document.querySelector('#detail .arabic');document.querySelector('.sheet').scrollBy({top:a.getBoundingClientRect().top-135,behavior:'instant'})});
   await p.waitForTimeout(300);
   console.log(id,await p.evaluate(()=>[document.documentElement.lang,document.body.className,document.documentElement.scrollWidth]));
   await p.screenshot({path:path.join(dest,id+(before?'-before':'-after')+'.png'),animations:'disabled'});
   await ctx.close();
 }
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});