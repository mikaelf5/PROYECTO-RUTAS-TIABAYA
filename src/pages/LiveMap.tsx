import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import TransitMap, { defaultFilters, type MapFilters, type StatusFilter } from '../components/TransitMap';
import { ArrivalsTable, Icon, PageHead, PrecisionBadge, RouteBadge, StatusBadge, StopName, TypeBadge } from '../components/ui';
import { network, routeById, stopById, stopHint } from '../data/network';
import { useSim } from '../sim/store';
import { delayClass, fmtDelay, fmtEta, fmtHM } from '../utils/format';

export default function LiveMap() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState<MapFilters>(() => defaultFilters());
  const routeId = params.get('ruta');
  const stopId = params.get('paradero');
  const vehicleId = params.get('vehiculo');

  const select = (k: 'ruta' | 'paradero' | 'vehiculo', v: string | null) => {
    const p = new URLSearchParams();
    if (v) p.set(k, v);
    if (k !== 'ruta' && routeId) p.set('ruta', routeId);
    setParams(p, { replace: true });
  };

  const toggleRoute = (id: string) =>
    setFilters((f) => {
      const routes = new Set(f.routes);
      if (routes.has(id)) routes.delete(id);
      else routes.add(id);
      return { ...f, routes };
    });

  const hasSel = !!(routeId || stopId || vehicleId);
  return (
    <div className="page page--map">
      <PageHead title="Mapa en vivo" text="Toca un paradero para ver cuánto falta para la próxima unidad, o una combi para ver su recorrido.">
        <button className="btn btn-outline-primary btn-sm d-lg-none" type="button" data-bs-toggle="collapse" data-bs-target="#mapaFiltros" aria-expanded="false" aria-controls="mapaFiltros">
          <i className="bi bi-funnel me-1" aria-hidden="true" /> Filtros y leyenda
        </button>
      </PageHead>
      <div className="row g-3 map-layout">
        <div className="col-lg-7 col-xl-8">
          <div className="card border-0 shadow-sm map-layout__map">
            <TransitMap
              filters={filters}
              focusRouteId={routeId}
              selectedStopId={stopId}
              selectedVehicleId={vehicleId}
              onSelectStop={(id) => select('paradero', id)}
              onSelectVehicle={(id) => select('vehiculo', id)}
              onSelectRoute={(id) => select('ruta', id)}
            />
          </div>
        </div>
        <aside className="col-lg-5 col-xl-4 map-layout__side">
          {hasSel && (
            <div className="card border-0 shadow side-detail">
              <div className="side-detail__grip d-lg-none" aria-hidden="true" />
              <button type="button" className="btn-close side-detail__close" onClick={() => setParams(new URLSearchParams(), { replace: true })} aria-label="Cerrar selección" />
              <div className="card-body">{vehicleId ? <VehicleDetail id={vehicleId} /> : stopId ? <StopDetail id={stopId} /> : routeId ? <RouteDetail id={routeId} /> : null}</div>
            </div>
          )}
          <div className="collapse d-lg-block" id="mapaFiltros">
            <div className="d-flex flex-column gap-3">
              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <h2 className="h6 fw-bold mb-3">Rutas</h2>
                  <ul className="list-unstyled d-grid gap-2 mb-3">
                    {network.routes.map((r) => (
                      <li key={r.id} className="d-flex align-items-center gap-2">
                        <div className="form-check d-flex align-items-center gap-2 mb-0 flex-grow-1 min-w-0">
                          <input className="form-check-input mt-0 flex-none" type="checkbox" id={`ruta-${r.id}`} checked={filters.routes.has(r.id)} onChange={() => toggleRoute(r.id)} />
                          <label className="form-check-label d-flex align-items-center gap-2 min-w-0" htmlFor={`ruta-${r.id}`}>
                            <RouteBadge id={r.id} size="sm" />
                            <span className="text-truncate small">{r.name}</span>
                          </label>
                        </div>
                        <button className="btn btn-link btn-sm p-0 flex-none" onClick={() => select('ruta', r.id)}>
                          Resaltar
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-bold text-body-secondary mb-1" htmlFor="f-sentido">
                        Sentido
                      </label>
                      <select id="f-sentido" className="form-select form-select-sm" value={filters.dir} onChange={(e) => setFilters({ ...filters, dir: e.target.value as MapFilters['dir'] })}>
                        <option value="todos">Todos</option>
                        <option value="ida">Ida</option>
                        <option value="vuelta">Vuelta</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-bold text-body-secondary mb-1" htmlFor="f-estado">
                        Estado
                      </label>
                      <select id="f-estado" className="form-select form-select-sm" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value as StatusFilter })}>
                        <option value="todos">Todos</option>
                        <option value="circulacion">En circulación</option>
                        <option value="retrasados">Retrasados</option>
                        <option value="detenidos">Detenidos / en terminal</option>
                        <option value="fuera">Fuera de servicio</option>
                      </select>
                    </div>
                  </div>
                  {(
                    [
                      ['showStops', 'Paraderos'],
                      ['showSectors', 'Sectores con poca cobertura'],
                      ['showBoundary', 'Límite del distrito'],
                    ] as const
                  ).map(([k, label]) => (
                    <div className="form-check form-switch" key={k}>
                      <input className="form-check-input" type="checkbox" role="switch" id={`t-${k}`} checked={filters[k]} onChange={(e) => setFilters({ ...filters, [k]: e.target.checked })} />
                      <label className="form-check-label small" htmlFor={`t-${k}`}>
                        {label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              <Legend />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="card border-0 shadow-sm legend">
      <div className="card-body">
      <h2 className="h6 fw-bold mb-3">Leyenda</h2>
      <ul>
        <li>
          <span className="lg-line" style={{ background: '#2B59C3' }} /> Ruta
        </li>
        <li>
          <span className="lg-line lg-line--dash" style={{ color: '#C2410C' }} /> Ruta propuesta — no oficial
        </li>
        <li>
          <span className="lg-dot" /> Paradero
        </li>
        <li>
          <span className="lg-dot lg-dot--prop" /> Paradero propuesto
        </li>
        <li>
          <span className="lg-veh">T21</span> Combi (la flecha indica el sentido)
        </li>
        <li>
          <span className="lg-veh lg-veh--warn">T26</span> Retrasado o detenido
        </li>
        <li>
          <span className="lg-veh lg-veh--bad">T28</span> Fuera de servicio
        </li>
        <li>
          <span className="lg-sector" /> Sector con poca cobertura
        </li>
        <li>
          <span className="lg-boundary" /> Límite del distrito
        </li>
      </ul>
      </div>
    </div>
  );
}

function RouteDetail({ id }: { id: string }) {
  const s = useSim(1000);
  const r = routeById.get(id)!;
  const cfg = s.engine.configs[id];
  const vs = s.provider.vehicles().filter((v) => v.routeId === id && v.status !== 'fin_servicio');
  return (
    <div>
      <div className="detail-head">
        <RouteBadge id={id} size="lg" />
        <div>
          <h2 className="h6 fw-bold">{r.name}</h2>
          <TypeBadge type={r.type} />
        </div>
      </div>
      <dl className="kv">
        <dt>Recorrido</dt>
        <dd>{r.directions.map((d) => d.label).join(' · ')}</dd>
        <dt>Frecuencia</dt>
        <dd>
          cada {cfg.headwayMin} min · de {fmtHM(cfg.startMin * 60)} a {fmtHM(cfg.endMin * 60)}
        </dd>
        <dt>Unidades</dt>
        <dd>{vs.length} en servicio</dd>
      </dl>
      <Link to={`/rutas/${id}`} className="btn btn-outline-primary w-100 mt-2">
        Ver paraderos y horarios
      </Link>
    </div>
  );
}

function StopDetail({ id }: { id: string }) {
  const s = useSim(500);
  const stop = stopById.get(id)!;
  const arrivals = s.provider.arrivals(id);
  const lines = useMemo(() => [...new Set(stop.served.map((x) => x.routeId))], [stop]);
  return (
    <div>
      <div className="detail-head">
        <span className="stop-ico">
          <Icon name="stop" size={22} />
        </span>
        <div>
          <h2 className="h6 fw-bold">{stop.name}</h2>
          <p className="text-body-secondary small mb-0">{stopHint(id)}</p>
        </div>
      </div>
      <div className="chips">
        {lines.map((l) => (
          <RouteBadge key={l} id={l} size="sm" />
        ))}
        {stop.precision !== 'documentada' && <PrecisionBadge p={stop.precision} />}
      </div>
      <h3 className="h6 fw-bold mt-3 mb-1">Próximas llegadas</h3>
      <ArrivalsTable arrivals={arrivals} limit={6} compact />
      <div className="d-flex flex-wrap gap-2 mt-3">
        <Link to={`/panel/${id}`} className="btn btn-primary btn-sm">
          <Icon name="panel" size={16} /> Abrir panel
        </Link>
        <Link to={`/paraderos/${id}`} className="btn btn-outline-primary btn-sm">
          Detalle del paradero
        </Link>
      </div>
    </div>
  );
}

function VehicleDetail({ id }: { id: string }) {
  const s = useSim(500);
  const v = s.provider.vehicles().find((x) => x.id === id);
  if (!v) return <p>Unidad no encontrada.</p>;
  return (
    <div>
      <div className="detail-head">
        <RouteBadge id={v.routeId} size="lg" />
        <div>
          <h2 className="h6 fw-bold">Unidad {v.code}</h2>
          <StatusBadge s={v.status} />
        </div>
      </div>
      <dl className="kv">
        <dt>Sentido</dt>
        <dd>→ {v.headsign}</dd>
        <dt>Próximo paradero</dt>
        <dd>{v.nextStopId ? <StopName id={v.nextStopId} hint={false} /> : '—'}</dd>
        <dt>Llega en</dt>
        <dd>{v.nextStopEta !== undefined ? fmtEta(v.nextStopEta) : '—'}</dd>
        <dt>Hora de llegada</dt>
        <dd className="font-monospace">{v.nextStopEta !== undefined && Number.isFinite(v.nextStopEta) ? fmtHM(s.engine.time + v.nextStopEta) : '—'}</dd>
        <dt>Estado</dt>
        <dd className={delayClass(v.delay)}>{fmtDelay(v.delay)}</dd>
        {v.reason && (
          <>
            <dt>Observación</dt>
            <dd>{v.reason}</dd>
          </>
        )}
      </dl>
      <Link to="/control" className="btn btn-outline-primary w-100 mt-2">
        Gestionar en el centro de control
      </Link>
    </div>
  );
}
