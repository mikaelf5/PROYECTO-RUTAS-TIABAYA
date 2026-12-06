import { Link } from 'react-router-dom';
import { routeById, stopById, stopHint } from '../data/network';
import { STATUS_LABEL, type Arrival, type VehicleStatus } from '../sim/engine';
import type { RouteType, StopPrecision } from '../types';
import { delayClass, fmtDelay, fmtEta, fmtHM } from '../utils/format';

export function RouteBadge({ id, size = 'md' }: { id: string; size?: 'sm' | 'md' | 'lg' }) {
  const r = routeById.get(id);
  if (!r) return null;
  return (
    <span className={`route-badge route-badge--${size} ${r.type === 'propuesta' ? 'route-badge--prop' : ''}`} style={{ ['--c' as string]: r.color }} title={r.name}>
      {r.code}
    </span>
  );
}

export function TypeBadge({ type }: { type: RouteType }) {
  return type === 'propuesta' ? <span className="badge tag tag--prop">Ruta propuesta</span> : null;
}

export function PrecisionBadge({ p }: { p: StopPrecision }) {
  if (p === 'propuesta') return <span className="badge tag tag--prop">Ubicación propuesta</span>;
  if (p === 'aproximada') return <span className="badge tag tag--warn">Ubicación aproximada</span>;
  return null;
}

export function SimTag() {
  return <span className="badge tag tag--sim">Dato simulado</span>;
}

const STATUS_TONE: Record<VehicleStatus, string> = {
  en_circulacion: 'success',
  en_paradero: 'success',
  retrasado: 'warning',
  detenido_control: 'warning',
  incidencia: 'warning',
  fuera_servicio: 'danger',
  en_terminal: 'secondary',
  fin_servicio: 'secondary',
};

export function StatusBadge({ s }: { s: VehicleStatus }) {
  const t = STATUS_TONE[s];
  return (
    <span className={`badge rounded-pill status bg-${t}-subtle text-${t}-emphasis border border-${t}-subtle`}>
      <span className="status__dot" aria-hidden="true" />
      {STATUS_LABEL[s]}
    </span>
  );
}

export function StopLink({ id }: { id: string }) {
  const s = stopById.get(id);
  if (!s) return null;
  return (
    <Link to={`/paraderos/${id}`} className="stop-link">
      {s.name}
    </Link>
  );
}

export function StopName({ id, hint = true }: { id: string; hint?: boolean }) {
  const s = stopById.get(id);
  if (!s) return null;
  return (
    <span className="stop-name">
      <strong>{s.name}</strong>
      {hint && <small>{stopHint(id)}</small>}
    </span>
  );
}

export function ArrivalsTable({ arrivals, limit = 8, compact }: { arrivals: Arrival[]; limit?: number; compact?: boolean }) {
  const rows = arrivals.slice(0, limit);
  if (!rows.length)
    return <p className="text-body-secondary small py-3 mb-0">No hay unidades próximas en las siguientes 2 horas simuladas (fuera de horario o sin unidades en servicio).</p>;
  const key = (a: Arrival) => `${a.vehicleId}-${a.cycleStopIndex}-${a.scheduled}`;
  const eta = (a: Arrival) => (a.atStop ? <span className="pulse text-success">En paradero</span> : fmtEta(a.eta));
  if (compact)
    return (
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0 arrivals arrivals--compact">
          <thead>
            <tr>
              <th>Línea</th>
              <th>Destino</th>
              <th className="num">Llega en</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={key(a)}>
                <td>
                  <RouteBadge id={a.routeId} size="sm" />
                </td>
                <td className="dest">
                  {a.headsign}
                  <small>
                    Llega {fmtHM(a.estimated)} · <span className={delayClass(a.delay)}>{fmtDelay(a.delay)}</span>
                  </small>
                </td>
                <td className="num eta">{eta(a)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0 arrivals">
        <thead>
          <tr>
            <th>Línea</th>
            <th>Destino</th>
            <th className="d-none d-sm-table-cell">Unidad</th>
            <th className="num">Llega en</th>
            <th className="num d-none d-md-table-cell">Hora</th>
            <th className="num d-none d-sm-table-cell">Estado</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={key(a)}>
              <td>
                <RouteBadge id={a.routeId} size="sm" />
              </td>
              <td className="dest">
                {a.headsign}
                <small className="d-sm-none">
                  Llega {fmtHM(a.estimated)} · <span className={delayClass(a.delay)}>{fmtDelay(a.delay)}</span>
                </small>
              </td>
              <td className="mono d-none d-sm-table-cell">{a.vehicleCode}</td>
              <td className="num eta">{eta(a)}</td>
              <td className="num mono d-none d-md-table-cell">{fmtHM(a.estimated)}</td>
              <td className={`num d-none d-sm-table-cell ${delayClass(a.delay)}`}>{fmtDelay(a.delay)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Stat({ label, value, hint, tone, icon }: { label: string; value: React.ReactNode; hint?: string; tone?: string; icon?: string }) {
  return (
    <div className={`card stat h-100 border-0 shadow-sm ${tone ? `stat--${tone}` : ''}`}>
      <div className="card-body d-flex gap-3 align-items-start">
        {icon && (
          <span className="stat__icon" aria-hidden="true">
            <i className={`bi bi-${icon}`} />
          </span>
        )}
        <div className="min-w-0">
          <div className="stat__label">{label}</div>
          <div className="stat__value">{value}</div>
          {hint && <div className="stat__hint">{hint}</div>}
        </div>
      </div>
    </div>
  );
}

/** Iconos: Bootstrap Icons (https://icons.getbootstrap.com). */
const BI: Record<string, string> = {
  play: 'play-fill',
  pause: 'pause-fill',
  reset: 'arrow-counterclockwise',
  forward: 'fast-forward-fill',
  map: 'map',
  route: 'signpost-split',
  stop: 'geo-alt-fill',
  panel: 'display',
  control: 'sliders',
  info: 'info-circle',
  home: 'house-door',
  full: 'arrows-fullscreen',
  external: 'box-arrow-up-right',
  clock: 'clock',
  bus: 'bus-front',
  search: 'search',
  warn: 'exclamation-triangle-fill',
  menu: 'list',
  code: 'braces',
};

export function Icon({ name, size = 18, className = '' }: { name: string; size?: number; className?: string }) {
  return <i className={`bi bi-${BI[name] ?? name} icon ${className}`} style={{ fontSize: size }} aria-hidden="true" />;
}

export function PageHead({ title, text, children }: { title: string; text?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="page-head d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
      <div className="min-w-0">
        <h1 className="h3 mb-1">{title}</h1>
        {text && <p className="text-body-secondary mb-0">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <div className="input-group">
      <span className="input-group-text bg-body">
        <Icon name="search" size={15} />
      </span>
      <input type="search" className="form-control" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} />
    </div>
  );
}
