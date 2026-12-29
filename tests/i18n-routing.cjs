'use strict';
// Fast regression for real browser pathname formats (including Workers pretty URLs).
// The production script runs unchanged in a minimal DOM/storage/navigation harness.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=fs.readFileSync('i18n.js','utf8');
const pairs=fs.readdirSync('.').filter(p=>p.endsWith('-tg.html')).sort()
  .map(p=>p.slice(0,-8));
assert(pairs.length>=23,'The translated static page inventory must not shrink');
function load(path,initial,withScreen=false){
  const assigned=[],attrs={},events={},windowEvents={},storage=new Map([['nfs_lang',JSON.stringify(initial)]]);
  const buttons=['ru','tg'].map(lang=>({dataset:{language:lang},pressed:null,
    setAttribute(k,v){if(k==='aria-pressed')this.pressed=v},classList:{toggle(){}}}));
  const slotEvents={};
  const slot={querySelectorAll(){return buttons},addEventListener(type,listener){assert.equal(slotEvents[type],undefined,'language switcher must not be bound twice');slotEvents[type]=listener}};
  const chromeNode=(value,attributes={})=>({textContent:value,
    getAttribute(k){return attributes[k]??null},setAttribute(k,v){attributes[k]=v}});
  const report=chromeNode('Обратная связь',{'aria-label':'Обратная связь',title:'Обратная связь'});
  const offline=chromeNode('Сохраняем для офлайн: 5 из 62');
  const review=chromeNode('',{'aria-label':'Открыть «Источники и проверка»'});
  const modal=chromeNode('',{'aria-label':'Материал'});
  const mounted=[];
  const nodes=[{nodeValue:'Материалов: 14',parentElement:{closest:()=>false}},{nodeValue:'← Назад к разделам',parentElement:{closest:()=>false}},{nodeValue:'Главная',parentElement:{closest:s=>s.includes('[lang="ru"]')}},{nodeValue:'بسم الله',parentElement:{closest:()=>true}}];
  const count=Object.assign(chromeNode('',{'aria-label':'Материалов: 14'}),{closest:()=>false});
  const screen={querySelectorAll:s=>s==='[placeholder],[aria-label]'?[count]:[],prepend(el){mounted.push(el)}};
  const document={
    body:{appendChild(el){mounted.push(el)},classList:{add(){}}},
    querySelector(){return null},
    querySelectorAll(selector){return selector.startsWith('.brand small')?[report,offline]:[report,review,modal]},
    getElementById(id){return id==='talab-lang-switch'?slot:id==='screen'&&withScreen?screen:mounted.find(el=>el.id===id)||null},
    createTreeWalker(){let i=0;return {nextNode(){this.currentNode=nodes[i++];return !!this.currentNode}}},
    createElement(){return Object.assign(chromeNode(''),{addEventListener(){}})},head:{appendChild(){}},
    documentElement:{setAttribute(k,v){attrs[k]=v}},
    addEventListener(k,f){events[k]=f},dispatchEvent(){},
  };
  const location={pathname:path,search:'?from=lesson',hash:'#anchor',assign(url){assigned.push(url)}};
  const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
  const window={scrollY:0,addEventListener(k,f){windowEvents[k]=f}};
  vm.runInNewContext(code,{URL,document,location,localStorage,window,NodeFilter:{SHOW_TEXT:4},CustomEvent:class{}},{filename:'i18n.js'});
  events.DOMContentLoaded();
  return {assigned,attrs,buttons,storage,report,offline,review,modal,mounted,nodes,count,window,windowEvents,slotEvents,api:window.TalabI18n};
}
let checked=0;
for(const stem of pairs){
  for(const lang of ['ru','tg']){
    const other=lang==='ru'?'tg':'ru';
    for(const extension of ['','.html']){
      for(const prefix of ['/','/preview/']){
        const path=prefix+stem+(lang==='tg'?'-tg':'')+extension;
        const v=load(path,other);
        assert.equal(v.attrs.lang,lang,path+': actual page language');
        assert.equal(v.mounted.length,2,path+': report link and one back-to-top button');
        const scrollTop=v.mounted.find(el=>el.id==='talab-scroll-top');
        assert.equal(scrollTop.getAttribute('aria-label'),lang==='tg'?'Ба болои саҳифа':'К началу страницы');
        assert.equal(scrollTop.hidden,true);v.window.scrollY=250;v.windowEvents.scroll();assert.equal(scrollTop.hidden,false);
        assert.equal(v.mounted[0].textContent,lang==='tg'?'Алоқаи бозгашт':'Обратная связь');
        assert.equal(v.mounted[0].href,'mailto:talabalhaqq.support@gmail.com');
        assert.equal(v.mounted[0].getAttribute('aria-haspopup'),'dialog');
        assert.equal(v.api.language(),lang,path+': remembered language');
        assert.equal(typeof v.slotEvents.click,'function',path+': existing switcher has a click handler');
        assert.equal(v.buttons.find(b=>b.dataset.language===lang).pressed,'true',path+': selected control');
        assert.equal(v.buttons.find(b=>b.dataset.language===other).pressed,'false',path+': inactive control');
        v.api.setLanguage(lang);
        assert.deepEqual(v.assigned,[],path+': same-language click must not navigate');
        v.api.setLanguage(other);
        assert.equal(v.api.language(),other,path+': persist selected language');
        assert.deepEqual(v.assigned,[stem+(other==='tg'?'-tg':'')+'.html?from=lesson#anchor'],path+': route, query and fragment');
        checked++;
      }
    }
  }
}
for(const path of ['/','/index.html','/preview/','/preview/index.html']){
  const v=load(path,'tg');
  assert.equal(v.attrs.lang,'tg',path+': home inherits preference');
  assert.equal(v.mounted.length,1,path+': homepage has one back-to-top button and no duplicate report link');
  const scrollTop=v.mounted[0];assert.equal(scrollTop.id,'talab-scroll-top');
  assert.equal(scrollTop.getAttribute('aria-label'),'Ба болои саҳифа');
  assert.equal(v.report.textContent,'Алоқаи бозгашт');
  assert.equal(v.report.getAttribute('title'),'Алоқаи бозгашт');
  assert.equal(v.offline.textContent,'Барои истифодаи бе интернет захира мешавад: 5 аз 62');
  assert.equal(v.review.getAttribute('aria-label'),'Кушодани «Сарчашмаҳо ва санҷиш»');
  assert.equal(v.modal.getAttribute('aria-label'),'Мавод');
  v.api.setLanguage('ru');
  assert.equal(v.report.textContent,'Обратная связь');
  assert.equal(scrollTop.getAttribute('aria-label'),'К началу страницы');
  assert.equal(v.report.getAttribute('aria-label'),'Обратная связь');
  assert.equal(v.offline.textContent,'Сохраняем для офлайн: 5 из 62');
  assert.equal(v.review.getAttribute('aria-label'),'Открыть «Источники и проверка»');
  assert.equal(v.modal.getAttribute('aria-label'),'Материал');
  v.review.setAttribute('aria-label','Закрыть «Источники и проверка»');
  v.api.setLanguage('tg');
  assert.equal(v.review.getAttribute('aria-label'),'Пӯшидани «Сарчашмаҳо ва санҷиш»');
  v.api.setLanguage('ru');
  assert.equal(v.attrs.lang,'ru',path+': home locale changes in place');
  assert.deepEqual(v.assigned,[],path+': no navigation from home');
}
const catalog=load('/','tg',true);
assert.equal(catalog.nodes[0].nodeValue,'Шумораи мавод: 14');
assert.equal(catalog.count.getAttribute('aria-label'),'Шумораи мавод: 14');
assert.equal(catalog.nodes[1].nodeValue,'← Бозгашт ба бахшҳо');
assert.equal(catalog.nodes[2].nodeValue,'Главная','explicit Russian original must be protected');
assert.equal(catalog.nodes[3].nodeValue,'بسم الله','Arabic text must be protected');
console.log(`PASS: ${checked} static route/locale cases across ${pairs.length} language pairs plus 4 homepage cases`);

// The reading checklist never treats unknown ids, duplicates or malformed storage as progress.
const progress=load('/', 'ru',true);
const lessonIds=Array.from(progress.api.beginnerLessons, row=>row[0]);
assert.equal(lessonIds.length,9);
assert.equal(new Set(lessonIds).size,9);
for(const id of lessonIds) for(const suffix of ['.html','-tg.html']) assert(fs.existsSync(id+suffix), 'Missing lesson: '+id+suffix);
assert.equal(progress.api.markBeginner('unknown',true),false);
assert.equal(progress.api.markBeginner(lessonIds[0],true),true);
assert.equal(progress.api.markBeginner(lessonIds[0],true),true);
assert.deepEqual(Array.from(progress.api.beginnerProgress()),[lessonIds[0]]);
progress.storage.set('nfs_beginner_read_v1',JSON.stringify(['unknown',lessonIds[0],lessonIds[0],null]));
assert.deepEqual(Array.from(progress.api.beginnerProgress()),[lessonIds[0]]);
assert.equal(progress.api.markBeginner(lessonIds[0],false),true);
assert.equal(progress.api.beginnerProgress().length,0);
progress.storage.set('nfs_beginner_read_v1','{"bad":1}');
assert.equal(progress.api.beginnerProgress().length,0);
console.log('PASS beginner checklist: 9 pairs, valid ids, explicit marks, undo and malformed storage');
assert.equal(progress.api.rememberReading('not-a-kind','bad'),false);
assert.equal(progress.api.rememberReading('lesson','not-a-lesson'),false);
assert.equal(progress.api.rememberReading('verse','113:4'),true);
assert.equal(progress.api.rememberReading('lesson','five-pillars'),true);
assert.equal(progress.api.rememberReading('verse','113:4'),true);
assert.equal(progress.api.recentReading().map(x=>x.type+':'+x.id).join(','),'verse:113:4,lesson:five-pillars');
for(let i=1;i<=20;i++)progress.api.rememberReading('verse','2:'+i);
assert.equal(progress.api.recentReading().length,12);
progress.storage.set('nfs_study_recent_v1',JSON.stringify([{},null,{type:'lesson',id:'bogus'},{type:'verse',id:'1:1'},{type:'verse',id:'1:1'}]));
assert.equal(progress.api.recentReading().length,1);
assert.equal(progress.api.clearRecentReading(),true);
assert.equal(progress.api.recentReading().length,0);
console.log('PASS recent reading: validated records, deduplication, MRU, bounded history, clear');

// The only destination is the public project mailbox; query parameters are private.
for(const lang of ['ru','tg']){
 const api=load('/',lang).api;
 for(const kind of ['error','complaint','suggestion']){
  const link=new URL(api.feedbackMail(kind,lang,'https://talab-al-haqq.ru/salah-steps.html?private=SECRET#differences','quran','1:7'));
  assert.equal(link.protocol,'mailto:');assert.equal(link.pathname,'talabalhaqq.support@gmail.com');
  assert(link.searchParams.get('subject').startsWith('Talab al-Haqq · '));
  const body=link.searchParams.get('body');assert(body.includes('https://talab-al-haqq.ru/salah-steps.html#differences'));assert(body.includes('1:7'));assert(!body.includes('SECRET'));
 }
 assert.equal(api.feedbackMail('invalid',lang,'https://talab-al-haqq.ru/'),'mailto:talabalhaqq.support@gmail.com');
}
const mail=progress.api.feedbackMail('error','ru','https://talab-al-haqq.ru/?token=PRIVATE%40x#%0Atamper','private note','bad');
assert(!decodeURIComponent(mail).includes('PRIVATE'));assert(!decodeURIComponent(mail).includes('tamper'));assert(!decodeURIComponent(mail).includes('private note'));
console.log('PASS feedback mailto: 6 localized topics, canonical page link, safe Quran context, no query tokens or automated sending');
