// Local data and pure calculations. No remote lookups or device timezone assumptions.
(() => {
'use strict';
const DAY = 86400000, MIN = 60000, rad = Math.PI / 180;
const mod = (x,n) => (x%n+n)%n;
const sin = x => Math.sin(x*rad), cos = x => Math.cos(x*rad);
const atan2 = (y,x) => Math.atan2(y,x)/rad;
const kaaba = [21.422500,39.826111];
function bearing(lat,lon) {
  const [k,l] = kaaba, d=l-lon;
  return mod(atan2(sin(d)*cos(k),cos(lat)*sin(k)-sin(lat)*cos(k)*cos(d)),360);
}
// City centres & IANA zones from GeoNames cities15000 (CC BY 4.0).
const tj='Asia/Dushanbe', ms='Europe/Moscow', ur='Asia/Yekaterinburg';
const localTJ='https://shuroiulamo.tj/tj/namaz';
const cities=[
  [524901,'Москва','Маскав',55.75204,37.61781,ms,'https://www.mihrab.ru/'],
  [498817,'Санкт-Петербург','Санкт-Петербург',59.93863,30.31413,ms,'https://dum-spb.ru/services/prayertime'],
  [551487,'Казань','Қазон',55.78874,49.12214,ms,'https://dumrt.ru/'],
  [479561,'Уфа','Уфа',54.74306,55.96779,ur,'https://dumrb.com/namaz'],
  [532096,'Махачкала','Махачқалъа',42.97782,47.50027,ms,'https://muftiyatrd.ru/vremya-namaza'],
  [1486209,'Екатеринбург','Екатеринбург',56.85733,60.61529,ur,'https://rdums.ru/vremena_namaza/'],
  [1496747,'Новосибирск','Новосибирск',55.02259,82.93175,'Asia/Novosibirsk','https://www.54islam.ru/'],
  [1221874,'Душанбе','Душанбе',38.53575,68.77905,tj,localTJ],
  [1514879,'Худжанд','Хуҷанд',40.28256,69.62216,tj,localTJ],
  [1220747,'Бохтар','Бохтар',37.83654,68.77762,tj,localTJ],
  [1221194,'Куляб','Кӯлоб',37.91459,69.78454,tj,localTJ]
].map(([id,ru,tg,lat,lon,zone,url])=>({id,ru,tg,lat,lon,zone,url,country:zone===tj?'TJ':'RU'}));

const zones=new Map();
function parts(ts,zone){
  if(!zones.has(zone))zones.set(zone,new Intl.DateTimeFormat('en-GB',{
    timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',
    minute:'2-digit',second:'2-digit',hourCycle:'h23',numberingSystem:'latn'
  }));
  const p=Object.fromEntries(zones.get(zone).formatToParts(ts).map(x=>[x.type,+x.value]));
  return {day:Date.UTC(p.year,p.month-1,p.day),hour:p.hour,minute:p.minute,second:p.second};
}
const pad=x=>String(x).padStart(2,'0');
function clock(ts,c){
  const p=parts(ts,c.zone);
  return pad(p.hour)+':'+pad(p.minute);
}
// day encodes a civil date as UTC midnight, not the instant of local midnight.
// Iteratively evaluate declination and equation of time at each event (USNO).
function solar(day,c,side,height){
  let h=12-c.lon/15;
  for(let i=0;i<4;i++){
    const d=day/DAY-10957.5+h/24;
    const g=357.529+.98560028*d, q=280.459+.98564736*d;
    const L=q+1.915*sin(g)+.020*sin(2*g), e=23.439-.00000036*d;
    const dec=Math.asin(sin(e)*sin(L))/rad;
    const eq=mod(q-atan2(cos(e)*sin(L),cos(L))+180,360)-180;
    h=12-(c.lon+eq)/15;
    if(side){
      const alt=typeof height==='function'?height(dec):height;
      const x=(sin(alt)-sin(c.lat)*sin(dec))/(cos(c.lat)*cos(dec));
      if(Math.abs(x)>1)return NaN;
      h+=side*Math.acos(x)/rad/15;
    }
  }
  return day+h*3600000;
}
function schedule(day,c,factor){
  const rise=solar(day,c,-1,-.833), set=solar(day,c,1,-.833);
  const dawn=solar(day,c,-1,-18), dusk=solar(day,c,1,-17);
  const earliest=rise-(rise-solar(day-DAY,c,1,-.833))*18/60;
  const latest=set+(solar(day+DAY,c,-1,-.833)-set)*17/60;
  const early=!Number.isFinite(dawn)||dawn<earliest, late=!Number.isFinite(dusk)||dusk>latest;
  const times=[early?earliest:dawn,rise,solar(day,c,0),solar(day,c,1,
    dec=>atan2(1,factor+Math.tan(Math.abs(c.lat-dec)*rad))),set,late?latest:dusk]
    .map(t=>Math.round(t/MIN)*MIN);
  if(!times.every((t,i)=>Number.isFinite(t)&&(!i||t>times[i-1])))throw Error('solar');
  return {day,times,early,late};
}
// Only dated, independently checked local rows. Never extrapolate, repeat by year,
// or fill missing prayers with the calculation. Dushanbe intervals do not give a sunrise.
const officialRows={"1221874":{"2026-12-01":["05:51",null,"12:40","15:21","17:16","18:46"],"2026-12-02":["05:52",null,"12:40","15:20","17:15","18:45"],"2026-12-03":["05:52",null,"12:40","15:20","17:15","18:45"],"2026-12-04":["05:53",null,"12:40","15:19","17:15","18:45"],"2026-12-05":["05:53",null,"12:40","15:19","17:15","18:45"],"2026-12-06":["05:54",null,"12:40","15:18","17:15","18:45"],"2026-12-07":["05:54",null,"12:40","15:18","17:15","18:45"],"2026-12-08":["05:55",null,"12:40","15:17","17:15","18:45"],"2026-12-09":["05:55",null,"12:40","15:17","17:15","18:45"],"2026-12-10":["05:56",null,"12:40","15:17","17:14","18:44"],"2026-12-11":["05:56",null,"12:40","15:17","17:14","18:44"],"2026-12-12":["05:57",null,"12:40","15:17","17:15","18:45"],"2026-12-13":["05:57",null,"12:40","15:17","17:15","18:45"],"2026-12-14":["05:58",null,"12:40","15:17","17:15","18:45"],"2026-12-15":["05:58",null,"12:40","15:17","17:15","18:45"],"2026-12-16":["05:59",null,"12:40","15:17","17:15","18:45"],"2026-12-17":["05:59",null,"12:40","15:17","17:15","18:45"],"2026-12-18":["06:00",null,"12:40","15:18","17:15","18:45"],"2026-12-19":["06:00",null,"12:40","15:18","17:16","18:46"],"2026-12-20":["06:01",null,"12:40","15:18","17:16","18:46"],"2026-12-21":["06:01",null,"12:40","15:18","17:16","18:46"],"2026-12-22":["06:02",null,"12:40","15:19","17:17","18:47"],"2026-12-23":["06:02",null,"12:40","15:19","17:17","18:47"],"2026-12-24":["06:03",null,"12:40","15:19","17:17","18:47"],"2026-12-25":["06:03",null,"12:40","15:20","17:18","18:48"],"2026-12-26":["06:04",null,"12:40","15:20","17:18","18:48"],"2026-12-27":["06:04",null,"12:40","15:21","17:19","18:49"],"2026-12-28":["06:05",null,"12:40","15:21","17:19","18:49"],"2026-12-29":["06:05",null,"12:40","15:22","17:20","18:50"],"2026-12-30":["06:06",null,"12:40","15:23","17:20","18:50"],"2026-12-31":["06:06",null,"12:40","15:24","17:21","18:51"]},"524901":{"2026-12-30":["06:39","08:54","12:37","13:51","16:10","18:03"]}};
function localInstant(day,c,hhmm){
  if(!hhmm)return null;
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm))return null;
  const [h,m]=hhmm.split(':').map(Number), target=day+(h*60+m)*MIN;
  let stamp=target;
  for(let i=0;i<4;i++){
    const p=parts(stamp,c.zone), local=p.day+(p.hour*60+p.minute)*MIN;
    if(local===target)return stamp;
    stamp+=target-local;
  }
  return null;
}
function officialSchedule(day,c){
  const k=new Date(day).toISOString().slice(0,10), row=officialRows[c.id]?.[k];
  if(!Array.isArray(row)||row.length!==6)return null;
  const times=row.map(t=>localInstant(day,c,t));
  const known=times.filter(t=>t!==null);
  if([0,2,3,4,5].some(i=>times[i]===null)||!known.every((t,i)=>!i||t>known[i-1]))return null;
  return {day,times,official:true,early:false,late:false};
}
function scheduleFor(day,c,factor,mode){return mode==='calc'?schedule(day,c,factor):officialSchedule(day,c)}
function nextKnown(day,c,factor,mode,now){
 const current=scheduleFor(day,c,factor,mode);
 if(!current)return null;
 const nextDay=scheduleFor(day+DAY,c,factor,mode);
 const days=nextDay?[current,nextDay]:[current];
 try{return upcoming(days,now)}catch{return null}
}
function upcoming(days,now){
  for(const s of days)for(const i of [0,2,3,4,5])if(s.times[i]!==null&&s.times[i]>now)return {s,i,ts:s.times[i]};
  throw Error('range');
}
let lunar;
function hijri(day){
  try{ return civil(day) }catch{ return null }
}
function civil(day){
  if(!lunar)lunar=new Intl.DateTimeFormat('en',{calendar:'islamic-civil',timeZone:'UTC',
    year:'numeric',month:'numeric',day:'numeric',numberingSystem:'latn'});
  if(lunar.resolvedOptions().calendar!=='islamic-civil')return null;
  const p=Object.fromEntries(lunar.formatToParts(day).map(x=>[x.type,+x.value]));
  return {y:p.year,m:p.month,d:p.day};
}
const T=(ru,tg)=>qLabel(ru,tg);
const months=()=>T('январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь',
  'январ феврал март апрел май июн июл август сентябр октябр ноябр декабр').split(' ');
const lunarNames=()=>T('Мухаррам|Сафар|Раби аль-авваль|Раби ас-сани|Джумада аль-уля|Джумада ас-сания|Раджаб|Шаабан|Рамадан|Шавваль|Зуль-када|Зуль-хиджа',
  'Муҳаррам|Сафар|Рабиулаввал|Рабиуссонӣ|Ҷумодалуло|Ҷумодуссонӣ|Раҷаб|Шаъбон|Рамазон|Шаввол|Зулқаъда|Зулҳиҷҷа').split('|');
const lunarDate=p=>p?p.d+' '+lunarNames()[p.m-1]+' '+p.y:T('Дата по хиджре недоступна','Санаи ҳиҷрӣ дастрас нест');
const date=d=>{const x=new Date(d);return [pad(x.getUTCDate()),pad(x.getUTCMonth()+1),x.getUTCFullYear()].join('.')};
const monthOf=d=>Date.UTC(new Date(d).getUTCFullYear(),new Date(d).getUTCMonth(),1);
const monthStep=(d,n)=>Date.UTC(new Date(d).getUTCFullYear(),new Date(d).getUTCMonth()+n,1);
const link=(url,title)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+' ↗</a>';
const verse=id=>link('https://quran.com/'+id.replace(':','/'),T('Коран ','Қуръон ')+id);
const hadith=id=>link('https://sunnah.com/bukhari:'+id,T('Сахих аль-Бухари № ','Саҳеҳи Бухорӣ № ')+id);
function occasions(){
  return [
    [9,1,T('Начало Рамадана','Оғози Рамазон'),
      T('Коран связывает Рамадан с ниспосланием Писания и постом. В аяте также говорится об облегчении для больных и путников. В суннитском сборнике аль-Бухари начало и конец поста связаны с наблюдением месяца.',
        'Дар Қуръон Рамазон моҳи нузули Қуръон ва рӯзадорӣ аст. Оят барои беморон ва мусофирон сабукӣ зикр мекунад. Дар маҷмӯаи аҳли суннат «Саҳеҳи Бухорӣ» оғоз ва анҷоми рӯза бо дидани ҳилол пайванд дорад.'),[verse('2:185'),hadith(1909)]],
    [10,1,T('Ид аль-Фитр · Ураза-байрам','Иди Фитр · Иди Рамазон'),
      T('Первый день шавваля завершает месяц поста. В передаче Абу Саида у аль-Бухари описано, как Пророк ﷺ начинал праздничную встречу с молитвы, затем обращался к собравшимся.',
        'Бо рӯзи аввали Шаввол моҳи рӯзадорӣ ба поён мерасад. Дар ривояти Абӯсаид дар «Саҳеҳи Бухорӣ» Паёмбар ﷺ ҷамъомади идро бо намоз оғоз карда, сипас ба мардум сухан мегуфт.'),[hadith(956),link('https://saudipedia.com/en/eid-al-fitr-in-saudi-arabia','Saudipedia')]],
    [12,9,T('День Арафата','Рӯзи Арафа'),
      T('В девятый день зуль-хиджи паломники собираются на Арафате. В описании пути от Арафата Коран призывает помнить Аллаха у Заповедного места. Паломники следуют объявленному расписанию хаджа.',
        'Рӯзи нуҳуми Зулҳиҷҷа ҳоҷиён дар Арафот ҷамъ мешаванд. Қуръон ҳангоми бозгашт аз Арафот ба ёди Аллоҳ дар Машъарулҳаром даъват мекунад. Ҳоҷиён ба ҷадвали эълоншудаи ҳаҷ амал мекунанд.'),[verse('2:198'),link('https://saudipedia.com/en/hajj','Saudipedia')]],
    [12,10,T('Ид аль-Адха · Курбан-байрам','Иди Қурбон'),
      T('Праздник приходится на десятый день зуль-хиджи в дни хаджа. В рассказе о жертвоприношении Коран обращает внимание на богобоязненность человека. О праздничной молитве сообщает Абу Саид.',
        'Ид ба рӯзи даҳуми Зулҳиҷҷа дар айёми ҳаҷ рост меояд. Қуръон дар баёни қурбонӣ ба тақвои инсон таъкид мекунад. Абӯсаид дар бораи намози ид ривоят кардааст.'),[verse('22:37'),hadith(956),link('https://saudipedia.com/en/eid-al-adha-in-saudi-arabia','Saudipedia')]]
  ];
}
const labels=()=>T('Фаджр Восход Зухр Аср Магриб Иша','Бомдод Тулӯъ Пешин Аср Шом Хуфтан').split(' ');
const key='nfs_prayer_calendar_v1';
let city=cities[0],asr=1,failed=false,selected=null,anchor=null,mode='official';
try{
  const v=JSON.parse(localStorage.getItem(key));
  city=cities.find(c=>c.id===v?.id)||city;
  if(v?.asr===2)asr=2;
}catch{failed=true}
function save(){
  try{localStorage.setItem(key,JSON.stringify({id:city.id,asr}));failed=false}
  catch{failed=true}
}
const option=(id,title,active)=>'<option value="'+id+'"'+(active?' selected':'')+'>'+title+'</option>';
const button=(id,label,name=label)=>'<button type="button" data-pc="'+id+'" aria-label="'+name+'">'+label+'</button>';
const cityName=c=>T(c.ru,c.tg);
const degrees=a=>mod(Math.round(a*10),3600)/10+'°';
class PrayerCalendar extends HTMLElement{
  connectedCallback(){
    this.addEventListener('change',this.change);
    this.addEventListener('click',this.clickPC);
    document.addEventListener('visibilitychange',this.resume);
    this.draw();
    this.timer=setInterval(()=>{if(!document.hidden)this.tick()},1000);
  }
  disconnectedCallback(){
    clearInterval(this.timer);
    this.stop();
    this.removeEventListener('change',this.change);
    this.removeEventListener('click',this.clickPC);
    document.removeEventListener('visibilitychange',this.resume);
  }
  resume=()=>{if(document.hidden)this.stop();else this.tick()};
  el(s){return this.querySelector(s)}
  change(e){
    const type=e.target.dataset.choice, val=e.target.value;
    if(!type)return;
    if(type==='country')city=cities.find(c=>c.country===val)||city;
    if(type==='city')city=cities.find(c=>c.id===+val)||city;
    if(type==='asr')asr=+val===2?2:1;
    if(type==='mode')mode=val==='calc'?'calc':'official';
    if(type==='country'||type==='city'){selected=anchor=null;mode='official';}
    save();this.draw();
    this.el('[data-choice='+type+']')?.focus({preventScroll:true});
  }
  clickPC(e){
    const action=e.target.closest('[data-pc]')?.dataset.pc;
    if(!action)return;
    if(action==='sensor'){if(this.active)this.stop();else this.start();return}
    if(action==='retry'){this.draw();return}
    const d=new Date(selected);
    if(action==='today')selected=this.today;
    else if(action==='prev'||action==='next'){
      const m=monthStep(selected,action==='next'?1:-1);
      selected=Math.min(m+(d.getUTCDate()-1)*DAY,monthStep(m,1)-DAY);
    }else if(action==='tomorrow')selected+=DAY;
    else if(action==='yesterday')selected-=DAY;
    else if(action.startsWith('day:'))selected=+action.slice(4);
    else return;
    if(selected<Date.UTC(2000,0,1)||selected>=Date.UTC(2100,0,1))selected=+d;
    this.showDay();
    this.el('[data-pc="'+action+'"]')?.focus({preventScroll:true});
  }
  draw(){
    this.stop();
    this.days=null;this.lastTick=0;
    this.innerHTML=`
      <div class="pc-picks">
        <label>${T('Страна','Кишвар')}<select data-choice="country">${option('RU',T('Россия','Русия'),city.country==='RU')}${option('TJ',T('Таджикистан','Тоҷикистон'),city.country==='TJ')}</select></label>
        <label>${T('Город','Шаҳр')}<select data-choice="city">${cities.filter(c=>c.country===city.country).map(c=>option(c.id,cityName(c),c===city)).join('')}</select></label>
        <label>${T('Источник времени','Манбаи вақт')}<select data-choice="mode">${option('official',T('Местное расписание','Ҷадвали маҳаллӣ'),mode==='official')}${option('calc',T('Расчётный ориентир (MWL)','Ҳисоби тахминӣ (MWL)'),mode==='calc')}</select></label>
        <label>${T('Аср · длина тени (только расчёт)','Аср · дарозии соя (танҳо ҳисоб)')}<select data-choice="asr" ${mode==='official'?'disabled':''}>${option(1,T('Одна длина','Як баробар'),asr===1)}${option(2,T('Две · ханафитский','Ду · ҳанафӣ'),asr===2)}</select></label>
      </div>
      ${failed?'<p role="status">'+T('Выбор может не сохраниться в браузере.','Интихоб дар браузер шояд сабт нашавад.')+'</p>':''}
      <p class="pc-note pc-mode-note" role="status">${mode==='calc'?T('Расчётный ориентир MWL, а не утверждённое расписание. Время может заметно отличаться; не используйте его без сверки с местной мечетью.','Ҳисоби тахминии MWL ҷадвали тасдиқшуда нест. Вақт метавонад хеле фарқ кунад; бе санҷиш бо масҷиди маҳаллӣ ба он такя накунед.'):T('Показываем только проверенные редакцией даты из местного источника. Если дата отсутствует, расчёт не подставляется автоматически.','Танҳо санаҳои аз манбаи маҳаллӣ санҷидашударо нишон медиҳем. Агар сана дастрас набошад, ҳисоб худкор иваз намешавад.')} ${link(city.url,T('Местный источник','Манбаи маҳаллӣ'))}</p>
      <div class="pc-live"></div>
      ${mode==='calc'&&city.id===1486209?'<p class="pc-note">'+T('Важно для Екатеринбурга. 30.12.2026 расчёт фаджра был на 55 минут раньше таблицы РДУМСО. Это пример расхождения, постоянной поправки нет.','Муҳим барои Екатеринбург. 30.12.2026 вақти ҳисобии бомдод аз ҷадвали идораи минтақавӣ 55 дақиқа пештар буд. Ин мисоли фарқият аст, ислоҳи доимӣ нест.')+'</p>':''}
      <div class="pc-pair">
        <section class="pc-box">
          <h2>${mode==='calc'?T('Расчётное расписание','Ҷадвали ҳисобӣ'):T('Местное расписание','Ҷадвали маҳаллӣ')}</h2>
          <div class="pc-day"></div>
          <details><summary>${T('Метод и источники','Усул ва манбаъҳо')}</summary>
           ${[1496747,498817,551487].includes(city.id)?'<p>'+T('Сверка только по архивному примеру. Запросите актуальную таблицу у местной организации.','Муқоиса танҳо аз рӯйи намунаи бойгонӣ аст. Ҷадвали ҷориро аз идораи маҳаллӣ пурсед.')+'</p>':''}
           <p>${cityName(city)} · ${city.zone} · ${city.lat}°, ${city.lon}°</p>
           <p>${T('MWL. Фаджр при 18° и иша при 17° ниже горизонта. Восход и закат при −0,833°. Зухр по солнечному полудню, магриб по закату. Округление до минуты, без поправок мечетей и высоты местности.',
             'MWL. Бомдод дар 18° ва хуфтан дар 17° поёнтар аз уфуқ. Тулӯъ ва ғуруб дар −0,833°. Пешин дар нисфирӯзии офтобӣ, шом ҳангоми ғуруб. Вақт то дақиқа яклухт шудааст. Баландии маҳал ва ислоҳи масҷид ба ҳисоб гирифта нашудаанд.')}</p>
           <p>${T('К полуденной тени прибавляется одна высота предмета (распространённый шафиитский, маликитский и ханбалитский расчёт) или две (ханафитский расчёт). Выбор меняет только аср.',
             'Ба сояи нисфирӯзӣ як баробари баландии ҷисм (ҳисоби маъмули шофеӣ, моликӣ ва ҳанбалӣ) ё ду баробари он (ҳисоби ҳанафӣ) илова мешавад. Танҳо вақти аср тағйир меёбад.')}</p>
           <p>${T('В короткие ночи утренний и вечерний промежутки ограничены долями ночи 18/60 и 17/60. Это один из способов оценки. В режиме местного расписания показываются только датированные проверенные строки, без объединения с расчётом MWL.',
             'Дар шабҳои кӯтоҳ фосилаи субҳ то 18/60 ва фосилаи шом то 17/60 ҳиссаи шаб маҳдуд мешавад. Ин яке аз усулҳои тахмин аст. Дар реҷаи ҷадвали маҳаллӣ танҳо сатрҳои санаи санҷидашуда нишон дода мешаванд, бе омезиш бо ҳисоби MWL.')}</p>
           ${link('https://praytimes.org/docs/methods','MWL')} · ${link('https://praytimes.org/docs/calculation','PrayTimes')} ·
           ${link('https://www.geonames.org/'+city.id+'/','GeoNames')} (${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')})
          </details>
        </section>
        <section class="pc-box pc-q">
          <h2>${T('Направление Киблы','Самти қибла')}</h2>
          ${this.compass()}
        </section>
      </div>
      <div class="pc-pair pc-bottom">
        <section class="pc-box pc-month"></section>
        <section class="pc-box pc-events"></section>
      </div>`;
    try{
      const now=Date.now();
      this.today=parts(now,city.zone).day;
      if(!(this.today>=Date.UTC(2000,0,1)&&this.today<Date.UTC(2100,0,1)))throw Error();
      if(selected===null||selected===anchor)selected=this.today;
      anchor=this.today;
      this.days=true;
      this.next=nextKnown(this.today,city,asr,mode,now);
      this.el('.pc-live').innerHTML=`<svg aria-hidden="true" viewBox="0 0 180 106" width="180" height="106"><g stroke="currentColor" fill="none"><path d="M0 104H180M12 104V60Q12 48 30 40Q48 48 48 60V104M48 104V48Q48 28 90 12Q132 28 132 48V104M132 104V60Q132 48 150 40Q168 48 168 60V104M90 12V3M30 40V31M150 40V31M48 51H132M12 63H48M132 63H168M69 104V80Q69 69 90 59Q111 69 111 80V104M22 104V83L30 75L38 83V104M142 104V83L150 75L158 83V104"/></g></svg><div><span>${mode==='calc'?T('Ближайший намаз · расчёт','Намози навбатӣ · ҳисобӣ'):T('Ближайший намаз · местное время','Намози навбатӣ · вақти маҳаллӣ')}</span>
        <strong class="pc-next"></strong><span class="pc-local"></span></div>
        <div class="pc-countdown" hidden><span>${T('Осталось','Вақти боқимонда')}</span><strong role="timer" aria-live="off"></strong></div>`;
      this.showDay();this.tick();
    }catch{
      this.days=null;
      this.el('.pc-live').innerHTML=T('Расчёт недоступен. Проверьте часы и поддержку часового пояса.','Ҳисоб дастрас нест. Соат ва минтақаи вақтро санҷед.')+button('retry',T('Повторить','Такрор'));
      this.el('.pc-day').textContent=T('Уточните время в мечети.','Вақтро аз масҷид пурсед.');
      this.el('.pc-bottom').hidden=true;
    }
  }
  tick(){
    if(!this.days)return;
    const now=Date.now(), p=parts(now,city.zone);
    if(p.day!==this.today){this.draw();return}
    if(!this.next||this.next.ts<=now||now<this.lastTick){
      this.next=nextKnown(this.today,city,asr,mode,now);
      this.querySelectorAll('.pc-time').forEach((row,i)=>row.classList.toggle('pc-soon',
        !!this.next&&selected===this.next.s.day&&i===this.next.i));
    }
    this.lastTick=now;
    this.el('.pc-local').textContent=cityName(city)+' · '+date(this.today)+' · '+clock(now,city)+':'+pad(p.second);
    this.el('.pc-countdown').hidden=!this.next;
    if(!this.next){
      this.el('.pc-next').textContent=T('Нет подтверждённого времени','Вақти тасдиқшуда дастрас нест');
      this.el('[role=timer]').textContent='';
      return;
    }
    const {ts,i,s}=this.next, delta=Math.ceil((ts-now)/1000);
    const title=labels()[i]+' · '+clock(ts,city)+(parts(ts,city.zone).day!==this.today?T(' завтра',' пагоҳ'):'')+
      ((i===0&&s.early)||(i===5&&s.late)?T(' (оценка)',' (тахмин)'):'');
    if(this.el('.pc-next').textContent!==title)this.el('.pc-next').textContent=title;
    this.el('[role=timer]').textContent=[Math.floor(delta/3600),Math.floor(delta/60)%60,delta%60].map(pad).join(':');
  }
  showDay(){
    const s=scheduleFor(selected,city,asr,mode), titles=labels();
    const row=i=>{
      const at=s?.times[i]??null,off=at===null?0:parts(at,city.zone).day-selected;
      return `<div class="pc-time ${at!==null&&at===this.next?.ts?'pc-soon':''} ${i===1?'pc-sun':''}"><span>${titles[i]}${i===1?T(' · не намаз',' · намоз нест'):''}</span>
        <b>${at===null?'—':clock(at,city)}${off>0?' (+1)':off<0?' (−1)':''}</b></div>`;
    };
    this.el('.pc-day').innerHTML=`<div class="pc-bar">${button('yesterday','‹',T('Предыдущий день','Рӯзи гузашта'))}
      <b aria-live="polite">${date(selected)}</b>${button('tomorrow','›',T('Следующий день','Рӯзи оянда'))}</div>
      ${!s?'<p class="pc-note">'+T('На выбранную дату проверенного местного расписания нет. Уточните время в местной мечети.','Барои санаи интихобшуда ҷадвали санҷидашуда нест. Вақтро аз масҷиди маҳаллӣ дақиқ кунед.')+'</p>':mode==='official'?'<p class="pc-note">'+T('Датированные данные из местного источника, сверены 30.12.2026. Прочерк — время не указано отдельно.','Маълумоти санаи муайян аз манбаи маҳаллӣ, 30.12.2026 санҷида шудааст. Хатча — вақт алоҳида нишон дода нашудааст.')+' '+link(city.url,T('Источник','Манбаъ'))+'</p>':''}
      ${[0,1,2,3,4,5].map(row).join('')}
      ${s?.early||s?.late?'<p class="pc-note">'+T('Оценка по доле ночи','Тахмин аз рӯйи ҳиссаи шаб')+' · '+[s.early&&titles[0],s.late&&titles[5]].filter(Boolean).join(', ')+'</p>':''}`;
    const first=monthOf(selected), limit=monthStep(first,1),dt=new Date(first);
    const events=occasions(), h=hijri(selected);
    let html='<span style="grid-column:span '+((dt.getUTCDay()+6)%7)+'"></span>';
    if(dt.getUTCDay()===1)html='';
    for(let d=first;d<limit;d+=DAY){
      const x=hijri(d), special=events.find(a=>a[0]===x?.m&&a[1]===x?.d);
      html+=`<button type="button" data-pc="day:${d}" aria-label="${date(d)} · ${lunarDate(x)}${special?' · '+special[2]:''}"
        aria-pressed="${d===selected}" ${d===this.today?'aria-current="date"':''} class="${special?'pc-mark':''}">${new Date(d).getUTCDate()}<small>${x?.d||''}</small></button>`;
    }
    const title=months()[dt.getUTCMonth()]+' '+dt.getUTCFullYear();
    this.el('.pc-month').innerHTML=`<h2>${T('Календарь','Тақвим')}</h2>
      <div class="pc-bar">${button('prev','‹',T('Предыдущий месяц','Моҳи гузашта'))}<b>${title}</b>${button('next','›',T('Следующий месяц','Моҳи оянда'))}</div>
      <div class="pc-grid">${T('Пн Вт Ср Чт Пт Сб Вс','Дш Сш Чш Пш Ҷм Шб Яш').split(' ').map(w=>'<span>'+w+'</span>').join('')}${html}</div>
      <div class="pc-bar"><b>${date(selected)} · ${lunarDate(h)}</b>${button('today',T('Сегодня','Имрӯз'))}</div>
      <p class="pc-note">${T('Выберите день, чтобы обновить расписание выше. Внизу ячейки — число по хиджре. Точка отмечает важную дату. Расчётный календарь меняет дату в полночь, без учёта заката. Наблюдение луны и местные объявления могут изменить даты.',
      'Рӯзро интихоб кунед, то ҷадвали боло нав шавад. Рақами поён рӯзи ҳиҷрист. Нуқта санаи муҳимро нишон медиҳад. Тақвими ҳисобӣ санаашро нисфи шаб иваз мекунад ва ғурубро ба назар намегирад. Санаҳо аз рӯйи дидани моҳ ва эълони маҳаллӣ метавонанд фарқ кунанд.')}</p>`;
    // Tabular Hijri month starts alternate 30 and 29 days within the year.
    const start=m=>Math.ceil(29.5*(m-1));
    this.el('.pc-events').innerHTML=`<h2>${T('Важные даты','Санаҳои муҳим')}${h?' · '+h.y:''}</h2>
      <p class="pc-note">${T('Предварительно по гражданскому календарю хиджры. Откройте дату для пояснения.','Санаҳои пешакӣ аз рӯйи тақвими ҳисобии ҳиҷрӣ. Барои шарҳ санаро кушоед.')}</p>
      ${events.map(([m,d,name,body,refs])=>{
        const when=h?selected+(start(m)-start(h.m)+d-h.d)*DAY:null;
        return `<details ${when===selected?'open':''}><summary>${name}
          <small>${d} ${lunarNames()[m-1]}${when?' · ≈ '+date(when):''}</small></summary><p>${body}</p>${refs.join(' · ')}</details>`;
      }).join('')}
      <details><summary>${T('Ночь предопределения','Шаби Қадр')}</summary>
      <p>${T('Сура 97 говорит о ниспослании Корана и ценности этой ночи. В суннитской передаче от Аиши её ищут в нечётные ночи последней декады Рамадана. Единую точную дату не отмечаем.',
      'Сураи 97 аз нузули Қуръон ва фазилати ин шаб мегӯяд. Дар ривояти аҳли суннат аз Оиша омадааст, ки онро дар шабҳои тоқи даҳаи охири Рамазон ҷӯянд. Санаи ягонаи дақиқро нишон намедиҳем.')}</p>
      ${verse('97:1')} · ${hadith(2017)}</details>`;
  }
  compass(){
    const a=bearing(city.lat,city.lon);
    return `<div class="pc-dial" aria-hidden="true">
      <svg viewBox="0 0 200 200" width="200" height="200">
        <circle cx="100" cy="100" r="95" fill="none" stroke="currentColor" opacity=".3"/>
        <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" stroke-width="6" stroke-dasharray="1 9.472"/>
        <g fill="currentColor" text-anchor="middle" font-size="12" font-weight="700">${T('С В Ю З','Ш Шқ Ҷ Ғ').split(' ').map((x,i)=>'<text x="'+[100,164,100,36][i]+'" y="'+[39,104,170,104][i]+'">'+x+'</text>').join('')}</g>
        <circle cx="100" cy="100" r="51" fill="none" stroke="currentColor" opacity=".25"/>
        <g transform="rotate(${a} 100 100)" fill="currentColor"><path d="M100 48 116 111 100 102 84 111Z"/><path opacity=".42" d="M100 152 116 111 100 102 84 111Z"/></g>
        <circle cx="100" cy="100" r="5" fill="var(--panel)" stroke="currentColor" stroke-width="2"/>
      </svg></div>
      <strong>${degrees(a)} · ${cityName(city)}</strong>
      <p class="pc-note">${T('От истинного севера по часовой стрелке. Совместите верх схемы с севером.','Аз шимоли ҳақиқӣ бо самти ақрабаки соат. Болои нақшаро ба шимол равона кунед.')}</p>
      ${button('sensor',T('Включить компас','Қутбнаморо фаъол кунед'))}
      <p class="pc-state" role="status"></p><output aria-live="off"></output>
      <details><summary>${T('Как ориентироваться','Чӣ гуна самтро ёбем')}</summary>
      <p>${T('Начальный азимут от центра города к Каабе по большой окружности. Геолокация отключена политикой сайта. Держите телефон горизонтально, вдали от металла. Датчик может указывать магнитный север. Для точного сравнения с углом на схеме нужна поправка на местное магнитное склонение. Не полагайтесь только на телефон.',
      'Самти ибтидоӣ аз маркази шаҳр ба Каъба аз рӯйи давраи бузург ҳисоб мешавад. Сиёсати сомона муайян кардани ҷойро манъ мекунад. Телефонро уфуқӣ ва дур аз филиз нигоҳ доред. Дастгоҳ метавонад шимоли магнитиро нишон диҳад. Барои муқоиса бо кунҷи нақша майли магнитии маҳалро ба назар гиред. Танҳо ба телефон такя накунед.')}</p>
      ${link('https://www.geomete.com/abdali/papers/qibcomp.pdf#page=8','S. K. Abdali')}</details>`;
  }
  stop(message=''){
    clearTimeout(this.timeout);
    this.active=null;
    window.removeEventListener('deviceorientationabsolute',this.orient);
    window.removeEventListener('deviceorientation',this.orient);
    if(this.el('.pc-state')){
      this.el('.pc-state').textContent=message;
      this.el('output').textContent='';
      this.el('[data-pc=sensor]').textContent=T('Включить компас','Қутбнаморо фаъол кунед');
      this.el('[data-pc=sensor]').removeAttribute('aria-label');
    }
  }
  unavailable=()=>this.stop(T('Нет надёжных показаний или доступа. Используйте схему города.','Дастрасӣ ё нишондоди боэътимод нест. Нақшаи шаҳрро истифода баред.'));
  async start(){
    const sensor=window.DeviceOrientationEvent;
    if(!window.isSecureContext||!sensor)return this.unavailable();
    const token=this.active={};
    const b=this.el('[data-pc=sensor]');
    b.removeAttribute('aria-label');b.textContent=T('Выключить компас','Қутбнаморо хомӯш кунед');
    this.el('.pc-state').textContent=T('Положите телефон горизонтально. Ожидание датчика…','Телефонро уфуқӣ гузоред. Интизори дастгоҳ…');
    try{
      const grant=sensor.requestPermission?await sensor.requestPermission(true):'granted';
      if(this.active!==token)return;
      if(grant!=='granted')return this.unavailable();
      window.addEventListener('deviceorientationabsolute',this.orient);
      window.addEventListener('deviceorientation',this.orient);
      this.timeout=setTimeout(this.unavailable,6500);
    }catch{if(this.active===token)this.unavailable()}
  }
  orient=e=>{
    if(!this.active)return;
    const ios=Number.isFinite(e.webkitCompassHeading);
    if(!ios&&(!e.absolute||!Number.isFinite(e.alpha)))return;
    if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma)||Math.max(Math.abs(e.beta),Math.abs(e.gamma))>15||
      (ios&&Number.isFinite(e.webkitCompassAccuracy)&&(e.webkitCompassAccuracy<0||e.webkitCompassAccuracy>20))){
      this.el('output').textContent='';return;
    }
    const rot=window.screen.orientation?.angle??window.orientation;
    if(!Number.isFinite(rot))return;
    const heading=mod((ios?e.webkitCompassHeading:-e.alpha)+rot,360);
    clearTimeout(this.timeout);this.timeout=setTimeout(this.unavailable,4000);
    if(!this.active.ready){
      this.active.ready=true;
      this.el('.pc-state').textContent=T('Курс верхнего края экрана. Возможен магнитный север, склонение не учтено. Схема остаётся неподвижной.',
        'Самти канори болоии экран. Эҳтимол шимоли магнитӣ аст, майли магнитӣ ҳисоб нашудааст. Нақша собит мемонад.');
    }
    const reading=degrees(Math.round(heading))+(ios&&Number.isFinite(e.webkitCompassAccuracy)?' ± '+degrees(e.webkitCompassAccuracy):T(' · точность неизвестна',' · саҳеҳӣ номаълум'));
    if(this.el('output').textContent!==reading)this.el('output').textContent=reading;
  }
}
if(!customElements.get('talab-prayer'))customElements.define('talab-prayer',PrayerCalendar);
window.TalabFutureSections??=Object.create(null);
window.TalabFutureSections['prayer-calendar']=()=>'<talab-prayer></talab-prayer>';
})();
