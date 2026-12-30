'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const bank=JSON.parse(fs.readFileSync('data/check-yourself.json','utf8'));
const context={HTMLElement:class{},customElements:{get(){return true}},window:{}};
const source=fs.readFileSync('check-yourself.js','utf8');
vm.runInNewContext(source.replace('})();','Object.assign(globalThis,{restore,advance,respond,reviewList,validBank,shuffle});})();'),context);
const {restore,advance,respond,reviewList,validBank,shuffle}=context;
assert(validBank(bank));assert.equal(bank.topics.length,6);assert.equal(bank.questions.length,60);
const verses=vm.runInNewContext(fs.readFileSync('data/quran/core.js','utf8')+';quranCore');
for(const f of fs.readdirSync('data/quran').filter(f=>f.endsWith('.json'))){
 const chunk=JSON.parse(fs.readFileSync('data/quran/'+f,'utf8'));
 Object.assign(verses,chunk.verses);
}
for(const t of bank.topics){
 const pool=bank.questions.filter(q=>q.topic===t.id);
 assert.equal(pool.length,10);
 assert.deepEqual([...new Set(pool.map(q=>q.level))],[1,2,3]);
}
for(const lang of ['ru','tg'])assert.equal(new Set(bank.questions.map(q=>q.prompt[lang])).size,60);
function permutations(a){
 return a.length?a.flatMap((x,i)=>permutations(a.filter((_,k)=>k!==i)).map(p=>[x,...p])):[[]];
}
for(const q of bank.questions){
 for(const lang of ['ru','tg']){
   if(q.material.verse){
     for(const r of q.sources){
       assert.equal(r.url,'https://quran.com/'+r.key.replace(':','/'));
       assert(verses[r.key]?.ar&&verses[r.key][lang]?.trim(),q.id+' '+r.key+' '+lang);
     }
   }else{
     const [file,id]=q.material[lang].split('#');
     assert.equal(file,'arabic-reading-signs'+(lang==='tg'?'-tg':'')+'.html');
     const html=fs.readFileSync(file,'utf8');assert(html.includes('id="'+id+'"'));assert(html.includes(q.sources[0].url));
   }
   for(const order of permutations(q.options)){
     assert.deepEqual(order.filter(o=>q.accepted.includes(o.id)).map(o=>o.label[lang]).sort(),
       q.accepted.map(id=>q.options.find(o=>o.id===id).label[lang]).sort());
     for(const o of order){
       const s=restore(bank,null,100);s.current={id:q.id,order:order.map(x=>x.id),answer:null};
       respond(s,q,o.id,100);assert.equal(s.items[q.id].due,q.accepted.includes(o.id)?0:103);
       const frozen=JSON.stringify(s);respond(s,q,'?',100);assert.equal(JSON.stringify(s),frozen);
     }
   }
 }
}
for(const key of ['id','prompt','sources','accepted','explanation','material']){
 const corrupt=structuredClone(bank);corrupt.questions[0][key]=null;assert(!validBank(corrupt));
}
const bad=structuredClone(bank);bad.questions[0].accepted=['absent'];assert(!validBank(bad));
bad.questions[0].accepted=['a','b'];assert(validBank(bad));
for(const a of ['a','b']){
 const s=restore(bad,null,100);s.current={id:bad.questions[0].id,answer:null};respond(s,bad.questions[0],a,100);assert(!s.items[s.current.id].due)
}
const s=restore(bank,{version:1,items:{fake:{due:1}},chosen:['faith','fake'],topics:{faith:{level:500}},current:{id:'fake'}},100);
assert.equal(s.chosen.length,1);assert.equal(s.current,null);assert.equal(s.topics.faith.level,1);
const ask=day=>{advance(bank,s,day);return bank.questions.find(x=>x.id===s.current.id)};
for(let i=0;i<6;i++){
 const q=ask(100);assert.equal(q.level,1+Math.floor(i/3));respond(s,q,q.accepted[0],100);
}
assert.equal(s.topics.faith.level,3);assert.equal(s.topics.book.level,1);
const q=ask(100);respond(s,q,'?',100);assert.equal(s.topics.faith.level,2);assert.equal(s.topics.book.level,1);
assert(!reviewList(bank,s,102).includes(q.id));assert.notEqual(ask(102).id,q.id);
assert.equal(ask(103).id,q.id);respond(s,q,q.accepted[0],103);
assert.equal(reviewList(bank,s,107)[0],q.id);
const restored=restore(bank,JSON.parse(JSON.stringify(s)),107);
assert.equal(restored.current.answer,q.accepted[0]);assert.equal(restored.items[q.id].due,0);
restored.review=reviewList(bank,restored,107);
for(let i=0;i<7;i++)advance(bank,restored,107);
assert.equal(restored.review,null);assert.equal(restored.week,107);
// Correctly answered items are not repeated automatically; the voluntary review remains available.
for(const topic of bank.topics){
 const r=restore(bank,null,100);r.chosen=[topic.id];
 for(let i=0;i<10;i++){advance(bank,r,100);const q=bank.questions.find(x=>x.id===r.current.id);assert(q);respond(r,q,q.accepted[0],100)}
 advance(bank,r,100);assert.equal(r.current,null);assert.equal(Object.keys(r.items).length,10);assert.equal(reviewList(bank,r,107).length,6);
 r.review=reviewList(bank,r,107);advance(bank,r,107);const expected=r.review.slice();
 assert.deepEqual(JSON.stringify(restore(bank,JSON.parse(JSON.stringify(r)),107).review),JSON.stringify(expected));
}
console.log('PASS 60 pairs, sources, all permutations, multiple accepted options, isolated progress, due dates, review and recovery');
