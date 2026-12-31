'use strict';
// node tests/quran-audio-catalog.cjs [path to saved https://quranicaudio.com/quran/5 HTML]
// Read inert text only. Never fetch the linked media or evaluate the remote scripts.
const fs=require('node:fs'),assert=require('node:assert/strict');
function extract(html){
  assert(html.includes('qari:{id:5,name:"Mishary Al-Afasy"'));
  const links=Array.from(html.matchAll(/href="(https:\/\/download\.quranicaudio\.com\/[^"]+\.mp3)"/g),m=>m[1]);
  const times=Array.from(html.matchAll(/>\s*((?:\d+:)?\d+:\d+)<\/span>/g),m=>m[1]);
  const tracks=[...html.matchAll(/qari_id:5,surah_id:(\d+),filenum:null,file_name:"([^"]+)",extension:"mp3"[^}]+?duration:"([\d.]+)"/g)];
  assert.equal(links.length,114);
  assert.equal(times.length,228);
  assert.equal(tracks.length,114);
  return tracks.map(([,id,file,seconds],i)=>{
    const url=new URL(links[i]);
    assert.equal(+id,i+1);
    assert.equal(url.pathname,'/quran/mishaari_raashid_al_3afaasee/'+file);
    assert.equal(times[i*2],times[i*2+1]);
    const duration=times[i*2].split(':').reduce((n,t)=>n*60+Number(t),0);
    assert.equal(duration,Math.round(Number(seconds)));
    return {surah:+id,url:links[i],duration};
  });
}
module.exports=extract;
if(require.main===module){
  const source=fs.readFileSync('quran.js','utf8');
  const records=JSON.parse(source.match(/const surahAudioCatalog = (\[[\s\S]*?\n\]);/)[1]);
  assert.equal(records.length,114);
  assert.equal(new Set(records.map(x=>x.url)).size,114);
  for(const [i,x] of records.entries()){
    assert.equal(x.surah,i+1);
    const m=x.url.match(/^https:\/\/download\.quranicaudio\.com\/quran\/mishaari_raashid_al_3afaasee\/(\d{3})\.mp3$/);
    assert.equal(Number(m?.[1]),x.surah);
    assert(Number.isSafeInteger(x.duration)&&x.duration>0);
  }
  if(process.argv[2])assert.deepEqual(records,extract(fs.readFileSync(process.argv[2],'utf8')));
  console.log('PASS 114 unique audio records',process.argv[2]?'matched to official HTML':'local only');
}