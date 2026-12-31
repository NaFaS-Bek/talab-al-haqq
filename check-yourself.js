// Loaded by the existing #check-yourself route only.
(() => {
'use strict';
const KEY='nfs_self_study_v1';
const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
const unique=a=>new Set(a).size===a.length;
const validId=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,60}$/.test(s);
const pair=x=>['ru','tg'].every(k=>typeof x?.[k]==='string'&&x[k].trim());
function validBank(b){
  if(b?.version!==1||!Array.isArray(b.topics)||!Array.isArray(b.questions)||!b.topics.length)return false;
  const topics=b.topics.map(t=>t.id);
  return unique(topics)&&unique(b.questions.map(q=>q.id))&&
    b.topics.every(t=>validId(t.id)&&pair(t.name)&&b.questions.some(q=>q.topic===t.id&&q.level===1))&&
    b.questions.every(q=>validId(q.id)&&topics.includes(q.topic)&&[1,2,3].includes(q.level)&&
      pair(q.prompt)&&pair(q.explanation)&&q.status==='editorial'&&
      Array.isArray(q.options)&&[3,4].includes(q.options.length)&&unique(q.options.map(o=>o.id))&&
      q.options.every(o=>validId(o.id)&&pair(o.label))&&['ru','tg'].every(l=>unique(q.options.map(o=>o.label[l].trim())))&&
      Array.isArray(q.accepted)&&q.accepted.length&&q.accepted.length<q.options.length&&unique(q.accepted)&&
      q.accepted.every(id=>q.options.some(o=>o.id===id))&&Array.isArray(q.sources)&&q.sources.length&&
      q.sources.every(s=>typeof s.key==='string'&&s.key&&/^https:\/\/(quran\.com|d1\.islamhouse\.com)\//.test(s.url))&&
      (q.tradition==='quran-text'?/^\d+:\d+$/.test(q.material?.verse)&&q.sources[0].key===q.material.verse:
       q.tradition==='arabic-reading'&&pair(q.material)&&['ru','tg'].every(l=>/^arabic-reading-signs(-tg)?\.html#[a-z]+$/.test(q.material[l]))));
}
function shuffle(items){
  const copy=items.slice();
  for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
  return copy;
}
function restore(b,raw,day){
  const all=b.topics.map(t=>t.id);
  const state={version:1,topics:{},items:{},chosen:all,week:0,turn:0,current:null,review:null};
  const r=raw?.version===1?raw:{};
  const validDay=n=>Number.isInteger(n)&&n>0&&n<=day;
  const chosen=all.filter(id=>Array.isArray(r.chosen)&&r.chosen.includes(id));
  if(chosen.length)state.chosen=chosen;
  if(validDay(r.week))state.week=r.week;
  if(Number.isInteger(r.turn)&&r.turn>=0&&r.turn<all.length)state.turn=r.turn;
  for(const id of all){
    const t=r.topics?.[id];
    state.topics[id]={level:[1,2,3].includes(t?.level)?t.level:1,run:[0,1,2].includes(t?.run)?t.run:0};
  }
  for(const q of b.questions){
    const v=r.items?.[q.id];
    if(validDay(v?.last))state.items[q.id]={last:v.last,hard:v.hard===true,due:v.due===v.last+3?v.due:0};
  }
  const c=r.current,q=b.questions.find(x=>x.id===c?.id&&state.chosen.includes(x.topic));
  if(q&&Array.isArray(c.order)&&c.order.length===q.options.length&&unique(c.order)&&q.options.every(o=>c.order.includes(o.id))){
    const answer=state.items[q.id]&&(c.answer==='?'||c.order.includes(c.answer))?c.answer:null;
    state.current={id:q.id,order:c.order,answer};
    if(Array.isArray(r.review))state.review=[...new Set(r.review)].filter(id=>id!==q.id&&state.items[id]&&b.questions.some(x=>x.id===id&&state.chosen.includes(x.topic))).slice(0,6);
  }
  return state;
}
function respond(s,q,id,day){
  if(s.current?.id!==q.id||s.current.answer!==null||!(id==='?'||q.options.some(o=>o.id===id)))return;
  const ok=q.accepted.includes(id), t=s.topics[q.topic], old=s.items[q.id];
  s.current.answer=id;
  s.items[q.id]={last:day,due:ok?0:day+3,hard:!ok||!!old?.hard};
  if(!s.week)s.week=day;
  if(!ok){t.level=Math.max(1,t.level-1);t.run=0}
  else if(q.level===t.level&&++t.run===3){t.level=Math.min(3,t.level+1);t.run=0}
}
function reviewList(b,s,day){
  return shuffle(b.questions.filter(q=>s.chosen.includes(q.topic)&&s.items[q.id]&&s.items[q.id].due<=day))
    .sort((a,b)=>Number(s.items[b.id].hard)-Number(s.items[a.id].hard)||s.items[a.id].last-s.items[b.id].last)
    .slice(0,6).map(q=>q.id);
}
function advance(b,s,day){
  const prev=s.current?.id;
  let next;
  if(s.review!==null){
    const id=s.review.shift();
    next=b.questions.find(q=>q.id===id);
    if(!next){s.review=null;s.week=day}
  }else{
    const eligible=b.questions.filter(q=>s.chosen.includes(q.topic)&&(!s.items[q.id]||(s.items[q.id].due>0&&s.items[q.id].due<=day)));
    const due=eligible.filter(q=>s.items[q.id]?.due).sort((a,b)=>s.items[a.id].due-s.items[b.id].due);
    next=due[0];
    for(let i=0;!next&&i<s.chosen.length;i++){
      const topic=s.chosen[(s.turn+i)%s.chosen.length], level=s.topics[topic].level;
      const pool=shuffle(eligible.filter(q=>q.topic===topic&&q.level<=level&&q.id!==prev));
      next=pool.sort((a,b)=>Number(!!s.items[a.id])-Number(!!s.items[b.id])||b.level-a.level||((s.items[a.id]?.last||0)-(s.items[b.id]?.last||0)))[0];
    }
    if(next)s.turn=(s.chosen.indexOf(next.topic)+1)%s.chosen.length;
  }
  s.current=next?{id:next.id,order:shuffle(next.options.map(o=>o.id)),answer:null}:null;
}
const L=(ru,tg)=>qLabel(ru,tg);
const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const txt=o=>esc(L(o.ru,o.tg)).replace(/[\u0600-\u06ff]+/g,x=>'<bdi lang="ar" dir="rtl">'+x+'</bdi>');
let bank,request,state,storageError=false;
async function load(){
  const response=await fetch('./data/check-yourself.json');
  if(!response.ok)throw Error('bank');
  const data=await response.json();
  if(!validBank(data))throw Error('schema');
  let raw;
  try{raw=JSON.parse(localStorage.getItem(KEY))}catch{storageError=true}
  state=restore(data,raw,today());bank=data;
}
function save(reset=false){
  try{
    if(reset)localStorage.removeItem(KEY);
    else localStorage.setItem(KEY,JSON.stringify(state));
    storageError=false;
  }catch{storageError=true}
}
const action=(id,title,cls='')=>`<button class="sq-btn ${cls}" data-sq="${id}" type="button">${title}</button>`;
class SelfStudy extends HTMLElement{
  connectedCallback(){
    this.addEventListener('click',this.handle);
    this.addEventListener('change',this.select);
    this.init();
  }
  disconnectedCallback(){
    this.removeEventListener('click',this.handle);
    this.removeEventListener('change',this.select);
  }
  async init(){
    if(!bank){
      this.innerHTML='<p role="status">'+L('Загружаем вопросы…','Саволҳо бор мешаванд…')+'</p>';
      try{await (request??=load())}catch{
        if(this.isConnected)this.innerHTML='<p role="status">'+L('Вопросы недоступны. Проверьте офлайн-копию или подключение.','Саволҳо дастрас нестанд. Нусхаи офлайн ё пайвастро санҷед.')+'</p>'+action('retry',L('Повторить','Аз нав'));
        return;
      }
    }
    if(this.isConnected)this.draw();
  }
  select(e){
    if(!e.target.matches('[data-sq-topic]'))return;
    state.chosen=[...this.querySelectorAll('[data-sq-topic]:checked')].map(x=>x.value);
    this.querySelector('[data-quiz-start]').disabled=!state.chosen.length;
    this.querySelector('[data-sq=review]').disabled=!reviewList(bank,state,today()).length;
    if(state.chosen.length)save();
    this.warning();
  }
  warning(){
    this.querySelector('.sq-warning').textContent=storageError?L('Не удалось прочитать или сохранить данные. После перезагрузки проверьте прогресс.',
      'Хондан ё сабти маълумот имкон надошт. Пас аз боркунии дубора пешрафтро санҷед.'):'';
  }
  handle(e){
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    const cmd=b.dataset.sq;
    if(cmd==='retry'){request=null;this.init();return}
    if(!bank)return;
    let message='';
    if(b.dataset.answer){
      if(!state.current||state.current.answer!==null)return;
      respond(state,bank.questions.find(q=>q.id===state.current.id),b.dataset.answer,today());
    }else if(cmd==='reset'){
      if(!window.confirm(L('Удалить только историю и настройки раздела «Проверь себя» на этом устройстве?',
        'Танҳо таърих ва танзимоти бахши «Худро бисанҷ» дар ин дастгоҳ пок шаванд?')))return;
      state=restore(bank,null,today());save(true);
      this.draw(true,L('Вопросы снова доступны с начала.','Саволҳоро аз аввал дида метавонед.'));return;
    }else if(cmd==='topics'){
      state.current=null;state.review=null;
    }else if(['start','next','review'].includes(cmd)){
      if(!state.chosen.length)return;
      if(cmd==='review')state.review=reviewList(bank,state,today());
      const weekly=state.review!==null;
      advance(bank,state,today());
      if(!state.current)message=weekly?L('Обзор завершён. Спасибо за внимание к материалу.','Такрор анҷом ёфт. Барои диққататон сипос.'):
        L('На сегодня можно сделать паузу. Трудные вопросы вернутся через три дня, а пройденные доступны в обзоре.','Имрӯз метавонед дам гиред. Саволҳои душвор пас аз се рӯз бармегарданд ва саволҳои гузашта дар бахши такрор дастрасанд.');
    }else return;
    save();this.draw(true,message);
  }
  draw(focus=false,message=''){
    const s=state;
    this.innerHTML='<style>'+styles+'</style><div class="sq-warning" role="status"></div>'+
      (message?'<p role="status">'+message+'</p>':'')+(s.current?this.question():this.menu());
    this.warning();
    if(focus)this.querySelector('[tabindex="-1"]')?.focus();
  }
  menu(){
    const day=today(), count=reviewList(bank,state,day).length;
    const due=Object.values(state.items).filter(v=>v.due&&v.due<=day).length;
    return `<section data-section-slot="1">
      <h2 tabindex="-1">${L('Что хотите освежить?','Чиро ба ёд овардан мехоҳед?')}</h2>
      <p>${L('Выберите одну или несколько тем. Для каждой свой темп.','Як ё чанд мавзӯъро интихоб кунед. Ҳар мавзӯъ суръати худро дорад.')}</p>
      <div class="sq-topics">${bank.topics.map(t=>`<label><input data-sq-topic type="checkbox" value="${t.id}" ${state.chosen.includes(t.id)?'checked':''}><span>${txt(t.name)}</span></label>`).join('')}</div>
    </section>
    <section data-section-slot="2">
      <button type="button" class="sq-btn sq-primary" data-quiz-start data-sq="start" ${state.chosen.length?'':'disabled'}>${L('Начать','Оғоз кардан')} →</button>
      <p>${L('По одному вопросу с пояснениями и ссылками. Если не помните ответ, нажмите «Пока не знаю», чтобы увидеть разбор.','Саволҳо бо шарҳу пайвандҳо як-як меоянд. Агар ҷавобро дар хотир надоред, «Ҳоло намедонам»-ро пахш кунед ва шарҳро бинед.')}</p>
    </section>
    <section data-section-slot="3" class="sq-review">
      <h3>${L('Еженедельный обзор','Такрори ҳафтаина')}</h3>
      <p>${count&&day>=state.week+7?L('Прошла неделя. Хотите вспомнить изученное?','Як ҳафта гузашт. Мехоҳед маводи хондаро ба ёд оред?'):
        L('По желанию можно повторить до шести вопросов выбранных тем. Начнём с тех, которые вызвали затруднения.','Агар хоҳед, то шаш саволи мавзӯъҳои интихобшударо такрор кунед. Аз саволҳои душвор оғоз мекунем.')}</p>
      ${action('review',L('Повторить изученное','Такрори маводи гузашта')).replace('<button','<button '+(count?'':'disabled'))}
      <p>${due?L('Есть вопросы для повторения. Выберите их темы и нажмите «Начать».','Саволҳо барои такрор ҳастанд. Мавзӯъҳояшонро интихоб карда, «Оғоз кардан»-ро пахш кунед.'):
      L('К трудным вопросам вернёмся через три дня.','Ба саволҳои душвор пас аз се рӯз бармегардем.')}</p>
    </section>
    <p>${L('История хранится только в этом браузере. Вопросы проверены редакцией. Независимая экспертиза ещё предстоит.',
      'Таърих танҳо дар ҳамин браузер мемонад. Саволҳоро ҳайати таҳририя санҷидааст. Санҷиши мустақил ҳанӯз дар пеш аст.')}</p>
    ${action('reset',L('Сбросить данные раздела','Пок кардани маълумоти бахш'))}`;
  }
  question(){
    const s=state.current,q=bank.questions.find(x=>x.id===s.id), answered=s.answer!==null;
    const correct=id=>q.accepted.includes(id);
    const feedback=s.answer==='?'?L('Давайте разберём вместе.','Биёед якҷо дида бароем.'):correct(s.answer)?
      L('Верно. Можно прочитать пояснение.','Дуруст. Метавонед шарҳро хонед.'):
      L('Хороший повод освежить материал.','Фурсати хубест, ки мавзӯъро ба ёд орем.');
    const option=id=>txt(q.options.find(o=>o.id===id).label);
    const verse=q.material.verse;
    return `<div class="sq-bar"><strong>${txt(bank.topics.find(t=>t.id===q.topic).name)}</strong>
      ${action('topics',L('К темам','Ба мавзӯъҳо'))}</div>
      <h2 ${answered?'':'tabindex="-1"'}>${txt(q.prompt)}</h2>
      <div class="sq-options">${s.order.map(id=>{
        const good=answered&&correct(id);
        return `<button type="button" data-answer="${id}" class="sq-btn ${good?'sq-good':''}" ${answered?'disabled':''}>
          ${option(id)}${good?' ✓ '+L('Верно','Дуруст'):''}${id===s.answer?' · '+L('Ваш выбор','Интихоби шумо'):''}</button>`;
      }).join('')}
      ${answered?'':'<button type="button" data-answer="?" class="sq-btn">'+L('Пока не знаю','Ҳоло намедонам')+'</button>'}</div>
      ${answered?`<div class="sq-feedback"><p tabindex="-1">${feedback} <strong>${L('Подходящий ответ','Ҷавоби мувофиқ')} — ${q.accepted.map(option).join(' · ')}</strong></p>
      <details><summary>${L('Узнать подробнее','Бештар донистан')}</summary>
        <p>${txt(q.explanation)}</p>
        <p>${verse?L('По тексту Корана. Пояснение редакции.','Аз рӯйи матни Қуръон. Шарҳи ҳайати таҳририя.'):L('Учебный пример из урока арабского письма.','Намунаи таълимӣ аз дарси хатти арабӣ.')}</p>
        ${verse?`<button type="button" class="sq-btn" data-q-open-saved="${verse}">${L('Открыть аят на сайте','Кушодани оят дар сомона')} ${verse}</button>`:
        `<a href="${esc(L(q.material.ru,q.material.tg))}">${L('Урок арабского письма','Дарси хатти арабӣ')}</a>`}
        <p>${L('Источники в интернете','Манбаъҳо дар интернет')} · ${q.sources.map(x=>`<a target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">${verse?L('Коран ','Қуръон '):''}${esc(x.key)} ↗</a>`).join(' · ')}</p>
      </details>
      ${action('next',state.review?.length===0?L('Завершить обзор','Анҷоми такрор'):L('Следующий вопрос','Саволи навбатӣ'),'sq-primary')}</div>`:''}`;
  }
}
const styles=`
talab-quiz{display:block;min-width:0}
talab-quiz :is(p,label,button,summary,h2){overflow-wrap:anywhere}
talab-quiz :is(h2,h3){margin:12px 0}
talab-quiz p{line-height:1.6;color:var(--muted)}
talab-quiz p strong{color:var(--fg)}
talab-quiz .sq-topics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:10px;margin-bottom:16px}
talab-quiz .sq-btn,talab-quiz label{border-radius:14px;border:1px solid var(--border);background:var(--panel);color:var(--fg);font:inherit;text-align:start;padding:13px 15px;max-width:100%;min-height:48px;cursor:pointer}
talab-quiz label,.sq-bar{display:flex;align-items:center;gap:12px}
talab-quiz input{width:20px;height:20px;flex:none;accent-color:var(--gold);margin:0}
talab-quiz label:has(:checked){background:var(--panel2);border-color:var(--gold)}
talab-quiz .sq-primary{background:var(--gold);color:var(--bg);font-weight:bold;text-align:center}
talab-quiz .sq-options{display:grid;gap:9px}
talab-quiz .sq-btn:disabled{cursor:default;opacity:1}
talab-quiz .sq-btn[data-sq]:disabled{background:var(--panel);color:var(--muted);border-style:dashed}
talab-quiz .sq-good{color:#c3ffdc;background:#134631;border-color:#76d4a0}
body.light talab-quiz .sq-good{color:#114c32;background:#deffea;border-color:#24704b}
talab-quiz .sq-bar{justify-content:space-between;flex-wrap:wrap;color:var(--gold)}
talab-quiz .sq-review{margin:18px 0;border-block:1px solid var(--border);padding-block:6px}
talab-quiz summary{min-height:46px;color:var(--gold);cursor:pointer;padding:9px 0}
talab-quiz details{margin-bottom:12px}
talab-quiz bdi{font:1.55em Amiri,serif}
talab-quiz :focus-visible,talab-quiz label:focus-within{outline:3px solid var(--gold);outline-offset:2px}
talab-quiz :is(button,input,summary,[tabindex]){scroll-margin-block:110px}
@media(hover:hover){talab-quiz .sq-btn:enabled:hover,talab-quiz label:hover{box-shadow:inset 0 0 0 1px currentColor}}
@media(prefers-reduced-motion:no-preference){
  talab-quiz .sq-btn,talab-quiz label{transition:border-color .14s,box-shadow .14s}
  talab-quiz .sq-feedback .sq-primary{animation:sq-arrive .15s ease-out}
  @keyframes sq-arrive{from{transform:translateY(3px)}}
}
`;
if(!customElements.get('talab-quiz'))customElements.define('talab-quiz',SelfStudy);
window.TalabFutureSections??=Object.create(null);
window.TalabFutureSections['check-yourself']=()=>'<talab-quiz></talab-quiz>';
})();
