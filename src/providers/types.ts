/*
 * Capa de abstracción de datos de vehículos.
 *
 * La interfaz de usuario solo consume `TransitDataProvider`. Hoy la implementa
 * `SimulationDataProvider` (posiciones ficticias). En una etapa futura, con autorización de
 * empresas y autoridades, `GpsDataProvider` entregaría la misma estructura a partir de
 * posiciones GPS reales, sin rehacer mapa, paneles ni centro de control.
 */
import type { Arrival, VehicleStatus } from '../sim/engine';
import type { LatLng } from '../types';

export type DataOrigin = 'simulacion' | 'gps';

export interface VehicleSnapshot {
  id: string;
  code: string;
  routeId: string;
  dirId: string;
  headsign: string;
  position: LatLng;
  bearing: number; // grados
  speedKmh: number;
  status: VehicleStatus;
  statusLabel: string;
  nextStopId?: string;
  nextStopEta?: number; // s
  nextStopScheduled?: number; // s del día
  delay: number; // s
  reason?: string;
  origin: DataOrigin;
  timestamp: number; // s del día (reloj simulado o reloj real en GPS)
}

export interface TransitDataProvider {
  readonly origin: DataOrigin;
  readonly description: string;
  /** Hora actual de la fuente (s desde 00:00). */
  now(): number;
  /** Estado actual de la flota. `frac` permite interpolar entre actualizaciones. */
  vehicles(frac?: number): VehicleSnapshot[];
  /** Próximas llegadas estimadas a un paradero. */
  arrivals(stopId: string): Arrival[];
}
