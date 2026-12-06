/*
 * Motor de simulación de «Tiabaya en Ruta».
 *
 * - Reloj propio en segundos desde las 00:00 del día simulado (independiente del dispositivo).
 * - Paso fijo de 1 s: el resultado depende solo de (programación, eventos, hora) → reproducible.
 * - Cada ruta se recorre como un ciclo: ida + vuelta (o un circuito). Los vehículos avanzan de
 *   forma continua sobre la geometría, frenan al acercarse a un paradero, se detienen y continúan.
 * - Los eventos (escenarios, retenciones, retiros) quedan registrados con su hora, de modo que
 *   la jornada puede recalcularse desde el inicio con exactamente el mismo resultado.
 */
import type { LatLng, Network, Route } from '../types';
import { cumulative, hash01, pointAt } from './geo';
import { SCENARIOS, type ScenarioDef, type ScenarioId } from './scenarios';

/* ---------------------------------------------------------------- tipos */

export interface RouteConfig {
  enabled: boolean;
  startMin: number; // minutos desde 00:00
  endMin: number;
  headwayMin: number;
  fleet: number;
  speedKmh: number;
  dwellSec: number;
}

export interface CycleStop {
  stopId: string;
  dirIdx: number;
  dirId: string;
  idx: number; // índice dentro del sentido
  dist: number; // distancia (m) desde el inicio del ciclo
  endOfDir: boolean; // último paradero de su sentido (no recibe pasajeros para ese sentido)
  startOfDir: boolean;
  headsign: string;
  schedOffset: number; // segundos programados desde la salida del ciclo
}

export interface RouteRuntime {
  route: Route;
  cfg: RouteConfig;
  cycleLen: number;
  dirOffsets: number[];
  dirCum: number[][];
  stops: CycleStop[];
  cycleSchedTime: number; // s, tiempo programado de un ciclo completo
}

export type VehicleMode = 'terminal' | 'moving' | 'dwell' | 'finished';

export type VehicleStatus =
  | 'en_circulacion'
  | 'en_paradero'
  | 'retrasado'
  | 'detenido_control'
  | 'incidencia'
  | 'fuera_servicio'
  | 'en_terminal'
  | 'fin_servicio';

export const STATUS_LABEL: Record<VehicleStatus, string> = {
  en_circulacion: 'En circulación',
  en_paradero: 'Detenido en paradero',
  retrasado: 'Retrasado',
  detenido_control: 'Pausado desde control',
  incidencia: 'Detenido por incidencia',
  fuera_servicio: 'Fuera de servicio',
  en_terminal: 'En terminal',
  fin_servicio: 'Fin de servicio',
};

export interface Vehicle {
  id: string;
  code: string;
  routeId: string;
  k: number; // índice dentro de la flota
  mode: VehicleMode;
  dist: number; // distancia (m) dentro del ciclo
  speed: number; // m/s
  emaSpeed: number; // velocidad observada suavizada (m/s), como la estimaría un GPS
  nextStop: number; // índice en RouteRuntime.stops
  atStop: number; // índice del paradero donde está detenido (-1 si no)
  dwellLeft: number;
  schedDep: number; // salida programada del ciclo actual (s)
  actualDep: number;
  nextSchedDep: number; // próxima salida programada (s) o Infinity
  holdLeft: number; // s detenido (Infinity = pausa manual)
  holdReason: string;
  manualHold: boolean;
  out: boolean;
  outReason: string;
  cycles: number;
  delay: number; // s (+ retraso / - adelanto) estimado respecto al horario en el próximo paradero
}

export type SimEvent =
  | { t: number; type: 'scenario'; id: ScenarioId }
  | { t: number; type: 'hold'; vid: string }
  | { t: number; type: 'release'; vid: string }
  | { t: number; type: 'withdraw'; vid: string }
  | { t: number; type: 'activate'; vid: string };

type DistOmit<T, K extends keyof any> = T extends unknown ? Omit<T, K> : never;
export type SimEventInput = DistOmit<SimEvent, 't'> & { t?: number };

export interface LogEntry {
  t: number;
  level: 'info' | 'warn' | 'alert';
  text: string;
}

export interface Arrival {
  routeId: string;
  dirId: string;
  headsign: string;
  vehicleId: string;
  vehicleCode: string;
  eta: number; // s hasta la llegada
  scheduled: number; // hora programada (s del día)
  estimated: number; // hora estimada (s del día)
  delay: number; // estimated - scheduled (s)
  atStop: boolean;
  status: VehicleStatus;
  cycleStopIndex: number;
}

/* ---------------------------------------------------------------- constantes */

export const DEMO_START = 7 * 3600; // 07:00:00
export const MIN_LAYOVER = 60; // s mínimo en terminal entre ciclos
export const MID_LAYOVER = 120; // s de regulación en el terminal intermedio (fin de ida)
export const DELAY_THRESHOLD = 180; // s: a partir de aquí se considera «retrasado»
const ACCEL = 1.1; // m/s²
const DECEL_ZONE = 90; // m antes del paradero
const ETA_HORIZON = 2 * 3600; // s
/** Tiempo adicional por frenado y aceleración en cada paradero (calibrado con el propio motor). */
export const STOP_LOSS = 6; // s

export const parseHM = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

export function defaultConfig(route: Route): RouteConfig {
  const d = route.defaults;
  const cfg: RouteConfig = {
    enabled: true,
    startMin: parseHM(d.start),
    endMin: parseHM(d.end),
    headwayMin: d.headway,
    fleet: 1,
    speedKmh: d.speedKmh,
    dwellSec: d.dwellSec,
  };
  cfg.fleet = suggestedFleet(route, cfg);
  return cfg;
}

/** Flota necesaria para cubrir el intervalo: ⌈(tiempo de ciclo + regulación) / intervalo⌉. */
export function suggestedFleet(route: Route, cfg: RouteConfig): number {
  const t = scheduledCycleTime(route, cfg);
  return Math.max(1, Math.ceil((t + MIN_LAYOVER) / (cfg.headwayMin * 60)));
}

export function scheduledCycleTime(route: Route, cfg: RouteConfig): number {
  const v = cfg.speedKmh / 3.6;
  let t = 0;
  route.directions.forEach((d, i) => {
    t += d.length / v + (d.stopIds.length - 1) * cfg.dwellSec;
    if (!route.loop && i < route.directions.length - 1) t += MID_LAYOVER;
  });
  return t;
}

/* ---------------------------------------------------------------- motor */

export class SimulationEngine {
  readonly net: Network;
  time = DEMO_START;
  runtimes = new Map<string, RouteRuntime>();
  vehicles: Vehicle[] = [];
  events: SimEvent[] = [];
  log: LogEntry[] = [];
  scenario: ScenarioDef = SCENARIOS[0];
  configs: Record<string, RouteConfig> = {};
  private dayStart = 0;

  constructor(net: Network, configs?: Record<string, RouteConfig>) {
    this.net = net;
    for (const r of net.routes) this.configs[r.id] = configs?.[r.id] ?? defaultConfig(r);
    this.rebuild(DEMO_START, []);
  }

  /* ---------- construcción ---------- */

  private buildRuntime(route: Route, cfg: RouteConfig): RouteRuntime {
    const v = cfg.speedKmh / 3.6;
    const stops: CycleStop[] = [];
    const dirOffsets: number[] = [];
    const dirCum: number[][] = [];
    let offset = 0;
    let sched = 0;
    let prevDist = 0;
    route.directions.forEach((d, di) => {
      dirOffsets.push(offset);
      dirCum.push(cumulative(d.geometry));
      d.stopIds.forEach((sid, i) => {
        const dist = offset + d.stopDist[i];
        const isStartOfDir = i === 0;
        if (stops.length > 0) {
          const prev = stops[stops.length - 1];
          sched += Math.max(0, dist - prevDist) / v + (dist - prevDist > 1 ? STOP_LOSS : 0);
          sched += prev.endOfDir ? MID_LAYOVER : prev.startOfDir ? 0 : cfg.dwellSec;
        }
        prevDist = dist;
        stops.push({
          stopId: sid,
          dirIdx: di,
          dirId: d.id,
          idx: i,
          dist,
          endOfDir: i === d.stopIds.length - 1,
          startOfDir: isStartOfDir,
          headsign: d.headsign,
          schedOffset: sched,
        });
      });
      offset += d.length;
    });
    const cycleLen = offset;
    // el último paradero del ciclo debe coincidir con el fin del ciclo
    return { route, cfg, cycleLen, dirOffsets, dirCum, stops, cycleSchedTime: sched };
  }

  /** Recalcula la jornada desde el inicio del servicio y reproduce los eventos hasta `until`. */
  rebuild(until: number, events: SimEvent[]) {
    this.runtimes.clear();
    this.vehicles = [];
    this.log = [];
    this.scenario = SCENARIOS[0];
    let earliest = 24 * 3600;
    for (const r of this.net.routes) {
      const cfg = this.configs[r.id];
      const rt = this.buildRuntime(r, cfg);
      this.runtimes.set(r.id, rt);
      if (!cfg.enabled) continue;
      earliest = Math.min(earliest, cfg.startMin * 60);
      const h = cfg.headwayMin * 60;
      for (let k = 0; k < cfg.fleet; k++) {
        const first = cfg.startMin * 60 + k * h;
        this.vehicles.push({
          id: `${r.id}-${String(k + 1).padStart(2, '0')}`,
          code: `${r.code}-${String(k + 1).padStart(2, '0')}`,
          routeId: r.id,
          k,
          mode: first <= cfg.endMin * 60 ? 'terminal' : 'finished',
          dist: 0,
          speed: 0,
          emaSpeed: cfg.speedKmh / 3.6,
          nextStop: 0,
          atStop: -1,
          dwellLeft: 0,
          schedDep: first,
          actualDep: first,
          nextSchedDep: first,
          holdLeft: 0,
          holdReason: '',
          manualHold: false,
          out: false,
          outReason: '',
          cycles: 0,
          delay: 0,
        });
      }
    }
    this.dayStart = Math.min(earliest, until) - 60;
    this.time = this.dayStart;
    this.events = [...events].sort((a, b) => a.t - b.t);
    let ei = 0;
    while (this.time < until) {
      while (ei < this.events.length && this.events[ei].t <= this.time) this.applyEvent(this.events[ei++], false);
      this.step();
    }
    while (ei < this.events.length && this.events[ei].t <= this.time) this.applyEvent(this.events[ei++], false);
    this.refreshDelays();
  }

  setConfig(routeId: string, cfg: RouteConfig) {
    this.configs[routeId] = { ...cfg };
    this.rebuild(this.time, this.events);
  }

  reset(configs?: Record<string, RouteConfig>) {
    if (configs) this.configs = { ...configs };
    this.rebuild(DEMO_START, []);
  }

  /* ---------- eventos ---------- */

  dispatch(e: SimEventInput): SimEvent {
    const ev = { ...e, t: e.t ?? this.time } as SimEvent;
    if (ev.t < this.time) {
      this.rebuild(this.time, [...this.events, ev]);
    } else {
      while (this.time < ev.t) this.step();
      this.events.push(ev);
      this.applyEvent(ev, true);
      this.refreshDelays();
    }
    return ev;
  }

  private addLog(level: LogEntry['level'], text: string) {
    this.log.push({ t: this.time, level, text });
    if (this.log.length > 300) this.log.shift();
  }

  private pickVehicle(routeId: string): Vehicle | undefined {
    const rt = this.runtimes.get(routeId);
    if (!rt) return undefined;
    const cands = this.vehicles.filter((v) => v.routeId === routeId && !v.out && v.mode === 'moving' && v.holdLeft <= 0);
    const mid = cands.filter((v) => v.dist > rt.cycleLen * 0.12 && v.dist < rt.cycleLen * 0.45);
    return (mid[0] ?? cands[0]) as Vehicle | undefined;
  }

  private applyEvent(ev: SimEvent, _live: boolean) {
    const veh = 'vid' in ev ? this.vehicles.find((v) => v.id === ev.vid) : undefined;
    switch (ev.type) {
      case 'scenario': {
        // limpiar efectos del escenario anterior
        for (const v of this.vehicles) {
          if (!v.manualHold && v.holdLeft > 0) {
            v.holdLeft = 0;
            v.holdReason = '';
          }
          if (v.out && v.outReason.startsWith('Escenario')) {
            v.out = false;
            v.outReason = '';
          }
        }
        const sc = SCENARIOS.find((s) => s.id === ev.id) ?? SCENARIOS[0];
        this.scenario = sc;
        this.addLog('info', `Escenario activado: ${sc.name}.`);
        for (const h of sc.holds) {
          const v = this.pickVehicle(h.routeId);
          if (!v) continue;
          const minutes = h.minutes ?? (h.headwayMultiple ?? 1) * this.configs[h.routeId].headwayMin;
          v.holdLeft = Math.round(minutes * 60);
          v.holdReason = h.reason;
          this.addLog('warn', `${v.code}: ${h.reason.toLowerCase()} durante ${Math.round(minutes)} min.`);
        }
        for (const w of sc.withdraw) {
          const v = this.pickVehicle(w.routeId);
          if (!v) continue;
          v.out = true;
          v.outReason = `Escenario: ${w.reason}`;
          v.speed = 0;
          this.addLog('alert', `${v.code} fuera de servicio (${w.reason.toLowerCase()}).`);
        }
        break;
      }
      case 'hold':
        if (veh && !veh.out) {
          veh.manualHold = true;
          veh.holdLeft = Infinity;
          veh.holdReason = 'Pausado desde el centro de control';
          this.addLog('warn', `${veh.code} pausado desde el centro de control.`);
        }
        break;
      case 'release':
        if (veh) {
          veh.manualHold = false;
          veh.holdLeft = 0;
          veh.holdReason = '';
          this.addLog('info', `${veh.code} reanuda su recorrido.`);
        }
        break;
      case 'withdraw':
        if (veh) {
          veh.out = true;
          veh.outReason = 'Retirado desde el centro de control';
          veh.speed = 0;
          veh.manualHold = false;
          veh.holdLeft = 0;
          this.addLog('alert', `${veh.code} retirado de la simulación.`);
        }
        break;
      case 'activate':
        if (veh) {
          veh.out = false;
          veh.outReason = '';
          this.addLog('info', `${veh.code} reactivado.`);
        }
        break;
    }
  }

  /* ---------- dinámica (paso de 1 s) ---------- */

  speedFactor(routeId: string) {
    return this.scenario.speedFactor[routeId] ?? 1;
  }

  step() {
    const t = this.time;
    for (const v of this.vehicles) {
      if (v.out || v.mode === 'finished') continue;
      const rt = this.runtimes.get(v.routeId)!;
      const cfg = rt.cfg;

      if (v.holdLeft > 0) {
        v.speed = 0;
        v.holdLeft -= 1;
        if (v.holdLeft <= 0 && !v.manualHold) {
          v.holdLeft = 0;
          this.addLog('info', `${v.code} retoma su recorrido.`);
          v.holdReason = '';
        }
        continue;
      }

      if (v.mode === 'terminal') {
        if (t >= v.nextSchedDep) {
          v.mode = 'moving';
          v.schedDep = v.nextSchedDep;
          v.actualDep = t;
          v.nextStop = 1;
          v.atStop = -1;
          v.dist = 0;
        }
        continue;
      }

      if (v.mode === 'dwell') {
        v.dwellLeft -= 1;
        if (v.dwellLeft <= 0) {
          v.mode = 'moving';
          v.atStop = -1;
        }
        continue;
      }

      // en movimiento
      const vCruise = (cfg.speedKmh / 3.6) * this.speedFactor(v.routeId);
      const seg = Math.floor(v.dist / 350);
      const varFactor = 0.86 + 0.28 * hash01(v.id, v.cycles, seg);
      let target = vCruise * varFactor;
      const ns = rt.stops[v.nextStop];
      const toStop = ns.dist - v.dist;
      if (toStop < DECEL_ZONE) target = Math.min(target, 2.2 + 0.12 * toStop);
      if (v.speed < target) v.speed = Math.min(target, v.speed + ACCEL);
      else v.speed = Math.max(target, v.speed - ACCEL * 1.6);
      v.emaSpeed = v.emaSpeed + (v.speed - v.emaSpeed) / 90;
      v.dist += v.speed;

      if (v.dist >= ns.dist) {
        v.dist = ns.dist;
        v.speed = 0;
        this.arrive(v, rt, t);
      }
    }
    this.time = t + 1;
    if (this.time % 5 === 0) this.refreshDelays();
  }

  private arrive(v: Vehicle, rt: RouteRuntime, t: number) {
    const cfg = rt.cfg;
    let i = v.nextStop;
    const s = rt.stops[i];
    const isCycleEnd = i === rt.stops.length - 1;
    if (isCycleEnd) {
      // terminal de origen: fin del ciclo y regulación hasta la siguiente salida programada
      v.cycles += 1;
      v.dist = 0;
      v.nextStop = 0;
      v.atStop = -1;
      const next = v.schedDep + cfg.fleet * cfg.headwayMin * 60;
      if (next > cfg.endMin * 60) {
        v.mode = 'finished';
        v.nextSchedDep = Infinity;
        return;
      }
      v.nextSchedDep = Math.max(next, t + MIN_LAYOVER);
      // la salida programada sigue siendo `next`: si sale tarde, arrastra demora
      v.mode = 'terminal';
      v.schedDep = next;
      return;
    }
    let dwell = s.endOfDir ? MID_LAYOVER : cfg.dwellSec * (0.7 + 0.6 * hash01(v.id, v.cycles, i));
    // saltar paraderos coincidentes (inicio del siguiente sentido en el mismo punto)
    v.atStop = i;
    while (i + 1 < rt.stops.length - 1 && rt.stops[i + 1].dist - s.dist < 1) i += 1;
    v.nextStop = i + 1;
    v.mode = 'dwell';
    v.dwellLeft = Math.max(1, Math.round(dwell));
  }

  /* ---------- consultas ---------- */

  runtime(routeId: string) {
    return this.runtimes.get(routeId)!;
  }

  /** Velocidad estimada para ETA: mezcla de velocidad programada y velocidad observada suavizada. */
  estSpeed(v: Vehicle) {
    const rt = this.runtimes.get(v.routeId)!;
    const vs = (rt.cfg.speedKmh / 3.6) * this.speedFactor(v.routeId);
    return Math.max(2, 0.5 * vs + 0.5 * Math.min(v.emaSpeed, vs * 1.2));
  }

  private dwellAt(rt: RouteRuntime, i: number) {
    const s = rt.stops[i];
    if (s.endOfDir) return MID_LAYOVER;
    if (s.startOfDir) return 0;
    return rt.cfg.dwellSec;
  }

  /** Segundos que tardará el vehículo, desde su estado actual, en llegar al paradero j del ciclo actual. */
  private timeInCycle(v: Vehicle, rt: RouteRuntime, j: number, ve: number): number {
    let t = Number.isFinite(v.holdLeft) ? Math.max(0, v.holdLeft) : 0;
    let pos: number;
    let k: number;
    if (v.mode === 'dwell') {
      if (j <= v.atStop || rt.stops[j].dist - rt.stops[v.atStop].dist < 1) return t + (j === v.atStop ? 0 : v.dwellLeft);
      t += v.dwellLeft;
      pos = rt.stops[v.atStop].dist;
      k = v.nextStop;
    } else {
      pos = v.dist;
      k = v.nextStop;
    }
    for (; k <= j; k++) {
      const d = rt.stops[k].dist;
      t += Math.max(0, d - pos) / ve + (d - pos > 1 ? STOP_LOSS * Math.min(1, (d - pos) / DECEL_ZONE) : 0);
      pos = d;
      if (k < j) t += this.dwellAt(rt, k);
    }
    return t;
  }

  /** Segundos desde la salida del terminal hasta el paradero j, a velocidad ve. */
  private timeFromStart(rt: RouteRuntime, j: number, ve: number) {
    let t = 0;
    let pos = 0;
    for (let k = 1; k <= j; k++) {
      const d = rt.stops[k].dist;
      t += (d - pos) / ve + (d - pos > 1 ? STOP_LOSS : 0);
      pos = d;
      if (k < j) t += this.dwellAt(rt, k);
    }
    return t;
  }

  /** Próximas llegadas del vehículo al paradero j del ciclo (máx. 2 pasadas). */
  private arrivalsFor(v: Vehicle, rt: RouteRuntime, j: number): { eta: number; scheduled: number; atStop: boolean }[] {
    const out: { eta: number; scheduled: number; atStop: boolean }[] = [];
    if (v.out || v.mode === 'finished' || v.manualHold) return out;
    const ve = this.estSpeed(v);
    const h = rt.cfg.fleet * rt.cfg.headwayMin * 60;
    const endSec = rt.cfg.endMin * 60;
    const last = rt.stops.length - 1;
    if (v.mode === 'terminal') {
      const dep = v.nextSchedDep;
      if (!Number.isFinite(dep)) return out;
      const hold = Number.isFinite(v.holdLeft) ? Math.max(0, v.holdLeft) : 0;
      const wait = Math.max(dep - this.time, hold);
      out.push({ eta: wait + this.timeFromStart(rt, j, ve), scheduled: v.schedDep + rt.stops[j].schedOffset, atStop: false });
      return out;
    }
    const ahead = v.mode === 'dwell' ? j >= v.atStop : j >= v.nextStop;
    if (ahead) {
      const eta = this.timeInCycle(v, rt, j, ve);
      out.push({ eta, scheduled: v.schedDep + rt.stops[j].schedOffset, atStop: v.mode === 'dwell' && (j === v.atStop || (j > v.atStop && j < v.nextStop)) });
    }
    // siguiente ciclo
    const toEnd = this.timeInCycle(v, rt, last, ve);
    const nextSched = v.schedDep + h;
    if (nextSched <= endSec) {
      const dep = Math.max(nextSched, this.time + toEnd + MIN_LAYOVER);
      out.push({ eta: dep - this.time + this.timeFromStart(rt, j, ve), scheduled: nextSched + rt.stops[j].schedOffset, atStop: false });
    }
    return out;
  }

  status(v: Vehicle): VehicleStatus {
    if (v.out) return 'fuera_servicio';
    if (v.mode === 'finished') return 'fin_servicio';
    if (v.manualHold) return 'detenido_control';
    if (v.holdLeft > 0) return 'incidencia';
    if (v.mode === 'terminal') return v.delay > DELAY_THRESHOLD ? 'retrasado' : 'en_terminal';
    if (v.delay > DELAY_THRESHOLD) return 'retrasado';
    if (v.mode === 'dwell') return 'en_paradero';
    return 'en_circulacion';
  }

  /** Demora estimada respecto al horario en el próximo paradero de cada unidad. */
  refreshDelays() {
    for (const v of this.vehicles) {
      if (v.out || v.mode === 'finished') {
        continue;
      }
      const rt = this.runtimes.get(v.routeId)!;
      if (v.mode === 'terminal') {
        const hold = Number.isFinite(v.holdLeft) ? Math.max(0, v.holdLeft) : 0;
        v.delay = Math.max(0, Math.max(v.nextSchedDep, this.time + hold) - v.schedDep);
        continue;
      }
      const j = v.mode === 'dwell' ? Math.min(v.nextStop, rt.stops.length - 1) : v.nextStop;
      const eta = v.manualHold ? 0 : this.timeInCycle(v, rt, j, this.estSpeed(v));
      v.delay = this.time + eta - (v.schedDep + rt.stops[j].schedOffset);
    }
  }

  /** Próximas llegadas a un paradero, para todas las rutas y sentidos que lo sirven. */
  arrivalsAt(stopId: string, horizon = ETA_HORIZON): Arrival[] {
    const res: Arrival[] = [];
    for (const rt of this.runtimes.values()) {
      if (!rt.cfg.enabled) continue;
      rt.stops.forEach((s, j) => {
        if (s.stopId !== stopId) return;
        // último paradero de un sentido: allí termina el viaje (en circuitos, la salida se cuenta en j = 0)
        if (s.endOfDir) return;
        for (const v of this.vehicles) {
          if (v.routeId !== rt.route.id) continue;
          for (const a of this.arrivalsFor(v, rt, j)) {
            if (a.eta > horizon) continue;
            const estimated = this.time + a.eta;
            res.push({
              routeId: rt.route.id,
              dirId: s.dirId,
              headsign: rt.route.loop ? rt.route.directions[0].headsign : s.headsign,
              vehicleId: v.id,
              vehicleCode: v.code,
              eta: a.eta,
              scheduled: a.scheduled,
              estimated,
              delay: estimated - a.scheduled,
              atStop: a.atStop,
              status: this.status(v),
              cycleStopIndex: j,
            });
          }
        }
      });
    }
    // eliminar duplicados (misma unidad, misma pasada)
    res.sort((a, b) => a.eta - b.eta);
    const seen = new Set<string>();
    return res.filter((a) => {
      const key = `${a.vehicleId}|${a.cycleStopIndex}|${Math.round(a.scheduled)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /** Posición geográfica de un vehículo (con interpolación sub-segundo `frac`). */
  position(v: Vehicle, frac = 0): { p: LatLng; bearing: number; dirIdx: number } {
    const rt = this.runtimes.get(v.routeId)!;
    let d = v.dist;
    if (v.mode === 'moving' && v.holdLeft <= 0 && !v.out) d = Math.min(d + v.speed * frac, rt.stops[v.nextStop].dist);
    let di = 0;
    for (let i = rt.dirOffsets.length - 1; i >= 0; i--) {
      if (d >= rt.dirOffsets[i]) {
        di = i;
        break;
      }
    }
    const dir = rt.route.directions[di];
    const { p, bearing } = pointAt(dir.geometry, rt.dirCum[di], d - rt.dirOffsets[di]);
    return { p, bearing, dirIdx: di };
  }

  nextStopOf(v: Vehicle): CycleStop | undefined {
    if (v.mode === 'finished' || v.out) return undefined;
    const rt = this.runtimes.get(v.routeId)!;
    if (v.mode === 'terminal') return rt.stops[0];
    return rt.stops[v.nextStop];
  }

  /** ETA (s) y hora programada al próximo paradero de la unidad. */
  nextStopTiming(v: Vehicle): { eta: number; scheduled: number } | undefined {
    const rt = this.runtimes.get(v.routeId)!;
    if (v.out || v.mode === 'finished') return undefined;
    if (v.mode === 'terminal') return { eta: Math.max(0, v.nextSchedDep - this.time), scheduled: v.schedDep };
    const j = v.nextStop;
    const eta = v.manualHold ? Infinity : this.timeInCycle(v, rt, j, this.estSpeed(v));
    return { eta, scheduled: v.schedDep + rt.stops[j].schedOffset };
  }

  /** Recorrido del sentido actual del vehículo. */
  directionOf(v: Vehicle) {
    const rt = this.runtimes.get(v.routeId)!;
    if (v.mode === 'terminal' || v.mode === 'finished') return rt.route.directions[0];
    const s = rt.stops[Math.min(v.mode === 'dwell' ? v.atStop : v.nextStop, rt.stops.length - 1)];
    return rt.route.directions[s.dirIdx];
  }

  /** Programación (salidas) de una ruta. */
  departures(routeId: string): number[] {
    const cfg = this.configs[routeId];
    const out: number[] = [];
    for (let t = cfg.startMin * 60; t <= cfg.endMin * 60; t += cfg.headwayMin * 60) out.push(t);
    return out;
  }
}
