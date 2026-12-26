'use strict';
// Independently verify the GitHub Pages release; the Workers headers audit is unchanged.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const {createHash} = require('node:crypto');
const hash = data => createHash('sha256').update(data).digest('hex');
const SITE = 'https://talab-al-haqq.ru/';
function parseRelease(sw) {
  const match = sw.toString("utf8").match(/^const RELEASE = (\{[^\r\n]+\});$/m);
  assert(match, 'Prepared service worker required');
  const release = JSON.parse(match[1]);
  assert.equal(hash(JSON.stringify(release.resources)), release.version, 'Manifest version mismatch');
  assert(Object.keys(release.resources).length >= 30, 'Manifest incomplete');
  for (const [file, digest] of Object.entries(release.resources)) {
    assert(!file.startsWith('/') && !file.split('/').includes('..') &&
      !file.includes('\\') && /^[a-f0-9]{64}$/.test(digest), 'Unsafe manifest entry');
  }
  return release;
}
async function audit(base, sw) {
  const release = parseRelease(sw);
  const items = Object.entries({...release.resources, 'sw.js': hash(sw)});
  const problems = [];
  let cursor = 0;
  let headers = {};
  async function worker() {
    while (cursor < items.length) {
      const [file, expected] = items[cursor++];
      try {
        const url = new URL(file === 'index.html' ? './' : file, base);
        const response = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(30000)});
        assert.equal(response.status, 200);
        const actual = hash(Buffer.from(await response.arrayBuffer()));
        assert.equal(actual, expected, 'SHA-256 mismatch');
        if(file === 'index.html') for(const name of ['strict-transport-security','content-security-policy','x-content-type-options','referrer-policy']) headers[name] = response.headers.get(name);
      } catch(error) {
        problems.push({file, error:String(error)});
      }
    }
  }
  await Promise.all(Array.from({length:8},worker));
  return {site:base, version:release.version, files:items.length, problems, observedHeaders:headers};
}
async function selfTest() {
  const sw = fs.readFileSync('build/website/sw.js');
  const server = http.createServer((req,res)=>{
    const file = req.url==='/'?'index.html':req.url.slice(1);
    try {
      const bytes=fs.readFileSync('build/website/'+file);
      res.end(file==='style.css'&&server.tamper?Buffer.concat([bytes,Buffer.from('bad')]):bytes);
    } catch {res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const base='http://127.0.0.1:'+server.address().port+'/';
    const good=await audit(base,sw);
    assert.deepEqual(good.problems,[]);
    server.tamper=true;
    const bad=await audit(base,sw);
    assert.equal(bad.problems.length,1);
    assert.equal(bad.problems[0].file,'style.css');
    console.log('PASS: '+good.files+' files verified; deliberate corruption rejected');
  } finally {server.close();}
}
(async()=>{
  if(process.argv.includes('--self-test')) {await selfTest();return;}
  const result=await audit(SITE,fs.readFileSync('sw.js'));
  fs.writeFileSync('pages-release-report.json',JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
  assert.deepEqual(result.problems,[],'Live GitHub Pages release differs from expected build');
  console.log('PASS: exact HTTPS release and all offline resources; headers recorded, not certified');
})().catch(error=>{console.error(error);process.exitCode=1;});
