'use strict';
// Browser regression for story filtering and route access, not theological review.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
   const page=await browser.newPage({viewport,serviceWorkers:'block'});
   await page.addInitScript(()=>{
     window.__spokenChunks=[];
     const fake={
       speaking:false,paused:false,
       getVoices(){return [
         {name:'Anna',lang:'ru-RU',voiceURI:'test-female',default:true,localService:true},
         {name:'Pavel',lang:'ru-RU',voiceURI:'test-male',default:false,localService:true}
       ]},
       addEventListener(){},
       speak(utterance){
         this.speaking=true;
         window.__currentSpeech=utterance;
         window.__spokenChunks.push({text:utterance.text,lang:utterance.lang,rate:utterance.rate,pitch:utterance.pitch,voice:utterance.voice?.voiceURI||null});
       },
       cancel(){this.speaking=false;this.paused=false},
       pause(){this.paused=true},
       resume(){this.paused=false}
     };
     Object.defineProperty(window,'speechSynthesis',{configurable:true,value:fake});
     Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{
       constructor(text){this.text=text}
     }});
   });
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const response=await page.goto('http://127.0.0.1:8765/stories.html',{waitUntil:'networkidle'});
   assert.equal(response?.status(),200,'Stories page unavailable');
   const visible=page.locator('article[data-story]:visible');
   assert.equal(await page.locator('article[data-story]').count(),18);
   assert.equal(await visible.count(),18,'All eighteen articles must be visible initially');
   await page.locator('#story-search').fill('Юсуф');
   assert.equal(await visible.count(),1,'Search must find Yusuf');
   assert.equal(await visible.first().getAttribute('id'),'story-yusuf');
   await page.locator('#story-category').selectOption('trust');
   assert.equal(await visible.count(),0,'Combined mismatching filters should show zero');
   assert(await page.locator('#story-empty').isVisible(),'Missing empty result');
   await page.locator('#story-reset').click();
   assert.equal(await visible.count(),18,'Reset must show all eighteen stories');
   for(const [category,expectedIds] of [
    ['family',['story-ibrahim','story-maryam','story-nuh','story-zakariya','story-ibrahim-father','story-musa-harun']],
    ['wisdom',['story-luqman','story-sulayman-ant','story-saba-queen','story-musa-servant']],
    ['companions',['story-abubakr']],
    ['kindness',['story-musa-well']]
   ]){
    await page.locator('#story-category').selectOption(category);
    const ids=await visible.evaluateAll(els=>els.map(el=>el.id));
    assert.deepEqual(ids,expectedIds,'Category filter '+category);
   }
   await page.locator('#story-reset').click();
   await page.locator('#story-abubakr details summary').first().click();
   assert(await page.locator('#story-abubakr details').first().evaluate(e=>e.open),'Question accordion broken');

   // Audio is deliberately disabled in both locales. A mocked speech engine
   // remains available to detect accidental playback or restored controls.
   const audioControls='.story-listen, #audio-player, #audio-play-visible, #audio-pause, #audio-stop, #audio-preview, audio';
   assert.equal(await page.locator(audioControls).count(),0,'Russian story audio controls must remain absent');
   assert.deepEqual(await page.evaluate(()=>window.__spokenChunks),[],'No automatic speech during Russian story interactions');
   const report=page.locator('#talab-static-report');
   assert.equal(await report.count(),1,'One error-report link on the Russian stories page');
   assert(await report.isVisible(),'Error-report link visible');
   assert.equal(await report.innerText(),'Сообщить об ошибке');
   assert.equal(await report.getAttribute('href'),'https://github.com/NaFaS-Bek/talab-al-haqq/issues/new?template=bug_report.yml');

   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
   assert.equal(overflow,false,'Horizontal overflow at '+viewport.width);
   assert.deepEqual(errors,[],'JS error on eighteen-story page');
   const tajikResponse=await page.goto('http://127.0.0.1:8765/stories-tg.html',{waitUntil:'networkidle'});
   assert.equal(tajikResponse?.status(),200);
   assert.equal(await page.locator('article.story[id^="story-"]').count(),18,'All Tajik stories preserved');
   assert.equal(await page.locator(audioControls).count(),0,'Tajik story audio controls must remain absent');
   assert.deepEqual(await page.evaluate(()=>window.__spokenChunks),[],'No automatic speech in Tajik stories');
   assert.equal(await report.count(),1);
   assert(await report.isVisible());
   assert.equal(await report.innerText(),'Хабар додан дар бораи хато');
   assert.equal(await report.getAttribute('rel'),'noopener noreferrer');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2),false,'Tajik stories horizontal overflow');
   assert.deepEqual(errors,[],'JS errors on bilingual story pages');
   await page.evaluate(()=>localStorage.removeItem('nfs_lang'));
   await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});
   await page.locator('#screen .hero h1').waitFor({state:'visible'});
   assert(await page.locator('#screen a[href="stories.html"]').count()>0,'Homepage stories link');
   await page.locator('.bottom [data-tab="library"]').click();
   await page.locator('[data-knowledge-group="prophet"]').click();
   assert.equal(await page.locator('#screen a[href="stories.html"]').count(),1,'Prophet knowledge link');
   await page.close();
  }
  console.log('PASS: eighteen bilingual story texts, disabled audio, report links, filters, details, search, navigation and mobile/desktop widths');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
