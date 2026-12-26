'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const scripts=['data/dua-tg.js','data/quran/catalog.js','data/quran/core.js','data/quran/bridge.js'];
const source=scripts.map(p=>fs.readFileSync(p,'utf8')).join('\n');
const db=JSON.parse(fs.readFileSync('data/content.json','utf8'));
const meanings=vm.runInNewContext(source+'\nattachQuranTexts(db,tajikDuaMeanings,surahStudies,quranCore)',{db});
module.exports={db,meanings:JSON.parse(JSON.stringify(meanings))};
