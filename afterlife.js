'use strict';
const afterlife = (() => {
  const owns = hash => /^#afterlife(?:\/[a-z-]+)?$/.test(hash);
  const title = () => qLabel('Жизнь после смерти и Судный день','Ҳаёти пас аз марг ва рӯзи қиёмат');
  const t = pair => clean(pair[isTajik()?'tg':'ru']);
  const link = (id,name) => '<a href="#afterlife'+(id?'/'+id:'')+'">'+name+'</a>';
  const button = (attrs,text) => '<button type="button" '+attrs+'>'+text+'</button>';
  const entry = () => '<a class="af-entry" href="#afterlife"><strong>'+title()+'</strong><span>'+
    qLabel('12 уроков о надежде, ответственности и вечной жизни','12 дарс дар бораи умед, масъулият ва зиндагии ҷовидонӣ')+' →</span></a>';
  const approved=new Set();
  function connect(routes){
    approved.clear();
    for(const r of routes||[])if(r?.published===true&&['approved','editorial_public'].includes(r.reviewStatus)&&!r.hidden)approved.add(r.href);
    if(data&&knowledgeGroup==='afterlife')render();
  }
  function resource(id){
    const {target,title}=data.resources[id], name=t(title);
    if(target.startsWith('#'))return (!data.resources[id].deferred||approved.has(target))?'<a href="'+clean(target)+'">'+name+'</a>':'';
    return button('data-open="'+clean(target)+'"',name);
  }
  function evidence(l){
    const h=l.hadith,[book,no]=h.key.split(':');
    const label=book==='muslim'?qLabel('Сахих Муслима','Саҳеҳи Муслим'):qLabel('Сахих аль-Бухари','Саҳеҳи Бухорӣ');
    return '<section><h2>'+qLabel('Хадис · передача смысла','Ҳадис · баёни маъно')+'</h2><p>'+t(h.meaning)+'</p><p>'+
      qLabel('Передатчик — ','Ровӣ — ')+t(h.narrator)+'</p>'+source(h.url,label+' № '+clean(no))+'</section>'+
      data.views.filter(v=>v.lesson===l.id).map(v=>'<section><h2>'+t(v.title)+'</h2><p>'+t(v.body)+'</p>'+source(v.url,t(v.work))+'</section>').join('');
  }
  function grid(){
    return Object.entries(data.stages).map(([k,name])=>'<h2>'+t(name)+'</h2><div class="af-grid">'+
      data.lessons.map((l,i)=>l.stage===k?link(l.id,'<strong>'+(i+1)+' · '+t(l.title)+'</strong><span>'+t(l.term)+'</span>'):'').join('')+'</div>').join('');
  }
  let data,pending,failed=false;
  function load(){
    if(pending)return;
    pending=fetch('data/afterlife.json').then(r=>{
      if(!r.ok)throw Error(r.status);
      return r.json();
    }).then(d=>{data=studyCourseData('afterlife',d);}).catch(()=>{failed=true;}).finally(()=>{
      pending=null;
      if(tab==='library' && knowledgeGroup==='afterlife')render();
    });
  }
  function source(url,name){
    return '<a href="'+clean(url)+'" target="_blank" rel="noopener noreferrer">'+name+' ↗</a>';
  }
  function lesson(l,i){
    const wasOpen=document.querySelector('.af-course details[data-topic="'+l.id+'"]')?.open;
    const related=l.links.map(resource).join('');
    const prev=data.lessons[i-1],next=data.lessons[i+1];
    return link('',qLabel('Все темы','Ҳамаи мавзуъҳо'))+'<h1 tabindex="-1">'+(i+1)+' · '+t(l.title)+'</h1>'+
      '<strong>'+t(data.stages[l.stage])+'</strong><p>'+t(l.summary)+'</p><section><p>'+t(l.term)+'</p>'+
      '<div class="af-row">'+l.verses.map(k=>'<a href="#quran/'+clean(k)+'">'+qLabel('Коран ','Қуръон ')+clean(k)+'</a>').join('')+'</div></section>'+
      '<details data-topic="'+l.id+'"'+(wasOpen?' open':'')+'><summary>'+qLabel('Подробнее','Муфассал')+'</summary>'+
      l.parts.map(p=>'<h2>'+t(p.title)+'</h2><p>'+t(p.body)+'</p>').join('')+
      evidence(l)+
      '<small>'+qLabel('Хадисы из сборников аль-Бухари и Муслима относятся к категории «сахих» по отбору их составителей в суннитской традиции. Внешние ссылки ↗ требуют сети.',
      'Ҳадисҳои маҷмуаҳои Бухорӣ ва Муслим дар суннати аҳли суннат аз рӯйи интихоби мураттибон саҳеҳ дониста мешаванд. Барои пайвандҳои берунӣ ↗ интернет лозим аст.')+'</small></details>'+
      '<h2>'+qLabel('Для размышления','Барои андеша')+'</h2><p>'+t(l.life)+'</p>'+
      (related?'<h2>'+qLabel('По теме','Ба ин мавзуъ')+'</h2><div class="af-row">'+related+'</div>':'')+
      '<nav class="af-row">'+(prev?link(prev.id,'← '+t(prev.title)):'')+(next?link(next.id,t(next.title)+' →'):link('',title()))+'</nav>';
  }
  function page(){
    let body;
    if(!data){
      if(!failed)load();
      body=failed?button('data-af-retry',qLabel('Уроки не загрузились. Повторить','Дарсҳо бор нашуданд. Аз нав кӯшиш кунед')):'<p role="status">'+qLabel('Загрузка…','Боргирӣ…')+'</p>';
    }else{
      const id=location.hash.split('/')[1],i=data.lessons.findIndex(l=>l.id===id);
      body=i>=0?lesson(data.lessons[i],i):button('data-tab="library"',qLabel('К знаниям','Ба донишҳо'))+
        '<h1 tabindex="-1">'+title()+'</h1><p>'+qLabel('Темы расположены для удобства изучения. Это не точная хронология событий. В «Подробнее» собраны разборы текстов и ссылки на источники.',
        'Тартиби мавзуъҳо барои омӯзиш аст. Он замони дақиқи рӯйдодҳоро муайян намекунад. Дар бахши «Муфассал» баррасии матнҳо ва пайвандҳо ба сарчашмаҳо ҳастанд.')+
        '</p><div class="af-row">'+link(data.lessons[0].id,qLabel('Начать','Оғоз'))+'</div>'+grid();
    }
    return '<article class="af-course">'+body+'<p><small>'+qLabel('Редакционный черновик. Независимая богословская и языковая проверка ещё предстоит.',
      'Пешнависи ҳайати таҳрир. Санҷиши мустақили диншиносӣ ва забонӣ ҳанӯз анҷом наёфтааст.')+'</small></p></article>';
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-af-retry]')){failed=false;render();}});
  return {owns,entry,page,connect};
})();
