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
 const ctx=await browser.newContext({serviceWorkers:'block'}),p=await ctx.newPage();
 const sample=Buffer.alloc(44+320000);
 sample.write('RIFF');sample.writeUInt32LE(sample.length-8,4);sample.write('WAVEfmt ',8);
 sample.writeUInt32LE(16,16);sample.writeUInt16LE(1,20);sample.writeUInt16LE(1,22);
 sample.writeUInt32LE(8000,24);sample.writeUInt32LE(16000,28);sample.writeUInt16LE(2,32);
 sample.writeUInt16LE(16,34);sample.write('data',36);sample.writeUInt32LE(320000,40);
 let requests=0;
 await ctx.route('**/*',r=>{
  if(r.request().url().startsWith(base))return r.continue();
  if(r.request().resourceType()==='media'){requests++;return r.fulfill({status:200,contentType:'audio/wav',body:sample});}
  return r.abort();
 });
 await app(p,'quran/1:5','ru',false);assert.equal(requests,0);
 await p.click('[data-q-audio-play]');
 await p.waitForFunction(()=>fatihaAudio?.currentTime>0);
 const start=await p.evaluate(()=>{window.originalPlayer=fatihaAudio;return fatihaAudio.currentTime});
 for(const n of [115,130,150,175,100]){
   await p.selectOption('#reading-size',String(n));await tick(p);
   assert(await p.evaluate(()=>fatihaAudio===window.originalPlayer&&!fatihaAudio.paused));
 }
 await p.click('[data-language=tg]');await tick(p);
 assert(await p.evaluate(t=>fatihaAudio===window.originalPlayer&&!fatihaAudio.paused&&fatihaAudio.currentTime>t,start));
 assert.equal(requests,1);
 console.log('PASS native playback through all sizes + language change, silent local WAV');
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});