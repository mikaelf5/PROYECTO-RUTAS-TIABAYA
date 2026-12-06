"""Genera src/data/network.json a partir de los datos crudos de raw/.

- Paraderos documentados: nombre y coordenadas publicados en WikiRoutes (fuente colaborativa).
  Se fusionan por identificador de parada de WikiRoutes (un mismo paradero servido por varias rutas).
- Geometria: OSRM sobre red vial OSM, pasando por los paraderos en orden.
- Ruta propuesta P1: puntos ancla de Nominatim/OSM, ajustados a la via mas cercana.
- Distancia de cada paradero sobre la geometria: proyeccion monotona sobre la polilinea.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
OUT = os.path.join(HERE, '..', 'src', 'data', 'network.json')
FECHA = '2026-12-05'


def load(n):
    return json.load(open(os.path.join(RAW, n), encoding='utf-8'))


def hav(a, b):
    R = 6371000.0
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp = p2 - p1
    dl = math.radians(b[1] - a[1])
    x = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(x))


def cum(geom):
    out = [0.0]
    for i in range(1, len(geom)):
        out.append(out[-1] + hav(geom[i - 1], geom[i]))
    return out


def project(geom, cd, p, start_idx):
    """Proyecta p sobre la polilinea desde start_idx (busqueda hacia adelante)."""
    best = (1e18, start_idx, 0.0)
    lat0 = math.radians(p[0])
    kx = 111320 * math.cos(lat0)
    ky = 110540
    for i in range(start_idx, len(geom) - 1):
        ax, ay = geom[i][1] * kx, geom[i][0] * ky
        bx, by = geom[i + 1][1] * kx, geom[i + 1][0] * ky
        px, py = p[1] * kx, p[0] * ky
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        t = 0 if L2 == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L2))
        qx, qy = ax + t * dx, ay + t * dy
        d = math.hypot(px - qx, py - qy)
        if d < best[0] - 0.5:
            best = (d, i, t)
        # una vez que nos alejamos mucho tras un buen ajuste, cortamos
        if best[0] < 30 and cd[i] - cd[best[1]] > 1500:
            break
    d, i, t = best
    return cd[i] + t * (cd[i + 1] - cd[i]), i, d


def rnd(g):
    return [[round(a, 6), round(b, 6)] for a, b in g]


wr = load('wr_stops.json')
osrm = load('osrm_routes.json')
prop = load('prop_route.json')
boundary = load('boundary.json')

stops = {}   # id -> stop

def add_stop(sid, name, lat, lng, precision, source, extra=None):
    if sid not in stops:
        stops[sid] = {
            'id': sid, 'name': name, 'lat': round(lat, 6), 'lng': round(lng, 6),
            'precision': precision, 'source': source, 'served': []
        }
        if extra:
            stops[sid].update(extra)
    return stops[sid]

ROUTE_META = {
    '65160': dict(id='T21', code='T21', color='#2B59C3',
                  name='Pueblo Tradicional de Tiabaya – La Merced',
                  origin='Pueblo Tradicional de Tiabaya', destination='La Merced (Cercado)',
                  sectors=['Tiabaya', 'Tío Chico', 'Pampa de Camarones (Sachaca)', 'Cercado'],
                  url='https://wikiroutes.info/es/arequipa?routes=65160',
                  defaults=dict(start='05:30', end='21:00', headway=8, speedKmh=24, dwellSec=20)),
    '64701': dict(id='T26', code='T26', color='#A23B9C',
                  name='Pampas Nuevas (Tiabaya) – Gratersa',
                  origin='Terminal Pampas Nuevas', destination='Gratersa',
                  sectors=['Pampas Nuevas', 'San José de Tiabaya', 'Plaza de Tiabaya', 'Tingo', 'Parque Industrial'],
                  url='https://wikiroutes.info/es/arequipa?routes=64701',
                  defaults=dict(start='05:30', end='21:00', headway=10, speedKmh=24, dwellSec=20)),
    '64741': dict(id='T28', code='T28', color='#16807A',
                  name='Congata (Uchumayo) – La Merced',
                  origin='Terminal Congata (Uchumayo)', destination='La Merced (Cercado)',
                  sectors=['Congata (Uchumayo)', 'Cerro Verde (Uchumayo)', 'Virgen de las Peñas', 'Las Praderas de Tiabaya', 'Tingo', 'Cercado'],
                  url='https://wikiroutes.info/es/arequipa?routes=64741',
                  defaults=dict(start='05:30', end='21:00', headway=12, speedKmh=24, dwellSec=20)),
}

DIR_IDS = ['ida', 'vuelta']
routes = []

for wid, meta in ROUTE_META.items():
    dirs = []
    for di, (wdir, odir) in enumerate(zip(wr[wid], osrm[wid])):
        geom = [[c[1], c[0]] for c in odir['geometry']]
        cd = cum(geom)
        stop_ids, dists = [], []
        idx = 0
        for s in wdir['stops']:
            sid = 'W' + s['wid']
            st = add_stop(sid, s['name'], s['lat'], s['lng'], 'documentada',
                          {'type': 'colaborativa', 'name': 'WikiRoutes', 'url': meta['url']},
                          {'wikiroutesId': s['wid']})
            d, idx, off = project(geom, cd, (s['lat'], s['lng']), idx)
            stop_ids.append(sid)
            dists.append(round(d, 1))
            st['served'].append({'routeId': meta['id'], 'dirId': DIR_IDS[di]})
        # asegurar monotonia
        for i in range(1, len(dists)):
            if dists[i] < dists[i - 1]:
                dists[i] = dists[i - 1]
        title = wdir['title']
        a, b = [t.strip() for t in title.split('—')]
        dirs.append({
            'id': DIR_IDS[di], 'label': title.replace('—', '→'), 'from': a, 'headsign': b,
            'geometry': rnd(geom), 'length': round(cd[-1], 1),
            'stopIds': stop_ids, 'stopDist': dists,
        })
    routes.append({
        'id': meta['id'], 'code': meta['code'], 'name': meta['name'],
        'origin': meta['origin'], 'destination': meta['destination'],
        'type': 'documentada', 'color': meta['color'], 'loop': False,
        'verification': 'Pendiente de confirmación oficial (fuente colaborativa)',
        'source': {'name': 'WikiRoutes – ficha de la ruta ' + meta['code'], 'url': meta['url'],
                   'type': 'colaborativa', 'consulted': FECHA},
        'sectors': meta['sectors'],
        'directions': dirs, 'defaults': meta['defaults'],
    })

# ---- Ruta propuesta P1 (circuito) ----
ptsP = prop['pts']
wps = prop['waypoints']
geom = [[c[1], c[0]] for c in prop['route']['geometry']['coordinates']]
cd = cum(geom)
stop_ids, dists = [], []
idx = 0
NOTE = 'Ubicación referencial para el prototipo: punto ancla geocodificado en OpenStreetMap (Nominatim) y ajustado a la vía más cercana. No es un paradero autorizado.'
for k, ((name, lat, lng), w) in enumerate(zip(ptsP, wps)):
    slng, slat = w['location']
    if name == 'Plaza de Tiabaya (Pardo)':
        sid = 'W1647620'  # paradero documentado existente (T21/T26)
        st = stops[sid]
    else:
        sid = 'P1-' + str(k).zfill(2)
        st = add_stop(sid, name + ' (propuesto)', slat, slng, 'propuesta',
                      {'type': 'cartografica', 'name': 'OpenStreetMap / Nominatim',
                       'url': 'https://nominatim.openstreetmap.org/'}, {'note': NOTE})
    d, idx, off = project(geom, cd, (st['lat'], st['lng']), idx)
    stop_ids.append(sid)
    dists.append(round(d, 1))
    if {'routeId': 'P1', 'dirId': 'circuito'} not in st['served']:
        st['served'].append({'routeId': 'P1', 'dirId': 'circuito'})
for i in range(1, len(dists)):
    if dists[i] < dists[i - 1]:
        dists[i] = dists[i - 1]

routes.append({
    'id': 'P1', 'code': 'P1', 'name': 'Circuito Patasagua – Alto San José',
    'origin': 'Plaza de Tiabaya', 'destination': 'Plaza de Tiabaya (circuito)',
    'type': 'propuesta', 'color': '#C2410C', 'loop': True,
    'verification': 'PROPUESTA — NO OFICIAL. Corredor académico por vías existentes de OSM; requiere verificación de campo (estado de la vía, pendientes, giros) y evaluación de la autoridad competente.',
    'source': {'name': 'Propuesta académica del proyecto (trazado OSRM sobre OpenStreetMap)',
               'url': 'https://www.openstreetmap.org/', 'type': 'cartografica', 'consulted': FECHA},
    'sectors': ['Patasagua', 'Santa Teresa', 'Alto San José', 'San José de Tiabaya', 'Plaza de Tiabaya'],
    'directions': [{
        'id': 'circuito', 'label': 'Circuito: Plaza de Tiabaya → San José → Alto San José → Santa Teresa → Patasagua → Plaza de Tiabaya',
        'from': 'Plaza de Tiabaya', 'headsign': 'Alto San José – Patasagua (circuito)',
        'geometry': rnd(geom), 'length': round(cd[-1], 1), 'stopIds': stop_ids, 'stopDist': dists,
    }],
    'defaults': dict(start='06:00', end='20:00', headway=15, speedKmh=20, dwellSec=20),
})

# ---- Sectores de cobertura (análisis) ----
sectors = [
    {'id': 'patasagua', 'name': 'Patasagua', 'lat': -16.4452010, 'lng': -71.6059694,
     'osm': 'Patasagua Bajo (hamlet, OSM)', 'servedBy': ['P1 (propuesta)'],
     'note': 'Mencionado con dificultades de cobertura en Diario El Pueblo (12/08/2024).'},
    {'id': 'alto-san-jose', 'name': 'Alto San José', 'lat': -16.4391939, 'lng': -71.5978298,
     'osm': 'Alto San José (neighbourhood, OSM)', 'servedBy': ['P1 (propuesta)', 'T26 cercana (Plaza San José)'],
     'note': 'Mencionado con dificultades de cobertura en Diario El Pueblo (12/08/2024).'},
    {'id': 'santa-teresa', 'name': 'Santa Teresa', 'lat': -16.4428922, 'lng': -71.5989750,
     'osm': 'Santa Teresa (neighbourhood, OSM)', 'servedBy': ['P1 (propuesta)'],
     'note': 'Mencionado con dificultades de cobertura en Diario El Pueblo (12/08/2024).'},
    {'id': 'las-penas', 'name': 'Las Peñas', 'lat': -16.4585991, 'lng': -71.5998496,
     'osm': 'Virgen de las Peñas (neighbourhood, OSM)', 'servedBy': ['T28 (paradero documentado «Virgen de las Peñas»)'],
     'note': 'Mencionado en Diario El Pueblo (12/08/2024). La correspondencia entre «Las Peñas» y el sector OSM «Virgen de las Peñas» está pendiente de confirmación.'},
]

feat = boundary['features'][0]
bgeom = feat['geometry']
rings = bgeom['coordinates'] if bgeom['type'] == 'Polygon' else bgeom['coordinates'][0]
boundary_latlng = [[round(c[1], 5), round(c[0], 5)] for c in rings[0]]

sources = [
    {'id': 'wr-t21', 'name': 'WikiRoutes — Ruta T21, Arequipa', 'url': 'https://wikiroutes.info/es/arequipa?routes=65160', 'type': 'colaborativa', 'consulted': FECHA,
     'scope': 'Itinerario, paraderos y coordenadas publicados. No sustituye resolución ni padrón oficial de la MPA.'},
    {'id': 'wr-t26', 'name': 'WikiRoutes — Ruta T26, Arequipa', 'url': 'https://wikiroutes.info/es/arequipa?routes=64701', 'type': 'colaborativa', 'consulted': FECHA,
     'scope': 'Itinerario, paraderos y coordenadas publicados. Requiere confirmación oficial.'},
    {'id': 'wr-t28', 'name': 'WikiRoutes — Ruta T28, Arequipa', 'url': 'https://wikiroutes.info/es/arequipa?routes=64741', 'type': 'colaborativa', 'consulted': FECHA,
     'scope': 'Itinerario, paraderos y coordenadas publicados. Incluye sectores de Uchumayo (Congata, Cerro Verde).'},
    {'id': 'elpueblo', 'name': 'Diario El Pueblo — «Tiabaya demanda mayor participación ante falta de transporte en su jurisdicción» (12/08/2024)', 'url': 'https://diarioelpueblo.com.pe/2024/08/12/tiabaya-demanda-mayor-participacion-ante-falta-de-transporte-en-su-jurisdiccion/', 'type': 'periodistica', 'consulted': FECHA,
     'scope': 'Reporte periodístico de 2024: ~78 unidades habilitadas, 50–60 operando, sectores con dificultades. No es un censo actual.'},
    {'id': 'mpa-044', 'name': 'Municipalidad Provincial de Arequipa — Acuerdo de Concejo N.° 044-2023-MPA', 'url': 'https://www.gob.pe/institucion/muniarequipa/normas-legales/5457321-044-2023-mpa', 'type': 'oficial', 'consulted': FECHA,
     'scope': 'Convenio de cooperación MPA – Municipalidad Distrital de Tiabaya en fiscalización del transporte. No define rutas.'},
    {'id': 'mtc-mapas', 'name': 'MTC — Mapas de rutas departamentales y vecinales', 'url': 'https://portal.mtc.gob.pe/transportes/caminos/normas_carreteras/mapa-ruta-distrital.html', 'type': 'oficial', 'consulted': FECHA,
     'scope': 'Referencia cartográfica de red vial. No contiene recorridos de transporte urbano.'},
    {'id': 'mtc-ar115', 'name': 'MTC — Mapa vial AR-115: Emp. PE-34 A (Dv. Tiabaya)–Tiabaya–Sachaca–Emp. PE-34 C', 'url': 'https://portal.mtc.gob.pe/transportes/caminos/normas_carreteras/Mapas%20RVD/Arequipa/AR-115.pdf', 'type': 'oficial', 'consulted': FECHA,
     'scope': 'Red vial regional; no reemplaza cartografía urbana detallada.'},
    {'id': 'osm', 'name': 'OpenStreetMap — cartografía base y red vial', 'url': 'https://www.openstreetmap.org/', 'type': 'cartografica', 'consulted': FECHA,
     'scope': 'Teselas del mapa, límite distrital referencial, geocodificación (Nominatim). © colaboradores de OpenStreetMap, ODbL.'},
    {'id': 'osrm', 'name': 'Project OSRM — servicio público de enrutamiento sobre OSM', 'url': 'https://project-osrm.org/', 'type': 'cartografica', 'consulted': FECHA,
     'scope': 'Cálculo del trazado entre paraderos consecutivos siguiendo calles existentes. El trazado real puede diferir.'},
    {'id': 'smartbus', 'name': 'SmartBus — Rutas de transporte público de Arequipa', 'url': 'https://smartbus.app/pe/arequipa', 'type': 'colaborativa', 'consulted': FECHA,
     'scope': 'Referencia complementaria; no se utilizó como fuente de datos del prototipo.'},
    {'id': 'uchumayo', 'name': 'Municipalidad Distrital de Uchumayo — coordinación de transporte y Congata', 'url': 'https://muniuchumayo.gob.pe/trabajando-juntos-por-un-transporte-mas-eficiente-y-seguro/', 'type': 'oficial', 'consulted': FECHA,
     'scope': 'Contexto: Congata pertenece a Uchumayo, no a Tiabaya.'},
]

for s in stops.values():
    # rutas únicas para mostrar
    s['routes'] = sorted(set(x['routeId'] for x in s['served']))

network = {
    'generated': FECHA,
    'center': [-16.4497, -71.5914],
    'routes': routes,
    'stops': sorted(stops.values(), key=lambda s: s['name']),
    'sectors': sectors,
    'boundary': boundary_latlng,
    'sources': sources,
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(network, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('rutas', len(routes), 'paraderos', len(stops), 'bytes', os.path.getsize(OUT))
for r in routes:
    for d in r['directions']:
        print(r['id'], d['id'], len(d['stopIds']), 'paraderos', round(d['length']), 'm', 'ultimo', d['stopDist'][-1])
