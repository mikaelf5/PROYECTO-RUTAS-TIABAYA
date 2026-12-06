import { describe, expect, it } from 'vitest';
import raw from '../data/network.json';
import type { Network } from '../types';
import { DEMO_START, SimulationEngine } from './engine';

const net = raw as unknown as Network;

describe('motor de simulación', () => {
  it('inicia a las 07:00 con vehículos en circulación', () => {
    const e = new SimulationEngine(net);
    expect(e.time).toBe(DEMO_START);
    expect(e.vehicles.filter((v) => v.mode === 'moving' || v.mode === 'dwell').length).toBeGreaterThan(10);
  });

  it('es reproducible: misma programación y eventos → mismo estado', () => {
    const a = new SimulationEngine(net);
    const b = new SimulationEngine(net);
    for (let i = 0; i < 900; i++) { a.step(); b.step(); }
    a.dispatch({ type: 'scenario', id: 'retraso' });
    b.dispatch({ type: 'scenario', id: 'retraso' });
    for (let i = 0; i < 600; i++) { a.step(); b.step(); }
    expect(a.vehicles.map((v) => v.dist.toFixed(3))).toEqual(b.vehicles.map((v) => v.dist.toFixed(3)));
    const c = new SimulationEngine(net);
    c.rebuild(a.time, a.events);
    expect(c.vehicles.map((v) => v.dist.toFixed(3))).toEqual(a.vehicles.map((v) => v.dist.toFixed(3)));
  });

  it('los vehículos avanzan de forma continua (sin saltos)', () => {
    const e = new SimulationEngine(net);
    const prev = e.vehicles.map((v) => e.position(v).p);
    for (let i = 0; i < 6 * 3600; i++) {
      e.step();
      e.vehicles.forEach((v, k) => {
        const p = e.position(v).p;
        const d = Math.hypot((p[0] - prev[k][0]) * 110540, (p[1] - prev[k][1]) * 106700);
        // un paso de 1 s no puede superar ~20 m salvo al reiniciar el ciclo en el terminal
        if (d > 25) throw new Error(`${v.id} saltó ${d.toFixed(1)} m`);
        prev[k] = p;
      });
    }
  });

  it('el ETA disminuye conforme avanza la simulación', () => {
    const e = new SimulationEngine(net);
    const stop = 'W1647620'; // Pardo (Plaza de Tiabaya)
    const a0 = e.arrivalsAt(stop).find((a) => a.eta > 300 && !a.atStop)!;
    for (let i = 0; i < 30; i++) e.step();
    const a1 = e.arrivalsAt(stop).find((a) => a.vehicleId === a0.vehicleId && Math.abs(a.scheduled - a0.scheduled) < 1)!;
    expect(a1).toBeDefined();
    expect(a1.eta).toBeLessThan(a0.eta);
  });

  it('el escenario de retraso incrementa la demora estimada', () => {
    const base = new SimulationEngine(net);
    const sc = new SimulationEngine(net);
    sc.dispatch({ type: 'scenario', id: 'retraso' });
    for (let i = 0; i < 900; i++) { base.step(); sc.step(); }
    base.refreshDelays(); sc.refreshDelays();
    const avg = (e: SimulationEngine, r: string) => {
      const vs = e.vehicles.filter((v) => v.routeId === r && v.mode !== 'terminal' && v.mode !== 'finished');
      return vs.reduce((s, v) => s + v.delay, 0) / vs.length;
    };
    expect(avg(sc, 'T21')).toBeGreaterThan(avg(base, 'T21') + 60);
  });

  it('una unidad fuera de servicio desaparece de las próximas llegadas', () => {
    const e = new SimulationEngine(net);
    e.dispatch({ type: 'scenario', id: 'fuera_servicio' });
    const out = e.vehicles.filter((v) => v.out).map((v) => v.id);
    expect(out.length).toBe(2);
    for (const s of net.stops) {
      for (const a of e.arrivalsAt(s.id)) expect(out).not.toContain(a.vehicleId);
    }
  });

  it('pausar y reanudar conserva el estado', () => {
    const e = new SimulationEngine(net);
    const v = e.vehicles.find((x) => x.mode === 'moving')!;
    e.dispatch({ type: 'hold', vid: v.id });
    const d = v.dist;
    for (let i = 0; i < 120; i++) e.step();
    expect(v.dist).toBe(d);
    e.dispatch({ type: 'release', vid: v.id });
    for (let i = 0; i < 60; i++) e.step();
    expect(v.dist).toBeGreaterThan(d);
  });

  it('horario programado coherente: sin escenario la demora media es pequeña', () => {
    const e = new SimulationEngine(net);
    for (let i = 0; i < 3600; i++) e.step();
    e.refreshDelays();
    const act = e.vehicles.filter((v) => v.mode === 'moving' || v.mode === 'dwell');
    const avg = act.reduce((s, v) => s + Math.abs(v.delay), 0) / act.length;
    expect(avg).toBeLessThan(90);
  });
});
