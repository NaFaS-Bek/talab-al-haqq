'use strict';
const seerah = (() => {
  const owns = hash => /^#seerah(?:\/[a-z-]+)?$/.test(hash);
  const title = () => qLabel('Жизнеописание Пророка Мухаммада ﷺ','Зиндагиномаи Паёмбар Муҳаммад ﷺ');
  const t = pair => clean(pair[isTajik()?'tg':'ru']);
  const link = (id,name) => '<a href="#seerah'+(id?'/'+id:'')+'">'+name+'</a>';
  const button = (attrs,text) => '<button type="button" '+attrs+'>'+text+'</button>';
  const entry = () => '<a class="sir-entry" href="#seerah"><strong>'+title()+'</strong><span>'+
    qLabel('Сира · 14 уроков от Мекки до Медины','Сира · 14 дарс аз Макка то Мадина')+' →</span></a>';
  const approved=new Set();
  function connect(routes){
    approved.clear();
    for(const r of routes||[])if(r?.published===true&&['approved','editorial_public'].includes(r.reviewStatus)&&!r.hidden)approved.add(r.href);
    if(data&&knowledgeGroup==='seerah')render();
  }
  function resource(id){
    const {target,title}=data.resources[id], name=t(title);
    if(target.startsWith('#'))return approved.has(target)?'<a href="'+clean(target)+'">'+name+'</a>':'';
    const record=target.startsWith('history:')?history.find(x=>x.id===target.slice(8)):null;
    const note=isTajik()&&target.startsWith('history:')&&(!record||!historyTajik(record))?' · RU':'';
    return button('data-open="'+clean(target)+'"',name+note);
  }
  function citation(id){
    const s=data.sources[id];
    const type={hadith:['Хадис','Ҳадис'],sira:['Ранняя сира','Сираи аввалин'],research:['Историческая справка','Маълумоти таърихӣ'],interpretation:['Позиция автора','Назари муаллиф']};
    return '<li><strong>'+qLabel(...type[s.type])+'</strong> · '+source(s.url,t(s.title))+'<br>'+t(s.detail)+'</li>';
  }
  function grid(){
    return Object.entries(data.stages).map(([k,name])=>'<h2>'+t(name)+'</h2><div class="sir-grid">'+
      data.lessons.map((l,i)=>l.stage===k?link(l.id,'<strong>'+(i+1)+' · '+t(l.title)+'</strong><span>'+t(l.time)+'</span>'):'').join('')+'</div>').join('');
  }
  let data,pending,failed=false;
  function load(){
    if(pending)return;
    pending=fetch('data/seerah.json').then(r=>{
      if(!r.ok)throw Error(r.status);
      return r.json();
    }).then(d=>{data=studyCourseData('seerah',d);}).catch(()=>{failed=true;}).finally(()=>{
      pending=null;
      if(tab==='library' && knowledgeGroup==='seerah')render();
    });
  }
  function source(url,name){
    return '<a href="'+clean(url)+'" target="_blank" rel="noopener noreferrer">'+name+' ↗</a>';
  }
  function lesson(l,i){
    const wasOpen=document.querySelector('.sir-course details[data-topic="'+l.id+'"]')?.open;
    const prev=data.lessons[i-1],next=data.lessons[i+1];
    return link('',qLabel('Все темы','Ҳамаи мавзуъҳо'))+'<h1 tabindex="-1">'+(i+1)+' · '+t(l.title)+'</h1>'+
      '<strong>'+t(data.stages[l.stage])+' · '+t(l.time)+'</strong><p>'+t(l.summary)+'</p><section>'+
      '<div class="sir-row">'+l.verses.map(k=>button('data-q-open-saved="'+clean(k)+'"',qLabel('Коран ','Қуръон ')+clean(k))).join('')+'</div></section>'+
      '<details data-topic="'+l.id+'"'+(wasOpen?' open':'')+'><summary>'+qLabel('Подробнее','Муфассал')+'</summary>'+
      l.parts.map(p=>'<h2>'+t(p.title)+'</h2><p>'+t(p.body)+'</p>').join('')+
      '<h2>'+qLabel('Источники и атрибуция','Сарчашмаҳо ва нисбати ривоятҳо')+'</h2><ul>'+l.sources.map(citation).join('')+'</ul>'+
      '<small>'+qLabel('Хадисы из сборников аль-Бухари и Муслима относятся к категории «сахих» по отбору их составителей в суннитской традиции. Внешние ссылки ↗ требуют сети.',
      'Ҳадисҳои маҷмуаҳои Бухорӣ ва Муслим дар суннати аҳли суннат аз рӯйи интихоби мураттибон саҳеҳ дониста мешаванд. Барои пайвандҳои берунӣ ↗ интернет лозим аст.')+'</small></details>'+
      '<h2>'+qLabel('Урок для жизни','Дарси зиндагӣ')+'</h2><p>'+t(l.life)+'</p>'+
      '<h2>'+qLabel('По теме','Ба ин мавзуъ')+'</h2><div class="sir-row">'+l.links.map(resource).join('')+'</div>'+
      '<nav class="sir-row">'+(prev?link(prev.id,'← '+t(prev.title)):'')+(next?link(next.id,t(next.title)+' →'):link('',title()))+'</nav>';
  }
  function page(){
    let body;
    if(!data){
      if(!failed)load();
      body=failed?button('data-sir-retry',qLabel('Уроки не загрузились. Повторить','Дарсҳо бор нашуданд. Аз нав кӯшиш кунед')):'<p role="status">'+qLabel('Загрузка…','Боргирӣ…')+'</p>';
    }else{
      const id=location.hash.split('/')[1],i=data.lessons.findIndex(l=>l.id===id);
      body=i>=0?lesson(data.lessons[i],i):button('data-tab="library"',qLabel('К знаниям','Ба донишҳо'))+
        '<h1 tabindex="-1">'+title()+'</h1><p>'+qLabel('Начните с первого урока или выберите тему. В «Подробнее» собраны разборы текстов и ссылки на источники.',
        'Аз дарси аввал оғоз кунед ё мавзуъеро интихоб намоед. Дар бахши «Муфассал» баррасии матнҳо ва пайвандҳо ба сарчашмаҳо ҳастанд.')+
        '</p><div class="sir-row">'+link(data.lessons[0].id,qLabel('Начать','Оғоз'))+'</div>'+grid();
    }
    return '<article class="sir-course">'+body+'<p><small>'+qLabel('Учебный пересказ редакции. Независимая богословская и языковая проверка ещё предстоит.',
      'Бозгӯии омӯзишии ҳайати таҳрир. Санҷиши мустақили диншиносӣ ва забонӣ ҳанӯз анҷом наёфтааст.')+'</small></p></article>';
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-sir-retry]')){failed=false;render();}});
  return {owns,entry,page,connect};
})();
