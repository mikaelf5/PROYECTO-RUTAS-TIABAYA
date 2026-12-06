import type { Arrival } from '../sim/engine';
import type { TransitDataProvider, VehicleSnapshot } from './types';

/**
 * GpsDataProvider — ESQUELETO PARA UNA FUTURA INTEGRACIÓN. NO ESTÁ CONECTADO A NINGÚN GPS.
 *
 * Flujo previsto (requiere autorización de empresas y autoridades competentes):
 *  1. Los equipos GPS de las unidades envían posiciones a un servidor autorizado
 *     (p. ej., en formato GTFS-Realtime «VehiclePositions» o JSON propio).
 *  2. El servidor normaliza los datos: identificador de unidad, ruta, lat/lng, hora, velocidad.
 *  3. Se asocia cada posición a la geometría de su ruta («map matching») para obtener la
 *     distancia recorrida y el sentido.
 *  4. El mismo cálculo de ETA del prototipo (distancia restante / velocidad estimada +
 *     detenciones previstas) produce las próximas llegadas.
 *  5. La web y los paneles consumen esta interfaz común.
 *
 * El prototipo no solicita credenciales ni utiliza datos personales.
 */
export class GpsDataProvider implements TransitDataProvider {
  readonly origin = 'gps' as const;
  readonly description = 'Fuente GPS real (no configurada en el prototipo).';

  constructor(readonly endpoint?: string) {}

  now() {
    const d = new Date();
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  }

  vehicles(): VehicleSnapshot[] {
    // Sin conexión autorizada no se devuelven datos.
    return [];
  }

  arrivals(_stopId: string): Arrival[] {
    return [];
  }
}
