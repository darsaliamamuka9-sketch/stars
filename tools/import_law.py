"""მაცნეს HTML -> site/public/law/*.json. ტექსტი არ იცვლება: ბოლოს სრულად უდარდება წყაროს.
python tools/import_law.py <საქაღალდე base/amend/adm2/crim .html ფაილებით>   (საჭიროა: pip install beautifulsoup4)"""
import sys; sys.stdout.reconfigure(encoding='utf-8')
import sys, re, json, html, hashlib
from bs4 import BeautifulSoup, NavigableString, Comment
SRC, OUT = sys.argv[1], 'site/public/law'
DOCS = [
 ('base','შინაურ ბინადარ ცხოველთა შესახებ','საქართველოს კანონი №906-IIIრს-XIმპ, კონსოლიდირებული ვერსია','6566730'),
 ('amend','2026 წლის 10 დეკემბრის ცვლილება','საქართველოს კანონი №1986/1-VIმს-XIმპ','7066918'),
 ('fines','ჯარიმები: კოდექსის 103−103⁴ მუხლები','საქართველოს ადმინისტრაციულ სამართალდარღვევათა კოდექსი, კონსოლიდირებული ვერსია (ამონარიდი)','28216'),
 ('adm2','ადმინისტრაციული კოდექსის ცვლილება','საქართველოს კანონი №1986/2-VIმს-XIმპ','7065497'),
 ('crim','სისხლის სამართლის კოდექსის ცვლილება','საქართველოს კანონი №1986/3-VIმს-XIმპ','7065475'),
]
squash = lambda s: re.sub(r'[\s\u00a0\u200b\ufeff]+','',s)
BLOCK = {'p','div','td','tr','table','center','li','tbody'}
def blocks(root):
    out, cur = [], []
    def flush():
        t = ''.join(cur); cur.clear()
        t = re.sub(r'[\s\u00a0]+',' ',t).strip()
        for tag in ('b','i','sup'): t = re.sub(rf'</{tag}>(\s*)<{tag}>',r'\1',t)
        if squash(re.sub('<[^>]+>','',t)): out.append(t)
    def walk(n, st):
        for c in n.children:
            if isinstance(c, Comment): continue
            if isinstance(c, NavigableString):
                if not c.strip(): cur.append(' '); continue
                t = html.escape(str(c), quote=False)
                for k in ('sup','i','b'):
                    if k in st: t = f'<{k}>{t}</{k}>'
                cur.append(t); continue
            if c.name=='br': flush(); continue
            if c.name in BLOCK: flush()
            s = set(st); css = (c.get('style') or '').replace(' ','')
            if c.name in('b','strong') or 'font-weight:bold' in css: s.add('b')
            if c.name in('i','em') or 'font-style:italic' in css: s.add('i')
            if c.name=='sup': s.add('sup')
            walk(c, s)
            if c.name in BLOCK: flush()
    walk(root, set()); flush(); return out
for key,title,sub,mid in DOCS:
    try: soup = BeautifulSoup(open(f'{SRC}/{key}.html',encoding='utf-8').read(),'html.parser')
    except FileNotFoundError: print('no',key); continue
    d = soup.find(id='maindoc')
    for a in d.select('a.hide'): a.decompose()
    want = squash(''.join(t for t in d.find_all(string=True) if not isinstance(t,Comment)))
    bl = blocks(d); plain = lambda b: html.unescape(re.sub('<[^>]+>','',b))
    if key=='fines':   # კოდექსიდან მხოლოდ შინაური ცხოველების მუხლები
        at=lambda n: next(i for i,b in enumerate(bl) if re.match(rf'\s*\[?\s*მუხლი\s+{n}\s*\.',plain(b)))
        full=squash(''.join(map(plain,bl))); assert full==want
        bl=bl[at('103'):at('104')]; want=squash(''.join(map(plain,bl))); assert want in full
    got = squash(''.join(map(plain,bl)))
    assert want==got, f'{key}: ტექსტი არ ემთხვევა წყაროს'
    arts=[{'id':'pre','title':'','blocks':[]}]
    for b in bl:
        t=plain(b); m=re.match(r'\s*\[?\s*მუხლი\s+(\d+)\s*(\d*)',t)
        if m:
            sup=re.match(r'[^<]*(?:<b>)?[^<]*მუხლი\s*\d+\s*(?:</b>)?<sup>(?:<b>)?\s*(\d+)', re.sub(r'<i>|</i>','',b))
            n=m[1]; s=sup[1] if sup else ''
            if s and not re.match(rf'\s*\[?\s*მუხლი\s+{n}\s',t) and n.endswith(s): n=n[:-len(s)]
            i=n+('_'+s if s else '')
            while any(a['id']==i for a in arts): i+='x'
            arts.append({'id':i,'title':re.sub(r'\s+',' ',t).strip(' ['),'blocks':[]})
        arts[-1]['blocks'].append(b)
    json.dump({'key':key,'title':title,'sub':sub,'url':f'https://matsne.gov.ge/ka/document/view/{mid}','sha256':hashlib.sha256(want.encode()).hexdigest(),'chars':len(want),'articles':arts},
      open(f'{OUT}/{key}.json','w',encoding='utf-8'),ensure_ascii=False)
    print(key,mid,'OK',len(want),'სიმბოლო;',len(bl),'აბზაცი;',[a['id'] for a in arts])
