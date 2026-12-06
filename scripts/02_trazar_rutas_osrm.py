"""Calcula la geometria de cada sentido siguiendo la red vial de OpenStreetMap
mediante el servidor publico de OSRM (perfil 'driving'), usando como puntos de paso
los paraderos documentados en WikiRoutes. Detecta tramos anomalos (desvios > 3x)."""
import os
os.chdir(os.path.join(os.path.dirname(__file__),'raw'))
import json,urllib.request,math,time,subprocess
d=json.load(open('wr_stops.json'))
def hav(a,b):
    R=6371000;p1,p2=math.radians(a[0]),math.radians(b[0]);dp=p2-p1;dl=math.radians(b[1]-a[1])
    x=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2;return 2*R*math.asin(math.sqrt(x))
res={}
for rid,dirs in d.items():
    res[rid]=[]
    for di in dirs:
        st=di['stops']
        coords=';'.join(f"{s['lng']},{s['lat']}" for s in st)
        url=f"https://router.project-osrm.org/route/v1/driving/{coords}?overview=full&geometries=geojson&steps=false"
        r=json.loads(subprocess.run(['curl','-s','-A','academic-prototype/1.0',url],capture_output=True,text=True).stdout)
        rt=r['routes'][0]
        legs=[l['distance'] for l in rt['legs']]
        snaps=[w['distance'] for w in r['waypoints']]
        print(rid,di['title'],round(rt['distance']),'m',round(rt['duration']/60),'min', len(rt['geometry']['coordinates']),'pts')
        for i,l in enumerate(legs):
            a=(st[i]['lat'],st[i]['lng']);b=(st[i+1]['lat'],st[i+1]['lng'])
            h=hav(a,b)
            if l>3*h+300: print('   ANOM leg',i,st[i]['name'],'->',st[i+1]['name'],round(l),'vs',round(h))
        for i,sn in enumerate(snaps):
            if sn>40: print('   SNAP',st[i]['name'],round(sn))
        res[rid].append({'title':di['title'],'geometry':rt['geometry']['coordinates'],'legs':legs,'duration':rt['duration'],'distance':rt['distance']})
        time.sleep(1.2)
json.dump(res,open('osrm_routes.json','w'))
