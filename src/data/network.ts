import raw from './network.json';
import type { Network, Route, Stop } from '../types';

export const network = raw as unknown as Network;

export const routeById = new Map<string, Route>(network.routes.map((r) => [r.id, r]));
export const stopById = new Map<string, Stop>(network.stops.map((s) => [s.id, s]));

export const routeColor = (id: string) => routeById.get(id)?.color ?? '#475569';

/** Destinos que se pueden tomar en el paradero (para distinguir paraderos homónimos a cada lado de la vía). */
export const stopHeadsigns = new Map<string, string[]>();
for (const r of network.routes) {
  for (const d of r.directions) {
    d.stopIds.forEach((sid, i) => {
      if (i === d.stopIds.length - 1) return;
      const arr = stopHeadsigns.get(sid) ?? [];
      const h = r.loop ? 'Circuito P1' : d.headsign.replace(/Terminal Megabus AQP S\.A\.C\. /, 'Terminal ');
      if (!arr.includes(h)) arr.push(h);
      stopHeadsigns.set(sid, arr);
    });
  }
}

export const stopHint = (id: string) => {
  const h = stopHeadsigns.get(id);
  return h && h.length ? `hacia ${h.join(' / ')}` : 'fin de recorrido';
};

export const FEATURED_STOP = 'W1647620'; // Pardo (Plaza de Tiabaya)

export const documentedRoutes = network.routes.filter((r) => r.type === 'documentada');
export const proposedRoutes = network.routes.filter((r) => r.type === 'propuesta');
