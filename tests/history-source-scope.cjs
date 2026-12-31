'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const db=JSON.parse(fs.readFileSync('data/content.json','utf8')),caliphs=JSON.parse(fs.readFileSync('data/caliph_history.json','utf8'));
const app=fs.readFileSync('app.js','utf8'),ctx=vm.createContext({db,caliphs});
vm.runInContext(app.slice(app.indexOf('const publicHistoryPersonIds='),app.indexOf('function historyTajik('))+'\n'+app.slice(app.indexOf('function sourceById('),app.indexOf('function sourceCard('))+app.slice(app.indexOf('function refsFor('),app.indexOf('function statusName(')),ctx);
let pairs=0;
for(const a of db.history.sources){
 const b=caliphs.sources.find(s=>s.id===a.id);if(!b)continue;
 assert.equal(ctx.sourceById(a.id,'history'),a);
 assert.equal(ctx.sourceById(a.id,'caliph'),b);
 assert.equal(ctx.refsFor({sourceIds:[a.id],paragraphs:[]})[0],a);
 assert.equal(ctx.refsFor({sourceIds:[b.id],sections:[]})[0],b);
 pairs++;
}
assert.equal(pairs,13);
console.log('PASS 13 overlapping source IDs keep event excerpts and biography source notes distinct');
