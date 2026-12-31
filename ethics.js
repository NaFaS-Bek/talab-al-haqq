'use strict';
const ethics = (() => {
  const owns = hash => /^#ethics(?:\/[a-z-]+)?$/.test(hash);
  const title = () => qLabel('Нравственность и очищение души','Ахлоқ ва поксозии нафс');
  const t = pair => clean(pair[isTajik()?'tg':'ru']);
  const link = (id,name) => '<a href="#ethics'+(id?'/'+id:'')+'">'+name+'</a>';
  const button = (attrs,text) => '<button type="button" '+attrs+'>'+text+'</button>';
  const entry = () => '<a class="eth-entry" href="#ethics"><strong>'+title()+'</strong><span>'+
    qLabel('12 уроков с примерами и добровольной практикой','12 дарс бо мисолҳо ва машқҳои ихтиёрӣ')+' →</span></a>';
  function resource(id){
    const {target,title}=data.resources[id], name=t(title);
    if(target==='#beginner')return button('data-beginner="1"',name);
    if(target.startsWith('story:'))return '<a href="stories'+(isTajik()?'-tg':'')+'.html#story-'+clean(target.slice(6))+'">'+name+'</a>';
    return button('data-open="'+clean(target)+'"',name);
  }
  let data,pending,failed=false;
  function load(){
    if(pending)return;
    pending=fetch('data/ethics.json').then(r=>{
      if(!r.ok)throw Error(r.status);
      return r.json();
    }).then(d=>{data=studyCourseData('ethics',d);}).catch(()=>{failed=true;}).finally(()=>{
      pending=null;
      if(tab==='library' && knowledgeGroup==='ethics')render();
    });
  }
  function source(url,name){
    return '<a href="'+clean(url)+'" target="_blank" rel="noopener noreferrer">'+name+' ↗</a>';
  }
  function lesson(l,i){
    const h=l.hadith,[book,no]=h.key.split(':'),author=book==='muslim'?'Муслим':qLabel('аль-Бухари','Бухорӣ');
    const wasOpen=document.querySelector('.eth-course details[data-topic="'+l.id+'"]')?.open;
    const prev=data.lessons[i-1],next=data.lessons[i+1];
    return link('',qLabel('Все темы','Ҳамаи мавзуъҳо'))+'<h1 tabindex="-1">'+(i+1)+' · '+t(l.title)+'</h1>'+
      '<p>'+t(l.summary)+'</p><section>'+
      '<div class="eth-row">'+l.verses.map(k=>button('data-q-open-saved="'+clean(k)+'"',qLabel('Коран ','Қуръон ')+clean(k))).join('')+'</div></section>'+
      '<details data-topic="'+l.id+'"'+(wasOpen?' open':'')+'><summary>'+qLabel('Подробнее','Муфассал')+'</summary>'+
      l.parts.map(p=>'<h2>'+t(p.title)+'</h2><p>'+t(p.body)+'</p>').join('')+
      '<section><h2>'+qLabel('Хадис · передача смысла','Ҳадис · баёни маъно')+'</h2><p>'+t(h.meaning)+'</p>'+
      '<p>'+qLabel('Передатчик — ','Ровӣ — ')+(h.narratorSource?source(h.narratorSource,t(h.narrator)):t(h.narrator))+'</p>'+
      source(h.url,qLabel('Сахих','Саҳеҳ')+' · '+author+' № '+clean(no))+
      '<p>'+qLabel('Суннитская традиция. Оценка «сахих» по включению составителем в свой сборник.','Ривояти аҳли суннат. Арзёбии «саҳеҳ» аз рӯйи ворид кардани мураттиб ба маҷмуаи худ.')+'</p></section>'+
      (l.note?'<section><h2>'+source(l.note.url,t(l.note.title))+'</h2><p>'+t(l.note.body)+'</p></section>':'')+'<small>'+qLabel('Внешние источники ↗ требуют интернета.','Барои сарчашмаҳои берунӣ ↗ интернет лозим аст.')+'</small></details>'+
      '<section><strong>'+qLabel('Учебный пример · вымышленная ситуация','Мисоли омӯзишӣ · вазъияти хаёлӣ')+'</strong><p>'+t(l.example)+'</p></section>'+
      '<h2>'+qLabel('Для размышления','Барои андеша')+'</h2><p>'+t(l.question)+'</p>'+
      '<h2>'+qLabel('По желанию','Бо хоҳиши худ')+'</h2><p>'+t(l.practice)+'</p>'+
      '<h2>'+qLabel('По теме','Ба ин мавзуъ')+'</h2><div class="eth-row">'+l.links.map(resource).join('')+'</div>'+
      '<nav class="eth-row">'+(prev?link(prev.id,'← '+t(prev.title)):'')+(next?link(next.id,t(next.title)+' →'):link('',title()))+'</nav>';
  }
  function page(){
    let body;
    if(!data){
      if(!failed)load();
      body=failed?button('data-eth-retry',qLabel('Уроки не загрузились. Повторить','Дарсҳо бор нашуданд. Аз нав кӯшиш кунед')):'<p role="status">'+qLabel('Загрузка…','Боргирӣ…')+'</p>';
    }else{
      const id=location.hash.split('/')[1],i=data.lessons.findIndex(l=>l.id===id);
      body=i>=0?lesson(data.lessons[i],i):button('data-tab="library"',qLabel('К знаниям','Ба донишҳо'))+
        '<h1 tabindex="-1">'+title()+'</h1><p>'+qLabel('Начните с первого урока или выберите тему. В «Подробнее» собраны разборы текстов и ссылки на источники.',
        'Аз дарси аввал оғоз кунед ё мавзуъеро интихоб намоед. Дар бахши «Муфассал» баррасии матнҳо ва пайвандҳо ба сарчашмаҳо ҳастанд.')+
        '</p><div class="eth-row">'+link(data.lessons[0].id,qLabel('Начать','Оғоз'))+'</div><div class="eth-grid">'+
        data.lessons.map((l,n)=>link(l.id,'<strong>'+(n+1)+' · '+t(l.title)+'</strong><span>'+t(l.summary)+'</span>')).join('')+'</div>';
    }
    return '<article class="eth-course">'+body+'<p><small>'+qLabel('Учебный пересказ редакции. Независимая богословская и языковая проверка ещё предстоит.',
      'Бозгӯии омӯзишии ҳайати таҳрир. Санҷиши мустақили диншиносӣ ва забонӣ ҳанӯз анҷом наёфтааст.')+'</small></p></article>';
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-eth-retry]')){failed=false;render();}});
  return {owns,entry,page};
})();
