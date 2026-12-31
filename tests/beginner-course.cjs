'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let lang='ru';
let selectedGuide=null;
const context=vm.createContext({document:{addEventListener(){}},window:{addEventListener(){},TalabI18n:{recentReading:()=>[]}},localStorage:{getItem:k=>k==='nfs_beginner_guide_v1'?selectedGuide:null},isTajik:()=>lang==='tg',clean:x=>String(x),qLabel:(ru,tg)=>lang==='tg'?tg:ru});
vm.runInContext(fs.readFileSync('beginner-path.js','utf8'),context);
const plan=vm.runInContext('beginnerCoursePlan',context),api=vm.runInContext('TalabBeginnerCourse',context);
const rows=plan.stages.flatMap(s=>s.lessons),ids=rows.map(l=>l.id);
assert.equal(plan.stages.map(s=>s.id).join(','),'five-pillars,pillar-shahada,wudu-steps,pillar-salah,salah-steps,arabic-reading-signs,pillar-sawm,pillar-zakat,pillar-hajj');
assert.equal(rows.length,23);assert.equal(new Set(ids).size,23);
assert.equal(rows.reduce((n,l)=>n+l.minutes,0),204);
const manifest=JSON.parse(fs.readFileSync('sw.js','utf8').match(/^const RELEASE = (\{.*\});$/m)[1]);
assert(manifest.resources['beginner-path.js']);
assert(!fs.readFileSync('index.html','utf8').includes('src="beginner-path.js"'),'No initial homepage request');
let links=0;const pages=new Set();
for(const [i,l] of rows.entries()){
  assert.equal(l.order,i+1);assert(l.minutes>=5&&l.minutes<=12);
  for(const locale of ['ru','tg']){
    for(const k of ['title','goal','practice'])assert(l[k][locale].trim());
    for(const link of l.links){
      const u=new URL(link[locale].href,'https://example.test/');assert.equal(u.origin,'https://example.test');
      const path=u.pathname.slice(1);assert(manifest.resources[path]);pages.add(path);
      if(u.hash)assert(fs.readFileSync(path,'utf8').includes('id="'+u.hash.slice(1)+'"'),link[locale].href);
      links++;
    }
  }
  assert(l.sourceIds.every(id=>Object.hasOwn(plan.sources,id)));
}
assert.equal(links,74);assert.equal(pages.size,20);
assert.equal(rows[1].links[0].ru.href,'five-pillars.html?from=beginner#shahada','Do not funnel novice into a scored quiz');
const blank=api.sanitize({v:1,pace:'broken',done:{fake:'2026-02-29',[ids[0]]:'2026-02-29'},last:{lessonId:ids[1],linkIndex:99},review:{seenIds:['bad',ids[0],ids[0]]}});
assert.equal(blank.pace,'free');assert.equal(Object.keys(blank.done).length,0);assert.equal(blank.last,null);assert.equal(blank.review.seenIds.length,1);
let s=api.sanitize(null),t='2026-12-30';
assert.equal(api.recommend(s).length,1);s.pace='pair';assert.equal(api.recommend(s).length,2);
for(const id of ids.slice(0,9))s=api.mark(s,id,t);
assert(!api.due(s,t));assert(!api.due(s,'2027-01-05'));assert(api.due(s,'2027-01-06'));
s=api.mark(s,ids[9],t);assert(api.due(s,t));
assert(api.reviewLessons(s).every(l=>s.done[l.id]));assert.equal(new Set(api.reviewLessons(s).map(l=>l.stageId)).size,3);
s=api.dismiss(s,'later',t);assert(!api.due(s,t));assert(api.due(s,'2026-12-31'));
s=api.dismiss(s,'skip','2026-12-31');assert.equal(s.review.seenIds.length,10);assert(!api.due(s,'2026-12-31'));assert(!api.due(s,'2027-01-01'));
s=api.mark(s,ids[0],t);s=api.mark(s,ids[0],t);assert.equal(s.review.seenIds.length,10);
for(const id of ids.slice(10,21))api.mark(s,id,'2027-01-01');
assert(api.due(s,'2027-01-01'));s=api.dismiss(s,'finish','2027-01-01');assert.equal(s.review.seenIds.length,20);
assert(api.due(s,'2027-01-06'));s=api.dismiss(s,'finish','2027-01-06');assert.equal(s.review.seenIds.length,20,'Weekly review must not consume incomplete ten');
assert.equal(s.review.nextDate,'2027-01-13');s.review.enabled=false;assert(!api.due(s,'2027-01-20'));
const q=api.sanitize({v:1,last:{lessonId:'arabic-reading-signs-4',linkIndex:1}});assert.equal(q.last.lessonId,'arabic-reading-signs-4');
for(lang of ['ru','tg']){
  const html=api.panelHtml();assert(html.includes('0 / 23'));
  for(const stage of plan.stages)assert.equal((api.stageHtml(stage.id).match(/data-course-mark=/g)||[]).length,stage.lessons.length);
}
// Validate all seven guide choices, four relevant stages and the Nizari scope.
for(const school of ['hanafi','maliki','shafii','hanbali','jafari','zaydi','nizari']){
 selectedGuide=school;
 const ctx=vm.createContext({document:{addEventListener(){}},window:{addEventListener(){},TalabI18n:{recentReading:()=>[]}},localStorage:{getItem:k=>k==='nfs_beginner_guide_v1'?selectedGuide:null},isTajik:()=>lang==='tg',clean:x=>String(x),qLabel:(ru,tg)=>lang==='tg'?tg:ru});
 vm.runInContext(fs.readFileSync('beginner-path.js','utf8'),ctx);
 const guideApi=vm.runInContext('TalabBeginnerCourse',ctx);
 for(lang of ['ru','tg']){
   for(const stage of ['five-pillars','wudu-steps','pillar-salah','salah-steps']){
     const html=guideApi.stageHtml(stage);
     assert(html.includes('data-profile="'+school+'"'));
     assert(html.includes('data-guide-stage="'+stage+'"'));
     assert(html.includes('data-guide="second"'));
     for(const other of ['hanafi','maliki','shafii','hanbali','jafari','zaydi','nizari'])assert(html.includes('value="'+other+'"'));
   }
   if(school==='nizari'){
     const html=guideApi.stageHtml('salah-steps');
     assert(html.includes(lang==='ru'?'Схема двух ракаатов ниже к этому описанию не применяется':'Намунаи ду ракъати поён ба ин тавсиф дахл надорад'));
     assert(html.includes(lang==='ru'?'Найдите в описании общины дуа и зикр':'Дар шарҳи ҷомеа дуо ва зикрро ёбед'));
   }
 }
}
console.log('PASS 23 bilingual lessons, 74 offline links, 20 pages, explicit marks, safe storage, pace, ten/weekly optional review, no grades');
