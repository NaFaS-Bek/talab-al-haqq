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
 const ctx=await browser.newContext(),p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(base+'#quran/1:5');
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&performance.getEntriesByType('navigation')[0]?.type==='reload',null,{timeout:90000});
 const state={nfs_favs:'["lib:basics_faith"]',nfs_quran_bookmarks_v1:'["2:255"]',nfs_beginner_read_v1:'["five-pillars"]'};
 await p.evaluate(s=>Object.assign(localStorage,s),state);
 const fonts=()=>p.evaluate(()=>{
  const a=document.querySelector('[data-current-ayah]');
  const size=x=>parseFloat(getComputedStyle(x).fontSize);
  return [size(a.querySelector('.verse-arabic')),size(a.querySelector('.verse-translation')),size(a.querySelector('p.q-fatiha-hint')),size(a.querySelector('.q-cyrillic-sign')),size(document.querySelector('#nav button')),size(document.querySelector('.brand b')),a.querySelector('.verse-card').textContent];
 });
 const change=async n=>{await p.selectOption('#reading-size',String(n));await tick(p)};
 for(const width of [320,390,1280,1920]){
  await p.setViewportSize({width,height:860});
  for(const lang of ['ru','tg'])for(const light of [false,true]){
   const label=[width,lang,light].join(' ');
   await app(p,'quran/1:5',lang,light);
   await change(100);
   const initial=await fonts();
   assert.equal(await p.textContent('.reading-tools label'),lang==='tg'?'Андозаи матн':'Размер текста');
   assert(initial[6].includes('‘')&&initial[6].includes('ʼ'));
   for(const n of [100,115,130,150,175]){
    await change(n);const f=await fonts();
    for(let i=0;i<3;i++)assert(Math.abs(f[i]-initial[i]*n/100)<.06,label+' '+n+' '+f);
    assert(Math.abs(f[3]/f[2]-1.55)<.01);assert.deepEqual(f.slice(4),initial.slice(4));await fits(p,label);
    if(width===320&&lang==='ru'&&!light)console.log(n,f.slice(0,6));
   }
   await guide(p);await fits(p,'guide '+label);
   assert.equal(await p.locator('.reading-pair').count(),2);
   await p.keyboard.press('Escape');
   await app(p,'hadith/wisdom_h_bukhari_6014',lang,light);
   await fits(p,'hadith '+label);
   for(const k of ['dua:h_muslim_2202','history:event_first_revelation','lib:basics_faith']){
    await p.evaluate(k=>show(k),k);await p.waitForSelector('#detail .bodycopy');await tick(p);await fits(p,k+' '+label);
    assert(await p.locator('#detail .bodycopy[style*="--reading-px"]').count());
    if(k.startsWith('dua'))assert(await p.locator('#detail .q-cyrillic-sign').count());
    await p.keyboard.press('Escape');await p.waitForSelector('.sheet',{state:'hidden'});
   }
   await app(p,'beginner',lang,light);await fits(p,'beginner '+label);
   console.log('PASS',label);
  }
 }
 await p.focus('#reading-size');await p.keyboard.press('Home');await p.keyboard.press('ArrowDown');await p.keyboard.press('Tab');
 assert.equal(await p.inputValue('#reading-size'),'115');
 assert(await p.locator('.reading-tools button').evaluate(el=>el===document.activeElement&&getComputedStyle(el).outlineStyle!=='none'));
 await p.keyboard.press('Enter');assert.equal(await p.inputValue('#reading-size'),'100');
 await change(175);await ctx.setOffline(true);
 for(const lang of ['ru','tg']){
   await p.goto(base+'stories'+(lang==='tg'?'-tg':'')+'.html');await p.waitForSelector('.lesson-content');await tick(p);
   assert.equal(await p.inputValue('#reading-size'),'175');
   await app(p,'quran/1:5',lang,false);await p.reload();await p.waitForSelector('[data-current-ayah] .bodycopy');await tick(p);
   assert.equal(await p.inputValue('#reading-size'),'175');await guide(p);await p.keyboard.press('Escape');
   await app(p,'hadith/wisdom_h_bukhari_6014',lang,true);await fits(p,'offline');
 }
 for(const [k,v] of Object.entries(state))assert.equal(await p.evaluate(k=>localStorage.getItem(k),k),v);
 assert.deepEqual(errors,[]);console.log('PASS keyboard, reset, offline RU/TG, stored state');
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});