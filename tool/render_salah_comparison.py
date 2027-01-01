#!/usr/bin/env python3
"""Render separate bilingual comparison pages from the reviewed editorial input."""
import argparse
import html
import json
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'docs/salah-comparison-draft.json'
ESC = lambda v: html.escape(v, quote=True)
TEXT = {
  'ru': dict(title='Намаз в разных традициях', brand='Талаб аль-Хакк', home='← На главную', other='Тоҷикӣ', eyebrow='Знания · Обучение исламу · Намаз и тахарат', lead='Сравнение пяти правовых школ на примере утренней молитвы и отдельный раздел о молитве исмаилитов-низаритов.', status='Редакционный материал для изучения: независимая богословская и таджикская языковая экспертиза ещё не проведена. Это не фетва и не полное руководство для совершения молитвы.', limits='Сравнение касается двух обязательных ракаатов фаджра при индивидуальной молитве стоя в обычных условиях. Правила молитвы за имамом, витра, кунута при бедствии и послабления здесь не рассматриваются. Не объединяйте шаги разных школ в одну инструкцию.', lesson='Намаз по шагам', wudu='Омовение по шагам', overview='Обзор намаза', toc='Содержание', select='Выберите традицию или раздел', refs='Источники к этому блоку', sources='Список источников', footer='Изучайте внимательно, проверяйте источники, уважайте различия.', short_jafari='Джафаритская школа (Систани)', short_nizari='Исмаилиты-низариты'),
  'tg': dict(title='Намоз дар анъанаҳои гуногун', brand='Талаб ал-Ҳаққ', home='← Ба саҳифаи асосӣ', other='Русский', eyebrow='Дониш · Омӯзиши ислом · Намоз ва таҳорат', lead='Муқоисаи панҷ мазҳаби фиқҳӣ дар мисоли намози бомдод ва бахши ҷудогона дар бораи ибодати исмоилиёни низорӣ.', status='Маводи таҳрирӣ барои омӯзиш: бозбинии мустақили динӣ ва забонии тоҷикӣ ҳанӯз баргузор нашудааст. Ин фатво ё дастури пурраи адои намоз нест.', limits='Муқоиса ба ду ракаати фарзи бомдод ҳангоми намози инфиродӣ, истода ва дар шароити одӣ дахл дорад. Қоидаҳои намоз аз паси имом, витр, қунут ҳангоми мусибат ва сабукиҳо дар ин ҷо баррасӣ намешаванд. Қадамҳои мазҳабҳои гуногунро ба як дастур омехта накунед.', lesson='Намоз қадам ба қадам', wudu='Таҳорат қадам ба қадам', overview='Шиносоӣ бо намоз', toc='Мундариҷа', select='Анъана ё бахшро интихоб кунед', refs='Сарчашмаҳои ин қисм', sources='Рӯйхати сарчашмаҳо', footer='Бо диққат омӯзед, сарчашмаҳоро санҷед, фарқиятҳоро эҳтиром кунед.', short_jafari='Мазҳаби ҷаъфарӣ (Систонӣ)', short_nizari='Исмоилиёни низорӣ'),
}
SCHOOLS = ['hanafi','maliki','shafii','hanbali','jafari']
TOPICS = ['intent','hands','reading','movement','testimony','finish']
def validate(data):
    assert data['status']=='editorial-draft'
    assert [s['id'] for s in data['sections']]==['intro',*SCHOOLS,'grounds','nizari']
    assert len(data['sources'])==19
    assert len({v['url'] for v in data['sources'].values()})==19
    used=set()
    for source in data['sources'].values():
        assert source['label'] and urlparse(source['url']).scheme=='https' and urlparse(source['url']).netloc
    for s in data['sections']:
        assert all(s['title'][lang] for lang in TEXT)
        ids=[b['id'] for b in s['blocks']]
        assert len(set(ids))==len(ids)
        if s['id'] in SCHOOLS: assert ids==TOPICS
        for b in s['blocks']:
            assert all(b[lang].strip() for lang in TEXT) and b['ru']!=b['tg']
            assert b['sources'] and len(b['sources'])==len(set(b['sources']))
            assert set(b['sources'])<=set(data['sources'])
            used.update(b['sources'])
            if 'title' in b: assert all(b['title'][lang] for lang in TEXT)
    assert used==set(data['sources'])
    assert len(data['sections'][-1]['blocks'])==4
    assert sum(len(s['blocks']) for s in data['sections'])==39
def render(data, lang):
    t=TEXT[lang]; suffix='-tg' if lang=='tg' else ''; other='ru' if lang=='tg' else 'tg'
    opposite='' if lang=='tg' else '-tg'
    label=lambda s:t['short_'+s['id']] if 'short_'+s['id'] in t else s['title'][lang]
    def link(url,label):return f'<a href="{ESC(url)}">{ESC(label)}</a>'
    def external(source):
        return '<a href="{}" target="_blank" rel="noopener noreferrer">{}</a>'.format(ESC(source['url']),ESC(source['label']))
    def sources(ids):
        return f'<p class="note"><strong>{ESC(t["refs"])}:</strong> '+ ' · '.join(external(data['sources'][i]) for i in ids)+'</p>'
    sections=[]
    for s in data['sections']:
        sid=s['id']; title=s['title'][lang]
        blocks=[]
        for b in s['blocks']:
            h=f'<h3>{ESC(b["title"][lang])}</h3>' if 'title' in b else ''
            blocks.append(f'<div class="comparison-block" id="{sid}-{b["id"]}">{h}<p>{ESC(b[lang])}</p>{sources(b["sources"])}</div>')
        sections.append(f'<section class="box" id="{sid}" aria-labelledby="{sid}-title"><h2 id="{sid}-title">{ESC(title)}</h2>\n'+'\n'.join(blocks)+'\n</section>')
    source_list='\n'.join(f'<li id="source-{i}"><a href="{ESC(source["url"])}" target="_blank" rel="noopener noreferrer">{ESC(source["label"])}</a></li>' for i,source in data['sources'].items())
    section_links=[(s['id'],label(s)) for s in data['sections']]
    toc='\n'.join(f'<li>{link("#"+i,l)}</li>' for i,l in [*section_links,('sources',t['sources'])])
    nav=''.join(link('#'+i,l) for i,l in section_links if i!='intro')
    lesson_nav=''.join(link(stem+suffix+'.html',t[key]) for stem,key in [('salah-steps','lesson'),('wudu-steps','wudu'),('pillar-salah','overview')])
    return f'''<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101a17"><meta name="description" content="{ESC(t['lead'])}"><title>{ESC(t['title'])} — {ESC(t['brand'])}</title><link rel="stylesheet" href="pillars-common.css"><link rel="stylesheet" href="lesson-layout.css"><style>header{{flex-wrap:wrap}}.comparison-block{{overflow-wrap:anywhere;padding-block:6px;border-bottom:1px solid var(--line)}}.comparison-block:last-child{{border-bottom:0}}.comparison-block .note{{font-size:.875rem;overflow-wrap:anywhere}}.comparison-nav a{{min-height:44px;display:inline-flex;align-items:center}}li[id^=source-]{{overflow-wrap:anywhere;scroll-margin-top:16px}}.lesson-content section[id]{{scroll-margin-top:16px}}</style><link rel="stylesheet" href="reading.css"><script defer src="reading.js"></script></head>
<body class="lesson-layout"><header><strong>{ESC(t['brand'])}</strong>{link('./',t['home'])}<noscript><a href="salah-comparison{opposite}.html" lang="{other}">{ESC(t['other'])}</a></noscript></header>
<main><div class="lesson-content"><p class="eyebrow">{ESC(t['eyebrow'])}</p><h1>{ESC(t['title'])}</h1><p class="lead">{ESC(t['lead'])}</p><p class="note"><strong>{ESC(t['status'])}</strong></p><nav class="quicklinks" aria-label="{ESC(t['overview'])}">{lesson_nav}</nav>
<p>{ESC(t['limits'])}</p><nav class="quicklinks comparison-nav" aria-label="{ESC(t['select'])}">{nav}</nav>
{chr(10).join(sections)}
<section class="box sources" id="sources" aria-labelledby="sources-title"><h2 id="sources-title">{ESC(t['sources'])}</h2><ul>{source_list}</ul></section>
<p>{link('salah-steps'+suffix+'.html',t['lesson'])}</p></div>
<aside class="lesson-toc" aria-label="{ESC(t['toc'])}"><p class="lesson-toc-heading">{ESC(t['toc'])}</p><ul>{toc}</ul></aside></main>
<footer>{ESC(t['brand'])} · {ESC(t['footer'])}</footer><script src="i18n.js" defer></script></body></html>
'''
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    data=json.loads(DATA.read_text(encoding='utf-8'));validate(data)
    for lang in TEXT:
        p=ROOT/('salah-comparison'+('-tg' if lang=='tg' else '')+'.html')
        generated=render(data,lang).encode('utf-8')
        if args.check: assert p.read_bytes()==generated,p
        else:p.write_bytes(generated)
    print('PASS: 39 paired educational blocks, 19 sources, five school profiles, separate Nizari section, exact RU/TG rendering')
if __name__=='__main__':main()
