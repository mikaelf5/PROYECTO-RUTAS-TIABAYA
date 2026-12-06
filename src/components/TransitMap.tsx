import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { network, routeById, stopById } from '../data/network';
import { store } from '../sim/store';
import type { VehicleStatus } from '../sim/engine';
import type { LatLng, Stop } from '../types';

export type StatusFilter = 'todos' | 'circulacion' | 'retrasados' | 'detenidos' | 'fuera';

export interface MapFilters {
  routes: Set<string>;
  dir: 'todos' | 'ida' | 'vuelta';
  status: StatusFilter;
  showStops: boolean;
  showSectors: boolean;
  showBoundary: boolean;
}

export const defaultFilters = (): MapFilters => ({
  routes: new Set(network.routes.map((r) => r.id)),
  dir: 'todos',
  status: 'todos',
  showStops: true,
  showSectors: true,
  showBoundary: true,
});

interface Props {
  filters?: MapFilters;
  focusRouteId?: string | null;
  selectedStopId?: string | null;
  selectedVehicleId?: string | null;
  onSelectStop?: (id: string) => void;
  onSelectVehicle?: (id: string) => void;
  onSelectRoute?: (id: string) => void;
  /** Encuadre inicial: 'tiabaya' (distrito) o 'red' (todas las rutas). */
  initialView?: 'tiabaya' | 'red';
  compact?: boolean;
  className?: string;
}

function inPolygon(p: LatLng, poly: LatLng[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    if (yi > p[0] !== yj > p[0] && p[1] < ((xj - xi) * (p[0] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Encuadre de Tiabaya: paraderos situados dentro del límite distrital (OSM). */
const TIABAYA_BOUNDS = L.latLngBounds(
  network.stops.filter((s) => inPolygon([s.lat, s.lng], network.boundary)).map((s) => [s.lat, s.lng] as L.LatLngTuple),
);

function statusMatches(s: VehicleStatus, f: StatusFilter) {
  switch (f) {
    case 'todos':
      return true;
    case 'circulacion':
      return s === 'en_circulacion' || s === 'en_paradero';
    case 'retrasados':
      return s === 'retrasado';
    case 'detenidos':
      return s === 'detenido_control' || s === 'incidencia' || s === 'en_terminal';
    case 'fuera':
      return s === 'fuera_servicio';
  }
}

function vehicleIcon(code: string, color: string, status: VehicleStatus, bearing: number, selected: boolean) {
  const cls = ['veh', `veh--${status}`, selected ? 'veh--sel' : ''].join(' ');
  return L.divIcon({
    className: 'veh-wrap',
    iconSize: [0, 0],
    html: `<div class="${cls}" style="--c:${color}"><span class="veh__arrow" style="transform:rotate(${Math.round(bearing)}deg)"></span><span class="veh__body"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v9a2 2 0 0 1-1 1.7V19a1 1 0 0 1-2 0v-1H8v1a1 1 0 0 1-2 0v-1.3A2 2 0 0 1 5 16Zm2-8v4h10V8H7Zm1.5 6.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm7 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" fill="currentColor"/></svg>${code}</span></div>`,
  });
}

function stopStyle(s: Stop, selected: boolean, dim: boolean): L.CircleMarkerOptions {
  const proposed = s.precision === 'propuesta';
  return {
    radius: selected ? 9 : proposed ? 6 : 4.5,
    color: selected ? '#0B3C5D' : proposed ? '#C2410C' : '#0F2233',
    weight: selected ? 3 : 1.5,
    fillColor: selected ? '#F2B134' : '#FFFFFF',
    fillOpacity: dim ? 0.35 : 1,
    opacity: dim ? 0.35 : 1,
    dashArray: proposed ? '2 2' : undefined,
  };
}

export default function TransitMap({
  filters,
  focusRouteId,
  selectedStopId,
  selectedVehicleId,
  onSelectStop,
  onSelectVehicle,
  onSelectRoute,
  initialView = 'tiabaya',
  compact,
  className,
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map>();
  /** Encuadre deseado; se vuelve a aplicar al cambiar el tamaño mientras el usuario no mueva el mapa. */
  const target = useRef<{ bounds?: L.LatLngBounds; center?: L.LatLngExpression; zoom?: number }>({});
  const userMoved = useRef(false);
  const applyTarget = () => {
    const map = mapRef.current;
    if (!map) return;
    const t = target.current;
    if (t.bounds) map.fitBounds(t.bounds, { padding: [24, 24], animate: false });
    else if (t.center) map.setView(t.center, t.zoom ?? 15, { animate: false });
  };
  const setTarget = (t: typeof target.current) => {
    target.current = t;
    userMoved.current = false;
    applyTarget();
  };
  const layers = useRef<{
    routes: Map<string, L.Polyline[]>;
    stops: Map<string, L.CircleMarker>;
    stopLayer: L.LayerGroup;
    sectorLayer: L.LayerGroup;
    boundary: L.Polygon;
    vehicles: Map<string, { m: L.Marker; key: string }>;
  }>();
  const props = useRef({ filters, focusRouteId, selectedStopId, selectedVehicleId, onSelectStop, onSelectVehicle, onSelectRoute });
  props.current = { filters, focusRouteId, selectedStopId, selectedVehicleId, onSelectStop, onSelectVehicle, onSelectRoute };

  /* ---------- creación del mapa ---------- */
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: !compact,
      preferCanvas: false,
    });
    mapRef.current = map;
    // Teselas Esri "Light Gray Canvas": no piden clave y funcionan desde cualquier dominio
    // y también al abrir el archivo HTML directamente (file://).
    const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
    L.tileLayer(esri + 'World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxNativeZoom: 16,
      maxZoom: 20,
      attribution:
        'Mapa base &copy; <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, HERE, Garmin, &copy; colaboradores de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map);
    L.tileLayer(esri + 'World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
      maxNativeZoom: 16,
      maxZoom: 20,
    }).addTo(map);
    const zoomClass = () => el.current?.classList.toggle('z-low', map.getZoom() < 14);
    map.on('zoomend', zoomClass);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');

    const boundary = L.polygon(network.boundary as L.LatLngExpression[], {
      color: '#0B3C5D',
      weight: 2,
      dashArray: '6 6',
      fillColor: '#0B3C5D',
      fillOpacity: 0.04,
      interactive: false,
    }).addTo(map);

    const sectorLayer = L.layerGroup().addTo(map);
    for (const s of network.sectors) {
      L.circle([s.lat, s.lng], {
        radius: 260,
        color: '#C98A06',
        weight: 1.5,
        dashArray: '4 4',
        fillColor: '#F2B134',
        fillOpacity: 0.12,
      })
        .bindTooltip(`<strong>${s.name}</strong><br/>Sector con dificultades de cobertura reportadas (El Pueblo, 2024)`, { sticky: true })
        .addTo(sectorLayer);
      L.marker([s.lat, s.lng], {
        icon: L.divIcon({ className: 'sector-label', html: `<span>${s.name}</span>`, iconSize: [0, 0] }),
        interactive: false,
      }).addTo(sectorLayer);
    }

    const routes = new Map<string, L.Polyline[]>();
    for (const r of network.routes) {
      const lines: L.Polyline[] = [];
      r.directions.forEach((d) => {
        const casing = L.polyline(d.geometry as L.LatLngExpression[], { color: '#ffffff', weight: 7, opacity: 0.9, interactive: false });
        const line = L.polyline(d.geometry as L.LatLngExpression[], {
          color: r.color,
          weight: 4,
          opacity: 0.85,
          dashArray: r.type === 'propuesta' ? '10 8' : undefined,
        });
        line.bindTooltip(
          `<strong>${r.code}</strong> · ${d.label}<br/><em>${r.type === 'propuesta' ? 'PROPUESTA — NO OFICIAL' : 'Ruta documentada (fuente colaborativa)'}</em>`,
          { sticky: true },
        );
        line.on('click', () => props.current.onSelectRoute?.(r.id));
        casing.addTo(map);
        line.addTo(map);
        lines.push(casing, line);
      });
      routes.set(r.id, lines);
    }

    const stopLayer = L.layerGroup().addTo(map);
    const stops = new Map<string, L.CircleMarker>();
    for (const s of network.stops) {
      const m = L.circleMarker([s.lat, s.lng], stopStyle(s, false, false));
      m.bindTooltip(`${s.name}${s.precision === 'propuesta' ? ' — propuesto' : ''}`, { direction: 'top', offset: [0, -4] });
      m.on('click', () => props.current.onSelectStop?.(s.id));
      m.addTo(stopLayer);
      stops.set(s.id, m);
    }

    layers.current = { routes, stops, stopLayer, sectorLayer, boundary, vehicles: new Map() };

    if (initialView === 'red') {
      const all = L.latLngBounds([]);
      network.routes.forEach((r) => r.directions.forEach((d) => d.geometry.forEach((p) => all.extend(p as L.LatLngExpression))));
      target.current = { bounds: all };
    } else {
      target.current = { bounds: TIABAYA_BOUNDS.pad(0.08) };
    }
    applyTarget();
    zoomClass();
    map.on('dragstart', () => (userMoved.current = true));
    map.getContainer().addEventListener('wheel', () => (userMoved.current = true), { passive: true });
    map.zoomControl.getContainer()?.addEventListener('click', () => (userMoved.current = true));

    // vehículos: actualización por cuadro
    let lastIconRefresh = 0;
    const off = store.onFrame((frac) => {
      const L_ = layers.current!;
      const now = performance.now();
      const refreshIcons = now - lastIconRefresh > 400;
      if (refreshIcons) lastIconRefresh = now;
      const f = props.current.filters;
      const vs = store.provider.vehicles(frac);
      const seen = new Set<string>();
      for (const v of vs) {
        const r = routeById.get(v.routeId)!;
        const visible =
          (!f || (f.routes.has(v.routeId) && (f.dir === 'todos' || v.dirId === f.dir || v.dirId === 'circuito') && statusMatches(v.status, f.status))) &&
          v.status !== 'fin_servicio';
        if (!visible) continue;
        seen.add(v.id);
        const sel = props.current.selectedVehicleId === v.id;
        const key = `${v.status}|${Math.round(v.bearing / 15)}|${sel}`;
        let entry = L_.vehicles.get(v.id);
        if (!entry) {
          const m = L.marker(v.position as L.LatLngExpression, {
            icon: vehicleIcon(r.code, r.color, v.status, v.bearing, sel),
            zIndexOffset: 1000,
            keyboard: false,
          });
          m.on('click', () => props.current.onSelectVehicle?.(v.id));
          m.bindTooltip(() => {
            const cur = store.provider.vehicles().find((x) => x.id === v.id);
            return cur ? `<strong>${cur.code}</strong> → ${cur.headsign}<br/>${cur.statusLabel}` : v.code;
          }, { direction: 'top', offset: [0, -14] });
          m.addTo(map);
          entry = { m, key };
          L_.vehicles.set(v.id, entry);
        } else {
          entry.m.setLatLng(v.position as L.LatLngExpression);
          if (refreshIcons && entry.key !== key) {
            entry.m.setIcon(vehicleIcon(r.code, r.color, v.status, v.bearing, sel));
            entry.key = key;
          }
        }
      }
      for (const [id, e] of L_.vehicles) {
        if (!seen.has(id)) {
          e.m.remove();
          L_.vehicles.delete(id);
        }
      }
    });

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      if (!userMoved.current) applyTarget();
    });
    ro.observe(el.current);

    return () => {
      off();
      ro.disconnect();
      map.remove();
      mapRef.current = undefined;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- filtros y resaltado ---------- */
  useEffect(() => {
    const map = mapRef.current;
    const ly = layers.current;
    if (!map || !ly) return;
    const f = filters ?? defaultFilters();
    for (const r of network.routes) {
      const lines = ly.routes.get(r.id)!;
      const show = f.routes.has(r.id);
      r.directions.forEach((d, i) => {
        const casing = lines[i * 2];
        const line = lines[i * 2 + 1];
        const dirOk = f.dir === 'todos' || d.id === f.dir || d.id === 'circuito';
        const visible = show && dirOk;
        for (const l of [casing, line]) {
          if (visible && !map.hasLayer(l)) l.addTo(map);
          if (!visible && map.hasLayer(l)) l.remove();
        }
        const dim = focusRouteId && focusRouteId !== r.id;
        line.setStyle({ opacity: dim ? 0.18 : 0.9, weight: focusRouteId === r.id ? 6 : 4 });
        casing.setStyle({ opacity: dim ? 0.2 : 0.9, weight: focusRouteId === r.id ? 10 : 7 });
        if (focusRouteId === r.id && visible) line.bringToFront();
      });
    }
    const focusStops = focusRouteId ? new Set(routeById.get(focusRouteId)!.directions.flatMap((d) => d.stopIds)) : null;
    for (const [id, m] of ly.stops) {
      const s = stopById.get(id)!;
      const onVisibleRoute = s.routes.some((r) => f.routes.has(r));
      const visible = f.showStops && onVisibleRoute;
      if (visible && !ly.stopLayer.hasLayer(m)) m.addTo(ly.stopLayer);
      if (!visible && ly.stopLayer.hasLayer(m)) ly.stopLayer.removeLayer(m);
      m.setStyle(stopStyle(s, id === selectedStopId, !!focusStops && !focusStops.has(id)));
      if (id === selectedStopId) m.bringToFront();
    }
    if (f.showSectors && !map.hasLayer(ly.sectorLayer)) ly.sectorLayer.addTo(map);
    if (!f.showSectors && map.hasLayer(ly.sectorLayer)) ly.sectorLayer.remove();
    if (f.showBoundary && !map.hasLayer(ly.boundary)) ly.boundary.addTo(map);
    if (!f.showBoundary && map.hasLayer(ly.boundary)) ly.boundary.remove();
  }, [filters, focusRouteId, selectedStopId]);

  /* ---------- encuadres ---------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusRouteId) return;
    const r = routeById.get(focusRouteId);
    if (!r) return;
    const b = L.latLngBounds([]);
    r.directions.forEach((d) => d.geometry.forEach((p) => b.extend(p as L.LatLngExpression)));
    setTarget({ bounds: b });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRouteId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedStopId) return;
    const s = stopById.get(selectedStopId);
    if (s) setTarget({ center: [s.lat, s.lng] as LatLng, zoom: Math.max(map.getZoom(), compact ? 15 : 16) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStopId, compact]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedVehicleId) return;
    const v = store.provider.vehicles().find((x) => x.id === selectedVehicleId);
    if (v) setTarget({ center: v.position as L.LatLngExpression, zoom: Math.max(map.getZoom(), 15) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVehicleId]);

  return <div ref={el} className={`map ${className ?? ''}`} role="application" aria-label="Mapa interactivo de rutas, paraderos y vehículos simulados" />;
}
