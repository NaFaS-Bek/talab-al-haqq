'use strict';
const aqida = (() => {
  const owns = hash => /^#aqida(?:\/[a-z-]+)?$/.test(hash);
  const title = () => qLabel('Акыда · Вероучение','Ақида');
  const t = pair => clean(pair[isTajik()?'tg':'ru']);
  const link = (id,name) => '<a href="#aqida'+(id?'/'+id:'')+'">'+name+'</a>';
  const button = (attrs,text) => '<button type="button" '+attrs+'>'+text+'</button>';
  const entry = () => '<a class="aq-entry" href="#aqida"><strong>'+title()+'</strong><span>'+
    qLabel('9 уроков о вере и её источниках','9 дарс дар бораи имон ва сарчашмаҳои он')+' →</span></a>';
  const related = () => {
    const suffix=isTajik()?'-tg':'';
    return {
      muhammad:button('data-open="lib:prophet_muhammad"',qLabel('Пророк Мухаммад ﷺ','Паёмбар Муҳаммад ﷺ')),
      faith:button('data-open="lib:basics_faith"',qLabel('Основы веры','Асосҳои имон')),
      intention:button('data-open="lib:basics_intention"',qLabel('Намерение','Ният')),
      names:button('data-tab="names"',qLabel('Имена Аллаха','Номҳои Аллоҳ')),
      beginner:button('data-beginner="1"',qLabel('Путь новичка','Роҳи навомӯз')),
      shahada:'<a href="pillar-shahada'+suffix+'.html#meaning">'+qLabel('Смысл шахады','Маънои шаҳодат')+'</a>',
      pillars:'<a href="five-pillars'+suffix+'.html#shahada">'+qLabel('Пять столпов ислама','Панҷ рукни ислом')+'</a>'
    };
  };
  let data,pending,failed=false;
  function load(){
    if(pending)return;
    pending=fetch('data/aqida.json').then(r=>{
      if(!r.ok)throw Error(r.status);
      return r.json();
    }).then(d=>{data=studyCourseData('aqida',d);}).catch(()=>{failed=true;}).finally(()=>{
      pending=null;
      if(tab==='library' && knowledgeGroup==='aqida')render();
    });
  }
  function source(url,name){
    return '<a href="'+clean(url)+'" target="_blank" rel="noopener noreferrer">'+name+' ↗</a>';
  }
  function views(id){
    const cards=data.voices.filter(v=>v.lesson===id);
    if(!cards.length)return '';
    return '<h3>'+qLabel('Как об этом говорят в разных традициях','Дар равияҳои гуногун инро чӣ гуна баён мекунанд')+'</h3><p>'+
      qLabel('Сравниваем высказывания конкретных авторов и общин. Богословие изучает убеждения, а правовые школы разбирают нормы поступков.',
      'Суханони муаллифон ва ҷомеаҳои муайянро муқоиса мекунем. Илми ақида боварҳоро меомӯзад ва мазҳабҳои фиқҳӣ аҳкоми амалҳоро баррасӣ мекунанд.')+
      '</p>'+cards.map(v=>'<section><h4>'+t(v.title)+'</h4><p>'+t(v.body)+'</p>'+source(v.url,t(v.work))+(v.supportUrl?' · '+source(v.supportUrl,qLabel('Дополнительный источник общины','Сарчашмаи иловагии ҷомеа')):'')+'</section>').join('');
  }
  function lesson(l,i){
    const h=l.hadith,[book,no]=h.key.split(':'),author=book==='muslim'?'Муслим':qLabel('аль-Бухари','Бухорӣ');
    const wasOpen=document.querySelector('.aq-course details[data-topic="'+l.id+'"]')?.open;
    const more=related(),prev=data.lessons[i-1],next=data.lessons[i+1];
    return link('',qLabel('Все темы','Ҳамаи мавзуъҳо'))+'<h1 tabindex="-1">'+(i+1)+' · '+t(l.title)+'</h1>'+
      '<p>'+t(l.summary)+'</p><section><strong>'+qLabel('Ключевые понятия','Мафҳумҳои асосӣ')+'</strong><p>'+t(l.terms)+'</p>'+
      '<div class="aq-row">'+l.verses.map(k=>button('data-q-open-saved="'+clean(k)+'"',qLabel('Коран ','Қуръон ')+clean(k))).join('')+'</div></section>'+
      '<details data-topic="'+l.id+'"'+(wasOpen?' open':'')+'><summary>'+qLabel('Подробнее','Муфассал')+'</summary>'+
      l.parts.map(p=>'<h3>'+t(p.title)+'</h3><p>'+t(p.body)+'</p>').join('')+
      '<section><h3>'+qLabel('Хадис · передача смысла','Ҳадис · баёни маъно')+'</h3><p>'+t(h.meaning)+'</p>'+
      '<p>'+qLabel('Передатчик — ','Ровӣ — ')+t(h.narrator)+'</p>'+
      source(h.url,qLabel('Сахих','Саҳеҳ')+' · '+author+' № '+clean(no))+
      '<p>'+qLabel('Суннитская традиция. Оценка «сахих» по включению составителем в свой сборник.','Ривояти аҳли суннат. Арзёбии «саҳеҳ» аз рӯйи ворид кардани мураттиб ба маҷмуаи худ.')+'</p></section>'+
      views(l.id)+'<small>'+qLabel('Внешние источники ↗ требуют интернета.','Барои сарчашмаҳои берунӣ ↗ интернет лозим аст.')+'</small></details>'+
      '<h2>'+qLabel('Для размышления','Барои андеша')+'</h2><p>'+t(l.question)+'</p>'+
      '<div class="aq-row">'+l.links.map(k=>more[k]).join('')+(l.id==='knowledge'?link('angels',t(data.lessons[2].title)):'')+'</div>'+
      '<nav class="aq-row">'+(prev?link(prev.id,'← '+t(prev.title)):'')+(next?link(next.id,t(next.title)+' →'):link('',title()))+'</nav>';
  }
  function page(){
    let body;
    if(!data){
      if(!failed)load();
      body=failed?button('data-aq-retry',qLabel('Уроки не загрузились. Повторить','Дарсҳо бор нашуданд. Аз нав кӯшиш кунед')):'<p role="status">'+qLabel('Загрузка…','Боргирӣ…')+'</p>';
    }else{
      const id=location.hash.split('/')[1],i=data.lessons.findIndex(l=>l.id===id);
      body=i>=0?lesson(data.lessons[i],i):button('data-tab="library"',qLabel('К знаниям','Ба донишҳо'))+
        '<h1 tabindex="-1">'+title()+'</h1><p>'+qLabel('Начните с первого урока или выберите тему. В «Подробнее» собраны разборы текстов и ссылки на источники.',
        'Аз дарси аввал оғоз кунед ё мавзуъеро интихоб намоед. Дар бахши «Муфассал» баррасии матнҳо ва пайвандҳо ба сарчашмаҳо ҳастанд.')+
        '</p><div class="aq-row">'+link(data.lessons[0].id,qLabel('Начать','Оғоз'))+'</div><div class="aq-grid">'+
        data.lessons.map((l,n)=>link(l.id,'<strong>'+(n+1)+' · '+t(l.title)+'</strong><span>'+t(l.summary)+'</span>')).join('')+'</div>';
    }
    return '<article class="aq-course">'+body+'<p><small>'+qLabel('Учебный пересказ редакции. Независимая богословская и языковая проверка ещё предстоит.',
      'Бозгӯии омӯзишии ҳайати таҳрир. Санҷиши мустақили диншиносӣ ва забонӣ ҳанӯз анҷом наёфтааст.')+'</small></p></article>';
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-aq-retry]')){failed=false;render();}});
  return {owns,entry,page};
})();
