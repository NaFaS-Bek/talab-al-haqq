'use strict';
// Adapt the seven pre-existing devotional cards. The Quran reader never calls this.
function attachQuranTexts(db, meanings, catalog, verses) {
  const localized = {...meanings};
  for (const card of db.catalog_additions.entries) {
    if (card.excerptKind !== 'full_surah') continue;
    const meta = catalog[card.id];
    const parts = card.segments;
    if (!meta || parts.length !== meta.count) throw Error(card.id);
    const tg = {...meanings[card.id], title:meta.title.tg, segments:{}};
    card.titleRu = meta.title.ru;
    card.basmalaArabic = card.surahNumber === 1 ? null : verses['1:1'].ar;
    for (const [i,s] of parts.entries()) {
      if (s.verseKey !== card.surahNumber+':'+(i+1) || s.id !== card.id+'_a'+(i+1)) throw Error(s.id);
      const verse = verses[s.verseKey];
      s.arabicText = verse.ar;
      s.translationRu = verse.ru;
      tg.segments[s.id] = {arabicText:verse.ar, meaning:verse.tg};
    }
    tg.arabicText = card.arabicText = parts.map(s=>s.arabicText).join(' ');
    card.translationRu = parts.map(s=>s.translationRu).join(' ');
    tg.meaning = parts.map(s=>tg.segments[s.id].meaning).join(' ');
    localized[card.id] = tg;
  }
  return localized;
}
