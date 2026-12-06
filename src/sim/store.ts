/*
 * Estado centralizado: un único motor de simulación compartido por mapa, consultas,
 * panel electrónico y centro de control. Si se abre el panel en otra ventana del mismo
 * navegador, las pestañas se sincronizan por BroadcastChannel (mismos eventos + misma hora).
 */
import { useEffect, useReducer } from 'react';
import { network } from '../data/network';
import { SimulationDataProvider } from '../providers/SimulationDataProvider';
import type { TransitDataProvider } from '../providers/types';
import { DEMO_START, defaultConfig, SimulationEngine, type RouteConfig, type SimEvent } from './engine';
import type { ScenarioId } from './scenarios';

export const SPEEDS = [1, 2, 5, 10] as const;
const CFG_KEY = 'tiabaya-en-ruta:programacion:v1';

type Op =
  | { op: 'play' }
  | { op: 'pause' }
  | { op: 'speed'; value: number }
  | { op: 'reset' }
  | { op: 'goto'; t: number }
  | { op: 'event'; ev: SimEvent }
  | { op: 'config'; routeId: string; cfg: RouteConfig }
  | { op: 'configs'; cfgs: Record<string, RouteConfig> };

type Msg =
  | { type: 'hello'; id: string }
  | { type: 'state'; to: string; born: number; cfgs: Record<string, RouteConfig>; events: SimEvent[]; time: number; running: boolean; speed: number; started: boolean }
  | { type: 'op'; id: string; op: Op }
  | { type: 'clock'; id: string; born: number; time: number; running: boolean; speed: number };

function loadConfigs(): Record<string, RouteConfig> | undefined {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (!raw) return undefined;
    const cfgs = JSON.parse(raw) as Record<string, RouteConfig>;
    if (network.routes.every((r) => cfgs[r.id])) return cfgs;
  } catch {
    /* almacenamiento no disponible */
  }
  return undefined;
}

function saveConfigs(cfgs: Record<string, RouteConfig>) {
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify(cfgs));
  } catch {
    /* sin almacenamiento: la programación vive solo en esta sesión */
  }
}

class SimStore {
  engine: SimulationEngine;
  provider: TransitDataProvider;
  running = false;
  started = false;
  speed = 1;
  frac = 0;
  private acc = 0;
  private last = 0;
  private listeners = new Set<() => void>();
  private frameListeners = new Set<(frac: number) => void>();
  private id = Math.random().toString(36).slice(2);
  private born = Date.now();
  private leaderBorn = Infinity;
  private channel?: BroadcastChannel;
  private gotState = false;

  constructor() {
    this.engine = new SimulationEngine(network, loadConfigs());
    this.provider = new SimulationDataProvider(() => this.engine);
    if (typeof window !== 'undefined') {
      requestAnimationFrame(this.loop);
      this.setupSync();
    }
  }

  /* ---------- bucle de animación ---------- */

  private loop = (ts: number) => {
    const dt = this.last ? Math.min(1, (ts - this.last) / 1000) : 0;
    this.last = ts;
    if (this.running) {
      this.acc += dt * this.speed;
      let n = 0;
      while (this.acc >= 1 && n < 120) {
        this.engine.step();
        this.acc -= 1;
        n++;
      }
      if (this.acc > 5) this.acc = 0;
      this.frac = this.acc;
    }
    for (const f of this.frameListeners) f(this.frac);
    requestAnimationFrame(this.loop);
  };

  /* ---------- suscripciones ---------- */

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  onFrame(fn: (frac: number) => void) {
    this.frameListeners.add(fn);
    return () => void this.frameListeners.delete(fn);
  }

  private emit() {
    for (const f of this.listeners) f();
  }

  /* ---------- operaciones (locales + difundidas) ---------- */

  private apply(o: Op) {
    const e = this.engine;
    switch (o.op) {
      case 'play':
        this.running = true;
        this.started = true;
        break;
      case 'pause':
        this.running = false;
        break;
      case 'speed':
        this.speed = o.value;
        break;
      case 'reset':
        this.running = false;
        this.started = false;
        this.acc = 0;
        this.frac = 0;
        e.reset();
        break;
      case 'goto':
        if (o.t >= e.time) {
          while (e.time < o.t) e.step();
          e.refreshDelays();
        } else e.rebuild(o.t, e.events.filter((x) => x.t <= o.t));
        this.acc = 0;
        this.frac = 0;
        break;
      case 'event':
        e.dispatch(o.ev);
        break;
      case 'config':
        e.setConfig(o.routeId, o.cfg);
        saveConfigs(e.configs);
        break;
      case 'configs':
        e.configs = { ...o.cfgs };
        e.rebuild(e.time, e.events);
        saveConfigs(e.configs);
        break;
    }
    this.emit();
  }

  private run(o: Op) {
    this.apply(o);
    this.channel?.postMessage({ type: 'op', id: this.id, op: o } satisfies Msg);
  }

  play = () => this.run({ op: 'play' });
  pause = () => this.run({ op: 'pause' });
  toggle = () => (this.running ? this.pause() : this.play());
  setSpeed = (value: number) => this.run({ op: 'speed', value });
  reset = () => this.run({ op: 'reset' });
  advance = (sec: number) => this.run({ op: 'goto', t: this.engine.time + sec });
  goto = (t: number) => this.run({ op: 'goto', t });
  setScenario = (id: ScenarioId) => this.run({ op: 'event', ev: { t: this.engine.time, type: 'scenario', id } });
  holdVehicle = (vid: string) => this.run({ op: 'event', ev: { t: this.engine.time, type: 'hold', vid } });
  releaseVehicle = (vid: string) => this.run({ op: 'event', ev: { t: this.engine.time, type: 'release', vid } });
  withdrawVehicle = (vid: string) => this.run({ op: 'event', ev: { t: this.engine.time, type: 'withdraw', vid } });
  activateVehicle = (vid: string) => this.run({ op: 'event', ev: { t: this.engine.time, type: 'activate', vid } });
  setRouteConfig = (routeId: string, cfg: RouteConfig) => this.run({ op: 'config', routeId, cfg });
  restoreDefaults = () => {
    const cfgs: Record<string, RouteConfig> = {};
    for (const r of network.routes) cfgs[r.id] = defaultConfig(r);
    this.run({ op: 'configs', cfgs });
  };

  get demoStart() {
    return DEMO_START;
  }

  /* ---------- sincronización entre pestañas ---------- */

  private setupSync() {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel('tiabaya-en-ruta-sim');
    this.channel = ch;
    ch.onmessage = (m: MessageEvent<Msg>) => {
      const msg = m.data;
      if (msg.type === 'hello') {
        ch.postMessage({
          type: 'state', to: msg.id, born: this.born, cfgs: this.engine.configs, events: this.engine.events,
          time: this.engine.time, running: this.running, speed: this.speed, started: this.started,
        } satisfies Msg);
      } else if (msg.type === 'state' && msg.to === this.id && !this.gotState) {
        this.gotState = true;
        this.leaderBorn = msg.born;
        this.engine.configs = { ...msg.cfgs };
        this.engine.rebuild(msg.time, msg.events);
        this.running = msg.running;
        this.speed = msg.speed;
        this.started = msg.started;
        this.emit();
      } else if (msg.type === 'op' && msg.id !== this.id) {
        this.apply(msg.op);
      } else if (msg.type === 'clock' && msg.born < this.born && msg.born <= this.leaderBorn) {
        // seguir el reloj de la pestaña más antigua
        this.leaderBorn = msg.born;
        const diff = msg.time - this.engine.time;
        if (diff > 2) {
          while (this.engine.time < msg.time) this.engine.step();
        } else if (diff < -3) {
          this.engine.rebuild(msg.time, this.engine.events);
        }
        if (this.running !== msg.running || this.speed !== msg.speed) {
          this.running = msg.running;
          this.speed = msg.speed;
          this.emit();
        }
      }
    };
    ch.postMessage({ type: 'hello', id: this.id } satisfies Msg);
    setInterval(() => {
      ch.postMessage({ type: 'clock', id: this.id, born: this.born, time: this.engine.time, running: this.running, speed: this.speed } satisfies Msg);
    }, 1000);
  }
}

export const store = new SimStore();
export const provider = () => store.provider;

/** Vuelve a renderizar el componente periódicamente y ante cada operación del simulador. */
export function useSim(intervalMs = 250) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    const id = setInterval(force, intervalMs);
    const off = store.subscribe(force);
    return () => {
      clearInterval(id);
      off();
    };
  }, [intervalMs]);
  return store;
}
