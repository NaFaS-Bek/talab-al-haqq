// Run only on a fresh staging copy. Pass the entire admitted supplement, never an incremental fragment.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const editorial=x=>x?.reviewStatus==='editorial_reviewed'&&x.expertReview===null&&/^owner_editorial_release_\d{4}-\d{2}-\d{2}$/.test(x.publicationApproval||'');
const allowed=x=>x?.published===true&&!x.hidden&&(x.reviewStatus==='approved'||editorial(x));
export function partition(base,input){
  if(base.packCount||base.directory)throw Error('Use an unextended catalog as base');
  const chunks=[],directory=[],index=Object.create(null);
  const known=new Set([...base.additions,...base.items].flatMap(x=>[x.id,x.canonicalKey,x.collection+':'+x.locator]));
  for(const x of input){
    if(!allowed(x))continue;
    const {id,canonicalKey,collection,tradition,locator,type,titleRu,titleTg,topics}=x;
    const keys=[id,canonicalKey,collection+':'+locator];
    if(keys.some(k=>!k||known.has(k)))throw Error('Duplicate or absent ID / locator '+id);
    keys.forEach(k=>known.add(k));
    if(!/^wisdom_h_[\w-]+$/.test(id)||!['al_kafi','bukhari','muslim'].includes(collection)||type!=='hadith'||
       !topics.length||!topics.every(t=>base.topics.some(y=>y.id===t))||!x.grades?.length||
       ![x.sourceUrl,...x.grades.flatMap(g=>[g.sourceUrl,g.methodUrl].filter(Boolean)),...(x.additionalSources||[]),...[x.sourceTerms,x.sourceLicense,x.sourceEdition?.url].filter(Boolean)].every(url=>/^https:\/\/[^"<>\s]+$/.test(url)))
      throw Error('Review schema for '+id);
    const teaser=s=>s.split(' ').slice(0,18).join(' ');
    directory.push({id,canonicalKey,collection,tradition,locator,type,titleRu,titleTg,topics,
      meaningRu:teaser(x.meaningRu),meaningTg:teaser(x.meaningTg),pack:1+Math.floor(directory.length/500),
      published:true,reviewStatus:x.reviewStatus,...(editorial(x)?{expertReview:null,publicationApproval:x.publicationApproval}:{})});
    index[id]=[x.arabicText,x.meaningRu,x.meaningTg,x.narratorRu,x.narratorTg,x.commentRu,x.commentTg,
      x.sourceReference,x.inBookReference,...x.grades.flatMap(g=>[g.scholar,g.value,g.reference])].filter(Boolean);
    if(!chunks.length||chunks.at(-1).length===500)chunks.push([]);
    chunks.at(-1).push(x);
  }
  if(chunks.length>32)throw Error('Review offline budget');
  return {catalog:{...base,directory,packCount:chunks.length},index,chunks};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const read=f=>JSON.parse(readFileSync(f,'utf8'));
  const {catalog,index,chunks}=partition(read('data/hadith.json'),read(process.argv[2]));
  if(chunks.length){
    const save=(suffix,data)=>writeFileSync('data/hadith'+suffix+'.json',JSON.stringify(data)+'\n');
    chunks.forEach((v,i)=>save('-'+(i+1),v));
    save('-search',index);
    save('',catalog);
  }
  console.log('Supplement:',catalog.directory.length);
}
