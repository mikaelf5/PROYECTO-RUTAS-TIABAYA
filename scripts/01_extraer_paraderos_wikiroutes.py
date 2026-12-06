"""Extrae nombre y coordenadas de paraderos publicados en WikiRoutes (fuente colaborativa).
Uso: descargar previamente las fichas HTML en raw/wr<ID>.html
  curl -A "Mozilla/5.0" "https://wikiroutes.info/es/arequipa?routes=65160" -o raw/wr65160.html  (T21)
  ... routes=64701 (T26), routes=64741 (T28)
Fecha de consulta: 2026-12-05."""
import os
os.chdir(os.path.join(os.path.dirname(__file__),'raw'))
import re,json,html,sys
out={}
for rid in ['65160','64701','64741']:
    s=open(f'wr{rid}.html',encoding='utf-8').read()
    dirs=[]
    for m in re.finditer(r'<article class="route-direction">\s*<h2 class="route-direction__title">(.*?)</h2>(.*?)</article>',s,re.S):
        title=html.unescape(m.group(1)); body=m.group(2)
        stops=[]
        for sm in re.finditer(r'href="/es/stops/(\d+)">\s*<span>(.*?)</span>.*?maps/dir//(-?[\d.]+),(-?[\d.]+)',body,re.S):
            stops.append({'wid':sm.group(1),'name':html.unescape(sm.group(2)).strip(),'lat':float(sm.group(3)),'lng':float(sm.group(4))})
        dirs.append({'title':title,'stops':stops})
    out[rid]=dirs
json.dump(out,open('wr_stops.json','w'),ensure_ascii=False,indent=1)
for k,v in out.items():
    for d in v: print(k,d['title'],len(d['stops']))
