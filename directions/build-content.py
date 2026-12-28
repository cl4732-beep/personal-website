"""Collects the site's real content into one file, so all five directions say the same thing.
Run `npm run build` first, then `python3 directions/build-content.py`."""
import json,re,html,datetime,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
out=R/'.vercel/output/static'
page=(out/'writings/index.html').read_text()
themes={'markets':'Markets','people':'Work and people','making':'Making and places'}
E=[]
for m in re.finditer(r'<template data-essay="([^"]+)"([^>]*)>(.*?)</template>',page,re.S):
    a=dict(re.findall(r'data-([a-z]+)="([^"]*)"',m[2]));src=(R/f'src/data/writings/{m[1]}.mdx').read_text()
    fm=src.split('---')[1];get=lambda k:(re.search(rf'^{k}: "?(.*?)"?$',fm,re.M) or [0,''])[1]
    body=re.sub(r'\s(data-astro-[^= >]+(="[^"]*")?|class="[^"]*"|id="[^"]*")','',m[3]).strip()
    body=re.sub(r'href="/writings/([a-z0-9-]+)/?"',r'href="#\1"',body)
    E.append(dict(id=m[1],title=html.unescape(a['title']),desc=get('description'),date=get('date'),when=html.unescape(a['when']),min=int(a['minutes']),theme=themes[a['theme']],t=a['theme'],html=body))
snap=json.loads((R/'src/data/books/snapshot.json').read_text());meta=json.loads((R/'src/data/books/metadata.json').read_text())
import subprocess
fix={b['id']:b for b in json.loads(subprocess.check_output(['node','--no-warnings','--experimental-strip-types',R/'directions/titles.mjs']))}
stops=json.loads((R/'src/data/stories/stops.json').read_text())
subj={'fiction':'Fiction','business':'Business and investing','science':'Science and technology','history':'History and biography','life':'Life and philosophy','craft':'Creativity and craft'}
def key(b):
    for k in meta:
        if b['id'].startswith(k) or b['id'].endswith(k): return meta[k]
    return meta.get(b['id'],{})
B=[]
for b in snap['books']:
    m=key(b);B.append(dict(t=fix[b['id']]['title'],u=fix[b['id']]['subtitle'],a=fix[b['id']]['author'],y=b.get('year'),d=b.get('dateFinished'),s=m.get('subject'),k=m.get('topics',[]),b=m.get('blurb',''),g=m.get('goodreadsUrl',''),now=b['status']=='Reading',audio=b['isAudiobook']))
B.sort(key=lambda b:(b['now'],b['d'] or ''),reverse=True)
S=dict(name='Clemente Lacerda',bio=['Brazilian. Based in New York.','Finishing my second year at Columbia Business School. Building AI projects on the side.'],
 prev=[['DJ FleetworX','Truck upfitting and equipment','https://djfleetworx.com/'],['Riza','Asset management','https://rizaasset.com/home'],['Stark Infra','Financial infrastructure','https://starkinfra.com/en'],['486 Capital','Venture capital','https://vectiscs.com.br/']],
 places=[['Rio de Janeiro','BA Economics, IBMEC'],['São Paulo','Riza, Vectis and Stark Infra'],['Singapore','MSc Finance, NUS'],['New York','Columbia Business School, now'],['Paris','A week that became an essay']],
 links=[['Email','mailto:clacerda27@gsb.columbia.edu'],['LinkedIn','https://www.linkedin.com/in/clementelacerda'],['Strava','https://www.strava.com/athletes/7759885'],['X','https://x.com/cnmlml']],
 subjects=subj,essays=E,books=B,stories=[dict(k=s['k'],year=s['year'],place=s['place'],title=s['title'],line=s['lines'][0]) for s in stops])
(R/'directions/shared/content.js').write_text('window.SITE='+json.dumps(S,ensure_ascii=False,indent=0).replace('</','<\\/')+';\n')
import collections
print(len(E),[(e['id'],e['when'],e['min'],len(e['html'])) for e in E]);print(len(B),collections.Counter(b['y'] for b in B),collections.Counter(b['s'] for b in B),sum(1 for b in B if not b['b']),max(len(b['t']) for b in B))
