'use strict';
// node tool/prepare_website.mjs --build build/website, then node tests/quran-audio.cjs [--pilot]
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve('build/website');
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.setHeader('content-type',({'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
  const base='http://127.0.0.1:'+server.address().port+'/';
  try{
    if(process.argv.includes('--pilot')){
      for(const offline of ['0','1'])await new Promise((resolve,reject)=>{
        require('node:child_process').execFile(process.execPath,['tests/quran-fatiha-pilot.cjs'],
          {env:{...process.env,PILOT_URL:base,PILOT_CHROME:'1',PILOT_OFFLINE:offline}},(err,out)=>{console.log(out);err?reject(err):resolve()});
      });
    }else await verify(base);
  }catch(e){console.error(e);process.exitCode=1}
  finally{server.close()}
});

// Controlled media double for reproducible long durations, failures and late promises.
// The unchanged pilot separately plays a local silent WAV through native Audio.
async function verify(base){
 const browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
 try{
  for(const width of [320,390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
   const errors=[],external=[];
   await ctx.route('**/*',r=>{
     if(r.request().url().startsWith(base))return r.continue();
     external.push(r.request().url());return r.abort();
   });
   await ctx.addInitScript(()=>{
     window.players=[];
     window.Audio=class extends EventTarget{
       constructor(){super();this.paused=true;this.currentTime=0;this.duration=NaN;players.push(this)}
       play(){
         if(players.some(p=>p!==this&&!p.paused))throw Error('overlap');
         this.paused=false;
         if(window.slow)return new Promise((resolve,reject)=>window.late=reject);
         this.duration=this.src.endsWith('/002.mp3')?7554.907567:50;
         this.dispatchEvent(new Event('loadedmetadata'));
         this.dispatchEvent(new Event('playing'));
         return Promise.resolve();
       }
       pause(){this.paused=true;this.dispatchEvent(new Event('pause'))}
       removeAttribute(k){delete this[k]}
       load(){this.released=!this.src}
     };
   });
   const p=await ctx.newPage();
   p.setDefaultTimeout(6000);
   p.on('pageerror',e=>errors.push(e.message));
   const click=()=>p.click('[data-q-audio-play]');
   const state=()=>p.evaluate(()=>players.map(a=>[a.paused,a.released||false,a.src||'']));
   const jump=async n=>{
     await p.evaluate(n=>{
       const sel=document.querySelector('#q-jump-surah');
       sel.value=String(n);sel.dispatchEvent(new Event('change',{bubbles:true}));
       document.querySelector('#q-jump-form').requestSubmit();
     },n);
     await p.waitForSelector('[data-q-surah-audio="'+n+'"]');
   };
   await p.goto(base);
   await p.click('#qSearchBtn');await p.fill('#search','2:1');await p.press('#search','Enter');
   await p.waitForSelector('[data-reading-ayah="2:1"]');
   assert.equal(await p.textContent('[data-q-audio-time]'),'00:00:00 / 02:05:55');
   for(const lang of ['ru','tg']){
     await p.click('[data-language='+lang+']');
     for(let i=0;i<2;i++){
       await p.click('#themeBtn');
       assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
         [...document.querySelectorAll('.q-audio-panel,.q-audio-controls,output')].every(e=>e.scrollWidth<=e.clientWidth+1)));
     }
   }
   assert.deepEqual(await state(),[]);
   await click();
   assert((await state())[0][2].endsWith('/002.mp3'));
   await p.evaluate(()=>{
     const s=document.querySelector('[data-q-audio-seek]');
     s.value='3723';s.dispatchEvent(new Event('input',{bubbles:true}));
   });
   assert.equal(await p.textContent('[data-q-audio-time]'),'01:02:03 / 02:05:55');
   await p.click('.q-topics [data-ayah="2:2"]');await p.click('[data-language=ru]');
   await p.waitForSelector('[data-reading-ayah="2:2"]');
   assert(await p.evaluate(()=>players.length===1&&!players[0].paused&&players[0].currentTime===3723&&quranResume().verse===2));
   await click();assert((await state())[0][0]);
   await click();assert(!(await state())[0][0]);
   await jump(9);
   assert.deepEqual(await state(),[[true,true,'']]);
   assert.equal(await p.textContent('[data-q-audio-time]'),'00:00:00 / 01:00:25');
   await p.evaluate(()=>window.slow=true);await click();
   assert((await state())[1][2].endsWith('/009.mp3'));
   await jump(114);
   assert.deepEqual((await state())[1],[true,true,'']);
   assert.equal(await p.textContent('[data-q-audio-time]'),'00:00 / 00:50');
   await p.evaluate(()=>window.slow=false);
   await click();
   await p.evaluate(()=>window.late(new Error('aborted')));
   assert(await p.isHidden('[data-q-audio-status]'));
   assert((await state())[2][2].endsWith('/114.mp3'));
   await p.evaluate(()=>{const a=players[2];a.error={code:2};a.dispatchEvent(new Event('error'))});
   assert.match(await p.textContent('[data-q-audio-status]'),/Не удалось/);
   await click();
   assert.deepEqual((await state())[2],[true,true,'']);
   assert(!(await state())[3][0]);
   await p.click('[data-q-list]');
   assert((await state()).every(([paused,released])=>paused&&released));
   if(width===390){
     const result=await p.evaluate(async()=>{
       const rows=quranIndex();
       const seen=[];
       for(const row of rows){
         const panel=document.createElement('template');
         panel.innerHTML=surahAudioPanel(row.number);
         const el=panel.content.querySelector('[data-q-surah-audio]');
         seen.push([Number(el.dataset.qSurahAudio),el.querySelector('output').textContent]);
       }
       return seen;
     });
     const tracks=await p.evaluate(()=>surahAudioCatalog);
     assert.equal(result.length,114);
     for(const [n,text] of result){
       const track=tracks[n-1];
       assert.equal(n,track.surah);
       const total=text.split(' / ')[1].split(':').reduce((s,v)=>s*60+Number(v),0);
       assert.equal(total,track.duration);
     }
     await p.fill('#search','1:1');await p.press('#search','Enter');
     for(const t of tracks){
       await jump(t.surah);
       const before=await state();
       assert(before.every(([paused,released])=>paused&&released));
       await click();
       const after=await state();
       assert.equal(after.length,before.length+1);
       assert.equal(after.at(-1)[2],t.url);
       assert.equal(after.filter(([paused])=>!paused).length,1);
     }
     await p.click('[data-q-list]');
     assert((await state()).every(([paused,released])=>paused&&released));
     console.log('PASS 114 reader panels, durations, source selection and release (test double)');
   }
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('PASS',width,'RU/TG light/dark, time, seek, resume, release, late rejection, error/retry');
   await ctx.close();
  }
 }finally{await browser.close()}
}
