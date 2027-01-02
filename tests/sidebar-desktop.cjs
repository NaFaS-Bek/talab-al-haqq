const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
let root=path.resolve(process.env.RA_ROOT||'.');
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
browser=await chromium.launch(channel?{channel}:{});
const modified=root;assert(process.env.BASE_ROOT);
for(const width of [320,390,999]){
 const results=[];
 for(const dir of [path.resolve(process.env.BASE_ROOT),modified]){
  root=dir;
  const p=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
  p.setDefaultTimeout(4500);await p.goto(base);await p.waitForFunction(()=>db.catalog);await p.evaluate(()=>document.fonts.ready);
  if(dir===modified){
   assert(!await p.isVisible('#drawerToggle'));assert(!await p.isVisible('#sectionDrawer'));
   await p.evaluate(()=>document.querySelector('#drawerToggle').click());
   assert(await p.locator('#sectionDrawer').evaluate(x=>x.inert));
  }
  const snapshots=[];
  for(const lang of ['ru','tg']){
   await p.click('[data-language='+lang+']');
   for(let i=0;i<2;i++){
    await p.click('#themeBtn');await p.click('#navMore');
    await p.waitForSelector('#nav.more-open .nav-secondary');
    await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));
    snapshots.push(await p.evaluate(()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('.brand,.top,.header-actions,#screen,#nav,#nav button')].map(e=>{
      const r=e.getBoundingClientRect();return [e.dataset.tab,e.innerText.slice(0,40),r.x,r.y,r.width,r.height];
    })]));
    await p.click('#navMore');
   }
  }
  await p.click('#navMore');await p.click('#nav [data-tab=progress]');await p.waitForSelector('.personal-progress');
  results.push(snapshots);await p.close();
 }
 assert.deepEqual(results[1],results[0]);console.log('PASS mobile matches base, More and Progress RU/TG both themes',width);
}
for(const width of [1000,1280,1920]){
 const p=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});p.setDefaultTimeout(4000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.goto(base);await p.waitForFunction(()=>db.catalog);
 const button=p.locator('#drawerToggle'),panel=p.locator('#sectionDrawer');
 const opened=()=>panel.evaluate(x=>!x.inert);
 const dims=()=>p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,...['#screen','.top','#drawerToggle','#sectionDrawer','#nav'].map(x=>{let b=document.querySelector(x).getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)})]);
 console.log('closed',JSON.stringify(await dims()));
 assert.equal(await opened(),false);
 assert.equal(await p.locator('#nav').isVisible(),false);
 await button.focus();await p.keyboard.press('Enter');await p.waitForTimeout(300);
 console.log('open',JSON.stringify(await dims()));
 assert(await opened());assert(await button.evaluate(x=>x===document.activeElement));assert.equal(await p.locator('#drawerClose').count(),0);
 await p.keyboard.press('Tab');assert(await p.locator('.drawer-link').first().evaluate(x=>x===document.activeElement));
 for(const lang of ['tg','ru']){
   await p.click('[data-language='+lang+']');for(let i=0;i<2;i++){await p.click('#themeBtn');
   assert(await opened());
   assert.deepEqual(await p.locator('.drawer-link span').allTextContents(),await p.locator('#nav [data-tab] span').allTextContents());
   assert.equal(await p.locator('.drawer-link').count(),10);
   assert((await dims())[1]<=width);}
 }
 await p.locator('.drawer-link').nth(1).click();await p.waitForSelector('.q-catalog');
 await p.waitForTimeout(2100);assert(await opened());
 await p.keyboard.press('Escape');assert(!await opened());assert(await button.evaluate(x=>x===document.activeElement));await p.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));
 await button.click();await button.click();assert(!await opened());await p.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));
 await p.evaluate(()=>window.scrollTo(0,320));
 const snapshot=()=>p.evaluate(()=>[location.href,scrollY,tab,document.querySelector('#screen').innerText]);
 const old=await snapshot();
 await p.keyboard.press('Enter');assert(await opened());
 await p.mouse.click(width-10,440);assert(await opened());
 await p.keyboard.press('Escape');await p.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));assert.deepEqual(await snapshot(),old);
 await p.evaluate(()=>window.scrollTo(0,0));
 await p.emulateMedia({reducedMotion:'reduce'});await button.click();
 assert.equal(await panel.evaluate(x=>getComputedStyle(x).transitionDuration),'0s');
 await button.click();assert(!await opened());assert(await p.locator('.q-catalog').isVisible());
 await button.click();await p.setViewportSize({width:999,height:844});
 await p.waitForFunction(()=>document.querySelector('#sectionDrawer').inert);
 assert(!await button.isVisible());assert(await p.locator('#navMore').isVisible());
 assert(!await button.evaluate(x=>x===document.activeElement));
 await p.setViewportSize({width,height:844});assert(!await opened());
 assert.deepEqual(errors,[]);console.log('PASS',width);await p.close();
}
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
});