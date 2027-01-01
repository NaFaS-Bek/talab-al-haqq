'use strict';
const complexQuestions = (() => {
  const release = {"preview":false,"ids":[]};
  const enabled=release.ids.length>0&&(!release.preview||location.hostname==='127.0.0.1');
  const owns=h=>enabled&&/^#questions(?:\/[a-z-]+)?$/.test(h);
  const title=()=>qLabel('Сложные вопросы об исламе','Саволҳои мураккаб дар бораи ислом');
  const t=x=>clean(x[isTajik()?'tg':'ru']);
  const entry=()=>enabled?'<a class="cq-entry" href="#questions"><strong>'+title()+'</strong><span>'+qLabel('Ответы с разбором источников','Ҷавобҳо бо баррасии сарчашмаҳо')+' →</span></a>':'';
  const accepted=x=>release.ids.includes(x.id)&&!x.hidden&&x.reviewStatus==='approved'&&x.published===true;
  const fields=(x,d)=>[...x.refs,...[x.title,x.answer,x.evidence,x.discussion,x.limit,d.topics[x.topic],...x.refs.map(k=>d.sources[k]?.title).filter(Boolean)].flatMap(y=>[y.ru,y.tg])];
  // Global search provider. Never send preview content to the index.
  function register(search){
    if(!enabled||release.preview)return;
    search.register('questions',['Сложные вопросы','Саволҳои мураккаб'],async()=>{
      const d=await read();
      return d.items.filter(accepted).map(x=>({href:'#questions/'+x.id,titleRu:x.title.ru,titleTg:x.title.tg,
        texts:fields(x,d),published:true,reviewStatus:'approved'}));
    });
  }
  let pending,data,failed=false,term='',topic='';
  async function read(){
    if(!pending)pending=fetch('data/complexQuestions.json').then(r=>{
      if(!r.ok)throw Error(r.status);
      return r.json();
    }).then(d=>{
      d.items=d.items.filter(x=>accepted(x)||(release.preview===true&&x.published!==true&&release.ids.includes(x.id)&&x.reviewStatus==='pending'&&!x.hidden));
      return data=d;
    }).catch(e=>{pending=null;throw e;});
    return pending;
  }
  const norm=s=>s.toLowerCase().replace(/ё/g,'е').trim();
  function results(){
    const items=data.items.filter(x=>(!topic||x.topic===topic)&&fields(x,data).some(s=>norm(s).includes(norm(term))));
    return '<p role="status">'+(items.length?qLabel('Найдено','Ёфт шуд')+' · '+items.length:qLabel('Совпадений нет. Измените запрос или тему.','Чизе ёфт нашуд. Дархост ё мавзуъро иваз кунед.'))+'</p><div class="cq-grid">'+
      items.map(x=>'<a href="#questions/'+x.id+'"><strong>'+t(x.title)+'</strong><span>'+t(x.answer)+'</span></a>').join('')+'</div>';
  }
  function catalog(){
    return '<button data-tab="library">'+qLabel('К знаниям','Ба донишҳо')+'</button><h1 tabindex="-1">'+title()+'</h1>'+
      '<div class="cq-tools"><label>'+qLabel('Поиск по ответам и источникам','Ҷустуҷӯ дар ҷавобҳо ва манбаъҳо')+
      '<input type="search" id="cq-term" maxlength="120" value="'+clean(term)+'"></label><label>'+qLabel('Тема','Мавзуъ')+
      '<select id="cq-topic"><option value="">'+qLabel('Все темы','Ҳамаи мавзуъҳо')+'</option>'+
      Object.entries(data.topics).map(([k,v])=>'<option value="'+k+'" '+(topic===k?'selected':'')+'>'+t(v)+'</option>').join('')+'</select></label></div><div id="cq-results">'+results()+'</div>';
  }
  const related={
    faith:['Основы веры','Асосҳои имон'],intention:['Намерение','Ният'],character:['Нравственность','Ахлоқ'],
    relationships:['Права и уважение','Ҳуқуқ ва эҳтиром'],worship:['Поклонение','Ибодат']
  };
  function ref(k){
    if(/^\d+:\d+$/.test(k))return '<a href="#quran/'+k+'">'+qLabel('Коран ','Қуръон ')+k+'</a>';
    const r=data.sources[k];
    return '<a target="_blank" rel="noopener noreferrer" href="'+clean(r.url)+'">'+t(r.title)+' ↗</a>';
  }

  function article(x){
    const open=document.querySelector('.cq-course details[data-id="'+x.id+'"]')?.open;
    return '<a href="#questions">← '+qLabel('Все вопросы','Ҳамаи саволҳо')+'</a>'+
      '<h1 tabindex="-1">'+t(x.title)+'</h1><p>'+t(x.answer)+'</p>'+
      '<details data-id="'+x.id+'"'+(open?' open':'')+'><summary>'+qLabel('Подробнее','Муфассал')+'</summary>'+
      '<h2>'+qLabel('Что сказано в источнике','Дар манбаъ чӣ омадааст')+'</h2><p>'+t(x.evidence)+'</p>'+
      '<h2>'+qLabel('Как это понимать','Чӣ гуна метавон фаҳмид')+'</h2><p>'+t(x.discussion)+'</p>'+
      '<h2>'+qLabel('Границы ответа','Ҳудуди ҷавоб')+'</h2><p>'+t(x.limit)+'</p>'+
      '<div class="cq-row">'+x.refs.map(ref).join('')+'</div><small>'+qLabel('Передача смысла. Ссылки ↗ требуют сети.','Баёни маъно. Барои пайвандҳои ↗ интернет лозим аст.')+'</small></details>'+
      '<button data-open="lib:basics_'+x.lesson+'">'+qLabel(...related[x.lesson])+' →</button>';
  }
  function page(){
    if(!enabled)return '';
    if(!data){
      if(failed)return '<button data-cq-retry>'+qLabel('Повторить загрузку','Боз бор кунед')+'</button>';
      read().catch(()=>{failed=true;}).finally(()=>{if(tab==='library'&&knowledgeGroup==='questions')render();});
      return '<p role="status">'+qLabel('Загрузка…','Боргирӣ…')+'</p>';
    }
    const x=data.items.find(y=>y.id===location.hash.split('/')[1]);
    return '<article class="cq-course">'+(release.preview?'<strong>'+qLabel('Закрытый предпросмотр · черновик','Пешнамоиши маҳдуд · пешнавис')+'</strong>':'')+
      (x?article(x):catalog())+'<p><small>'+qLabel('Общая справка. Личные религиозные решения обсудите со специалистом вашей традиции. За медицинской и правовой помощью обращайтесь к врачу и юристу.',
      'Маълумоти умумӣ. Масъалаи шахсии диниро бо мутахассиси суннати худ баррасӣ кунед. Барои кумаки тиббӣ ва ҳуқуқӣ ба духтур ва ҳуқуқшинос муроҷиат кунед.')+'</small></p></article>';
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='cq-term')term=e.target.value;
    else if(e.target.id==='cq-topic')topic=e.target.value;
    else return;
    document.getElementById('cq-results').innerHTML=results();
  });
  document.addEventListener('click',e=>{if(e.target.closest('[data-cq-retry]')){failed=false;render();}});
  return {entry,owns,page,register};
})();
