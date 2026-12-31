'use strict';

// The stored/displayed verse never passes through this function.
const verseSearch = (() => {
  function normalize(text) {
    return text.normalize('NFKC').toLowerCase().replace(/ё/g,'е')
      .replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/[ىی]/g,'ي').replace(/ک/g,'ك')
      .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  }
  // The article in ٱلَّيْل uses one lam with shadda. Keep the original
  // searchable and also index the common spelling with two lams.
  const doubledLam=/ٱل(?:\u0651\u064e|\u064e\u0651)يْل/g;
  function expanded(text) {
    return normalize(text.replace(doubledLam,'الليل').replace(/([^\s])\u0670/g,(_,letter)=>letter==='ى'?'ى':letter+'ا'));
  }
  function record(key,verse) {
    const {ar,ru,tg}=verse;
    if(!ar || !ru || !tg) throw Error(key);
    const arabic=normalize(ar);
    return {key,number:Number(key.split(':')[0]),ar,ru,tg,
      fields:{ar:arabic,ru:normalize(ru),tg:normalize(tg)},alternate:expanded(ar)};
  }
  function find(index,query,allowed,language) {
    const needle=normalize(query);
    if(!needle) return [];
    // Match قرآن (also typed قران) against the separate hamza in قرءان.
    // Expand only this query term, retaining the indexed spelling for partial matches.
    const uthmani=needle.replace(/قران/g,'قرءان');
    const other=language==='ru'?'tg':'ru';
    const matches=[];
    for(const entry of index) {
      if(!allowed.has(entry.number)) continue;
      const lang=entry.fields[language].includes(needle)?language:
        entry.fields[other].includes(needle)?other:
        (entry.fields.ar.includes(needle)||entry.alternate.includes(needle)||
          (uthmani!==needle && (entry.fields.ar.includes(uthmani)||entry.alternate.includes(uthmani))))?'ar':null;
      if(lang) matches.push({key:entry.key,number:entry.number,lang,text:entry[lang]});
    }
    return matches;
  }
  async function build(rows,core,read) {
    const groups=new Map();
    const index=[];
    for(const {number,meta} of rows){
      for(const {from,to,file} of meta.ranges) {
        for(let v=from;v<=to;v++){
          const key=number+':'+v;
          if(core[key]) index.push(record(key,core[key]));
          else {
            if(!groups.has(file)) groups.set(file,[]);
            groups.get(file).push(key);
          }
        }
      }
    }
    // Read each text block once. Do not retain commentaries or evict the reader cache.
    const files=Array.from(groups);
    for(let i=0;i<files.length;i+=2){
      await Promise.all(files.slice(i,i+2).map(async ([file,keys])=>{
        const {verses}=await read(file);
        for(const key of keys) index.push(record(key,verses[key]));
      }));
    }
    return index.sort((a,b)=>a.number-b.number||Number(a.key.split(':')[1])-Number(b.key.split(':')[1]));
  }
  let pending;
  function getIndex(rows) {
    if(!pending) pending=build(rows,quranCore,async file=>{
      const response=await fetch('data/quran/'+file+'.json');
      if(!response.ok) throw Error(file);
      return response.json();
    }).catch(error=>{ pending=null; throw error; });
    return pending;
  }
  return {normalize,expanded,find,build,getIndex};
})();
