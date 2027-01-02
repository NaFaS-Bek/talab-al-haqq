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
    const snapshot=()=>p.evaluate(()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('.brand,.top,.header-actions,#screen,#nav,#nav button')].map(e=>{
      const r=e.getBoundingClientRect();return [e.dataset.tab,e.innerText.slice(0,40),r.x,r.y,r.width,r.height];
    })]);
    const home=await snapshot();
    const anchors=await p.evaluate(()=>{
      const bounds=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
      return { daily:bounds('#screen .daily-grid'), trust:bounds('#screen .trust-card'),
        screen:bounds('#screen'), links:[...document.querySelectorAll('#screen .quicklinks [data-tab="dua"][data-filter]')].map(e=>e.dataset.filter),
        featured:[...document.querySelectorAll('#screen [data-open^="dua:"]')].map(e=>e.dataset.open) };
    });
    assert(home[0]<=width,'home must not overflow');
    if(dir===modified){
      assert.deepEqual(anchors.links,['study','surahs','adhkar']);
      assert.deepEqual(anchors.featured,['dua:h_muslim_2202','dua:h_bukhari_6369','dua:q_27_19']);
    }
    await p.click('#navMore');
    // Retain exact full-height comparison on a page whose educational content is unchanged.
    await p.click('#nav [data-tab=quran]');await p.waitForSelector('.q-catalog');
    await p.click('#navMore');await p.waitForSelector('#nav.more-open .nav-secondary');
    await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));
    const quran=await snapshot();assert(quran[0]<=width,'Quran must not overflow');
    snapshots.push({home,anchors,quran});
    await p.click('#navMore');await p.click('#nav [data-tab=home]');
    await p.waitForSelector('#screen .daily-grid');
   }
  }
  await p.click('#navMore');await p.click('#nav [data-tab=progress]');await p.waitForSelector('.personal-progress');
  results.push(snapshots);await p.close();
 }
 assert.equal(results[1].length,results[0].length);
 for(let i=0;i<results[0].length;i++){
  const before=results[0][i],after=results[1][i];
  assert.deepEqual(after.quran,before.quran,'unchanged Quran: full geometry');
  const a=before.anchors,b=after.anchors;
  assert.deepEqual(b.daily,a.daily,'home daily-grid geometry');
  assert.deepEqual([b.trust[0],...b.trust.slice(2)],[a.trust[0],...a.trust.slice(2)],'home trust card x/width/height');
  assert.deepEqual(b.screen.slice(0,3),a.screen.slice(0,3),'home screen x/y/width');
  const delta=b.screen[3]-a.screen[3];
  assert(delta>0,'home is taller because new dua links/cards are included');
  assert(Math.abs(delta-(b.trust[1]-a.trust[1]))<1,'only the content before the trust card may grow');
  // Normalize only the explicitly measured home content height; compare every original menu/header field.
  const comparable=after.home.map(row=>Array.isArray(row)?[...row]:row);
  // #screen follows .brand, .top and .header-actions in document order; identify it by exact bounds.
  const indexes=comparable.map((r,j)=>Array.isArray(r)&&r[2]===b.screen[0]&&r[3]===b.screen[1]&&r[4]===b.screen[2]&&r[5]===b.screen[3]?j:-1).filter(j=>j>=0);
  assert.equal(indexes.length,1,'unique screen geometry');
  comparable[indexes[0]][5]-=delta;assert.deepEqual(comparable,before.home,'home navigation and frame unchanged');
 }
 console.log('PASS mobile frame, Quran, More and Progress RU/TG both themes; home dua content growth checked',width);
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