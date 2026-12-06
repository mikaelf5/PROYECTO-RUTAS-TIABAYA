/* Modelo de datos del prototipo «Tiabaya en Ruta». */

export type RouteType = 'documentada' | 'propuesta';
export type SourceType = 'oficial' | 'periodistica' | 'colaborativa' | 'cartografica';
export type LatLng = [number, number];

export interface DataSource {
  id?: string;
  name: string;
  url: string;
  type: SourceType;
  consulted: string;
  scope?: string;
}

export interface Direction {
  id: string; // 'ida' | 'vuelta' | 'circuito'
  label: string;
  from: string;
  headsign: string;
  geometry: LatLng[];
  length: number; // metros
  stopIds: string[];
  stopDist: number[]; // distancia (m) de cada paradero desde el inicio del sentido
}

export interface RouteDefaults {
  start: string; // "HH:MM"
  end: string;
  headway: number; // minutos
  speedKmh: number;
  dwellSec: number;
}

export interface Route {
  id: string;
  code: string;
  name: string;
  origin: string;
  destination: string;
  type: RouteType;
  color: string;
  loop: boolean;
  verification: string;
  source: DataSource;
  sectors: string[];
  directions: Direction[];
  defaults: RouteDefaults;
}

export type StopPrecision = 'documentada' | 'aproximada' | 'propuesta';

export interface Stop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  precision: StopPrecision;
  source: { type: SourceType; name: string; url: string };
  served: { routeId: string; dirId: string }[];
  routes: string[];
  wikiroutesId?: string;
  note?: string;
}

export interface Sector {
  id: string;
  name: string;
  lat: number;
  lng: number;
  osm: string;
  servedBy: string[];
  note: string;
}

export interface Network {
  generated: string;
  center: LatLng;
  routes: Route[];
  stops: Stop[];
  sectors: Sector[];
  boundary: LatLng[];
  sources: DataSource[];
}
