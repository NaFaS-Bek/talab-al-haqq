// Run from the project root after applying the patch, or from the unpacked folder.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync('prayer-calendar.js','utf8');
const env={};
vm.runInNewContext(js.slice(0,js.indexOf('const T='))+
 'Object.assign(globalThis,{cities,bearing,clock,schedule,parts,upcoming,hijri,DAY,officialSchedule,scheduleFor,nextKnown,officialRows});})();',env);
const {cities,bearing,clock,schedule,parts,upcoming,hijri,DAY,officialSchedule,scheduleFor,nextKnown,officialRows}=env;
// Independent vector construction: project Kaaba onto local east/north axes.
function vector(lat,lon){
 const r=Math.PI/180, {cos,sin}=Math;
 const a=lat*r,b=lon*r,k=(21+25/60+21/3600)*r,l=(39+49/60+34/3600)*r;
 const dest=[cos(k)*cos(l),cos(k)*sin(l),sin(k)];
 const dot=v=>v.reduce((n,x,i)=>n+x*dest[i],0);
 return (Math.atan2(dot([-sin(b),cos(b),0]),dot([-sin(a)*cos(b),-sin(a)*sin(b),cos(a)]))/r+360)%360;
}
let runs=0,max=0;
for(const c of cities){
 const a=bearing(c.lat,c.lon),b=vector(c.lat,c.lon);
 max=Math.max(max,Math.abs(a-b));assert(Math.abs(a-b)<0.00001);
 let prev;
 for(let d=Date.UTC(2026,0,1);d<Date.UTC(2028,0,1);d+=DAY){
  const one=schedule(d,c,1),two=schedule(d,c,2);
  assert(two.times[3]>one.times[3]);
  for(let i=0;i<6;i++)if(i!==3)assert.equal(one.times[i],two.times[i]);
  assert.equal(parts(one.times[2],c.zone).day,d);
  if(prev){
    assert(prev.times[5]<one.times[0]);
    assert.equal(upcoming([prev,one],prev.times[5]).ts,one.times[0]);
    assert.equal(upcoming([prev,one],prev.times[0]).ts,prev.times[2]);
  }
  prev=one;runs+=2;
 }
 console.log(c.ru,a.toFixed(3),b.toFixed(3),'Jun21 high lat:',schedule(Date.UTC(2026,5,21),c,1).early);
}
assert.equal(runs,16060);
for(let s of ['2026-03-20','2026-06-21','2026-09-23','2026-12-21']){
 let z=Date.parse(s+'T20:00:00Z');assert.equal(parts(z,cities[0].zone).day,Date.parse(s));assert.equal(parts(z,cities[7].zone).day,Date.parse(s)+DAY)
}
for(let date of ['2026-12-30','2027-02-08','2027-03-10','2027-05-16','2027-05-17']){
 const h=hijri(Date.parse(date));console.log(date,h);assert.equal(h.y,1448);
 assert.equal(h.m+'-'+h.d,{'2026-12-30':'7-20','2027-02-08':'9-1','2027-03-10':'10-1','2027-05-16':'12-9','2027-05-17':'12-10'}[date])
}
// Only dates for which a provider's dated table was actually verified.
const day=Date.UTC(2026,11,30), msk=cities[0], dushanbe=cities[7];
assert.deepEqual(Array.from(officialSchedule(day,msk).times,t=>clock(t,msk)),['06:39','08:54','12:37','13:51','16:10','18:03']);
assert.deepEqual(Array.from(officialSchedule(day,dushanbe).times,t=>t===null?null:clock(t,dushanbe)),['06:06',null,'12:40','15:23','17:20','18:50']);
assert.deepEqual(Array.from(officialSchedule(day+DAY,msk).times,t=>clock(t,msk)),['06:39','08:54','12:38','13:52','16:11','18:04']);
assert.equal(officialSchedule(day+DAY*2,msk),null);
assert.equal(officialSchedule(day+DAY*2,dushanbe),null);
for (const c of cities.filter(c=>![msk.id,dushanbe.id].includes(c.id))) assert.equal(scheduleFor(day,c,1,'official'),null);
assert.equal(clock(nextKnown(day,msk,1,'official',Date.parse('2026-12-30T16:00:00Z')).ts,msk),'06:39'); // now verified 31 December row
assert.equal(clock(nextKnown(day,dushanbe,1,'official',Date.parse('2026-12-30T20:00:00Z')).ts,dushanbe),'06:06'); // tomorrow, no fabricated row
assert.equal(nextKnown(day+DAY*2,dushanbe,1,'official',Date.parse('2027-01-01T04:00:00Z')),null);
assert.equal(scheduleFor(day,msk,2,'official').times[3],scheduleFor(day,msk,1,'official').times[3]);
assert.ok(scheduleFor(day+DAY*2,dushanbe,1,'calc').times.every(Number.isFinite));
console.log('PASS official data, exact date, no source, stale date, local zone, no automatic fallback');
console.log('PASS',runs,'max bearing difference',max)

for(const [id,n] of [[551487,365],[479561,365],[532096,363]]){const c=cities.find(c=>c.id===id);assert.equal(Object.keys(officialRows[id]).length,n);for(const [k,row] of Object.entries(officialRows[id]))assert.deepEqual(Array.from(officialSchedule(Date.parse(k),c).times,t=>clock(t,c)),Array.from(row));assert.equal(officialSchedule(Date.UTC(2028,0,1),c),null);}
const kazan=cities.find(c=>c.id===551487),makh=cities.find(c=>c.id===532096);assert.equal(clock(officialSchedule(Date.UTC(2027,4,5),kazan).times[0],kazan),'00:00');assert.equal(officialSchedule(Date.UTC(2027,3,1),makh),null);assert.equal(officialSchedule(Date.UTC(2027,10,27),makh),null);console.log('PASS 1093 dated source rows and exclusions');
