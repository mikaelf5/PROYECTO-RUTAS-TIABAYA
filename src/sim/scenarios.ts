/* Escenarios demostrativos. No representan un diagnóstico de la operación real. */

export type ScenarioId = 'regular' | 'retraso' | 'irregular' | 'fuera_servicio';

export interface ScenarioDef {
  id: ScenarioId;
  name: string;
  description: string;
  /** Factor de velocidad por ruta (1 = normal). */
  speedFactor: Record<string, number>;
  /** Unidades retenidas al activar: minutos fijos o múltiplo del intervalo. */
  holds: { routeId: string; minutes?: number; headwayMultiple?: number; reason: string }[];
  /** Unidades retiradas del servicio al activar. */
  withdraw: { routeId: string; reason: string }[];
}

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'regular',
    name: 'Servicio regular',
    description: 'Las unidades salen según el intervalo programado y circulan a la velocidad configurada, con pequeñas variaciones reproducibles.',
    speedFactor: {},
    holds: [],
    withdraw: [],
  },
  {
    id: 'retraso',
    name: 'Retraso',
    description: 'Congestión simulada: T21 y T28 circulan un 30 % más lento y una unidad de T26 queda detenida 6 minutos por una incidencia ficticia. Los ETA y las demoras se recalculan.',
    speedFactor: { T21: 0.7, T28: 0.7 },
    holds: [{ routeId: 'T26', minutes: 6, reason: 'Incidencia de tránsito simulada' }],
    withdraw: [],
  },
  {
    id: 'irregular',
    name: 'Intervalo irregular',
    description: 'Una unidad de T21 y otra de T26 quedan retenidas durante 1,5 veces su intervalo programado. Se produce una separación mayor entre vehículos y luego agrupamiento.',
    speedFactor: {},
    holds: [
      { routeId: 'T21', headwayMultiple: 1.5, reason: 'Retención simulada (intervalo irregular)' },
      { routeId: 'T26', headwayMultiple: 1.5, reason: 'Retención simulada (intervalo irregular)' },
    ],
    withdraw: [],
  },
  {
    id: 'fuera_servicio',
    name: 'Unidad fuera de servicio',
    description: 'Una unidad de T21 y otra de T28 dejan de operar (avería simulada). Sus llegadas desaparecen de paneles y consultas.',
    speedFactor: {},
    holds: [],
    withdraw: [
      { routeId: 'T21', reason: 'Avería simulada' },
      { routeId: 'T28', reason: 'Avería simulada' },
    ],
  },
];

export const scenarioById = (id: ScenarioId) => SCENARIOS.find((s) => s.id === id)!;
