"""Ruta PROPUESTA (no oficial): circuito por vias existentes de OSM que conecta sectores
mencionados con dificultades de cobertura (Diario El Pueblo, 12/08/2024).
Puntos ancla geocodificados con Nominatim (OSM). Virgen de las Penas se excluye del circuito
porque en la red OSM solo tiene acceso desde la Plaza de Tiabaya (ida y vuelta) y ya figura
como paradero documentado de la ruta T28. Patasagua Alto se excluye porque el acceso por OSM es
un tramo sin salida (obligaria a un giro en U). Se eligio el orden de recorrido sin giros en U
(comparacion de variantes con OSRM, ver informe)."""
import os
os.chdir(os.path.join(os.path.dirname(__file__),'raw'))
import json,subprocess,math
pts=[("Plaza de Tiabaya (Pardo)",-16.4510861,-71.592375),
("Santa Rita de Tiabaya",-16.4396854,-71.5935902),
("Plaza San José de Tiabaya",-16.4379762,-71.5973951),
("Alto San José",-16.4391939,-71.5978298),
("Santa Teresa",-16.4428922,-71.5989750),
("Patasagua Bajo",-16.4452010,-71.6059694),
("Colegio Patasagua",-16.4450495,-71.6016031),
("Plaza de Tiabaya (Pardo)",-16.4510861,-71.592375)]
def get(u): return json.loads(subprocess.run(['curl','-s','-A','academic-prototype/1.0',u],capture_output=True,text=True).stdout)
for n,la,lo in pts:
    r=get(f"https://router.project-osrm.org/nearest/v1/driving/{lo},{la}?number=1")
    w=r['waypoints'][0]; print(n,'snap',round(w['distance']),'m',w['name'],w['location'])
coords=';'.join(f"{lo},{la}" for n,la,lo in pts)
r=get(f"https://router.project-osrm.org/route/v1/driving/{coords}?overview=full&geometries=geojson&continue_straight=true")
rt=r['routes'][0]; print('total',round(rt['distance']),round(rt['duration']/60))
for i,l in enumerate(rt['legs']): print(pts[i][0],'->',pts[i+1][0],round(l['distance']))
json.dump({'pts':pts,'route':rt,'waypoints':r['waypoints']},open('prop_route.json','w'))
