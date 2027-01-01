// Reader preference, independent of the existing Quran panel and language controls.
(() => {
  'use strict';
  const key='nfs_reading_percent_v1', sizes=[100,115,130,150,175];
  const root=document.documentElement;
  const valid=n=>sizes.includes(n)?n:100;
  const read=()=>{try{return valid(Number(localStorage.getItem(key)))}catch{return 100}};
  let size=read(),unsaved=false;
  const bar=document.createElement('div');
  bar.className='reading-tools';
  bar.innerHTML='<label for="reading-size"></label><select id="reading-size">'+
    sizes.map(n=>'<option value="'+n+'">'+n+'%</option>').join('')+
    '</select><button type="button"></button><span role="status"></span>';
  const list=bar.querySelector('select'),reset=bar.querySelector('button');
  const anchor=document.querySelector('#screen')||document.querySelector('main');
  if(!anchor)return;
  anchor.before(bar);
  function language(){
    const tg=root.lang==='tg';
    bar.querySelector('label').textContent=tg?'Андозаи матн':'Размер текста';
    reset.textContent=tg?'Ба 100%':'Сбросить';
    reset.setAttribute('aria-label',tg?'Баргардонидани андозаи матн ба 100%':'Вернуть размер текста к 100%');
    bar.querySelector('[role=status]').textContent=unsaved?(tg?'Интихоб дар браузер сабт нашуд.':'Браузер не сохранил выбор.'):'';
  }
  // Measure the site's responsive type, including the reader's own small/large mode.
  // Never apply a multiplier to a page, a card wrapper or a navigation/control.
  const prose=[
    '.lesson-content :is(p,li,blockquote,dd,dt,td,th,figcaption,h1,h2,h3,h4,summary,.arabic,.translation,.transcription)',
    ':is(#screen,#detail,dialog) :is(.bodycopy,.arabic,.verse-translation,.q-reading-note,.attribution,.reading-note,.subheading,.story-text)',
    ':is(#detail,.hl-full,.q-reader-main,.q-guide-dialog,.beginner-overview,.course-lesson,.source-info,.source-inline,[data-reading-content],.aq-course,.eth-course,.sir-course,.af-course,.cq-course) :is(p,li,dt,dd,h2,h3,h4,blockquote,summary)',
    '.hl-card :is(h3,p),.hl-full h1,#detail h1,.q-guide-warning,.q-guide-details dd',
    '#screen article :is(h1,h2,h3,p,blockquote,li),#screen .card :is(p,h3),.lesson-content [lang=ar]:not(b,span)'
  ].join(',');
  const skip='header,nav,footer,.lesson-toc,.reading-tools,button,[role=button],label,.q-audio,.q-reader-tools,.eyebrow,.q-guide-signs dt,.q-fatiha-control';
  let dirty=false;
  function paint(){
    dirty=false;
    root.removeAttribute('data-reading-large');
    if(size===100)return;
    const elements=[...document.querySelectorAll(prose)].filter(el=>!el.closest(skip));
    const bases=elements.map(el=>parseFloat(getComputedStyle(el).fontSize));
    for(let i=0;i<elements.length;i++){
      const n=bases[i];
      if(n>0)elements[i].style.setProperty('--reading-px',n*size/100+'px');
    }
    root.setAttribute('data-reading-large','');
  }
  function schedule(){
    if(!dirty&&size!==100){dirty=true;requestAnimationFrame(paint)}
  }
  function apply(n,save){
    size=valid(n);list.value=String(size);unsaved=false;
    if(save)try{localStorage.setItem(key,String(size))}catch{unsaved=true}
    language();paint();
  }
  list.addEventListener('change',()=>apply(Number(list.value),true));
  reset.addEventListener('click',()=>apply(100,true));
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(read(),false)});
  window.addEventListener('pageshow',e=>{if(e.persisted&&!unsaved)apply(read(),false)});
  new MutationObserver(language).observe(root,{attributes:true,attributeFilter:['lang']});
  new MutationObserver(changes=>{
    if(size!==100&&changes.some(c=>c.type==='attributes'||[...c.addedNodes].some(n=>n.nodeType===1)))schedule();
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-reader-size','data-reader-mode','open']});
  window.addEventListener('resize',schedule);
  apply(size,false);
})();
