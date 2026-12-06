import { STATUS_LABEL, type SimulationEngine } from '../sim/engine';
import type { TransitDataProvider, VehicleSnapshot } from './types';

/** Proveedor de datos basado en el motor de simulación local (GPS ficticio). */
export class SimulationDataProvider implements TransitDataProvider {
  readonly origin = 'simulacion' as const;
  readonly description = 'Posiciones GPS simuladas por el motor local del navegador (datos ficticios).';

  constructor(private engine: () => SimulationEngine) {}

  now() {
    return this.engine().time;
  }

  vehicles(frac = 0): VehicleSnapshot[] {
    const e = this.engine();
    return e.vehicles.map((v) => {
      const pos = e.position(v, frac);
      const dir = e.directionOf(v);
      const ns = e.nextStopOf(v);
      const timing = e.nextStopTiming(v);
      const status = e.status(v);
      return {
        id: v.id,
        code: v.code,
        routeId: v.routeId,
        dirId: dir.id,
        headsign: dir.headsign,
        position: pos.p,
        bearing: pos.bearing,
        speedKmh: v.speed * 3.6,
        status,
        statusLabel: STATUS_LABEL[status],
        nextStopId: ns?.stopId,
        nextStopEta: timing?.eta,
        nextStopScheduled: timing?.scheduled,
        delay: v.delay,
        reason: v.out ? v.outReason : v.holdReason || undefined,
        origin: 'simulacion',
        timestamp: e.time,
      };
    });
  }

  arrivals(stopId: string) {
    return this.engine().arrivalsAt(stopId);
  }
}
