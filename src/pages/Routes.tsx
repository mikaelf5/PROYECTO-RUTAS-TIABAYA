import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import TransitMap, { defaultFilters } from '../components/TransitMap';
import { Icon, PageHead, RouteBadge, SearchBox, Stat, StopName, TypeBadge } from '../components/ui';
import { network, routeById, stopById } from '../data/network';
import { useSim } from '../sim/store';
import { fmtHM, normalize } from '../utils/format';

export default function Routes() {
  const { id } = useParams();
  const [q, setQ] = useState('');
  const nq = normalize(q.trim());
  const list = network.routes.filter((r) => {
    if (!nq) return true;
    const hay = normalize(
      [r.code, r.name, r.origin, r.destination, ...r.sectors, ...r.directions.flatMap((d) => d.stopIds.map((s) => stopById.get(s)?.name ?? ''))].join(' '),
    );
    return hay.includes(nq);
  });
  const route = id ? routeById.get(id) : undefined;

  return (
    <div className="page">
      <PageHead title="Consulta de rutas" text="Busca por código, destino, sector o paradero." />
      <div className="row g-3">
        <aside className={`col-lg-4 ${route ? 'd-none d-lg-block' : ''}`}>
          <div className="card border-0 shadow-sm split__list">
            <div className="card-body pb-2">
              <SearchBox value={q} onChange={setQ} placeholder="Ej.: T26, Tingo, Patasagua, La Merced…" label="Buscar rutas" />
            </div>
            <div className="list-group list-group-flush">
              {list.map((r) => (
                <Link key={r.id} to={`/rutas/${r.id}`} className={`list-group-item list-group-item-action d-flex gap-3 align-items-start py-3 ${r.id === id ? 'active-soft' : ''}`}>
                  <RouteBadge id={r.id} />
                  <span className="d-flex flex-column gap-1 align-items-start min-w-0">
                    <strong>{r.name}</strong>
                    <small className="text-body-secondary">
                      {r.origin} ↔ {r.destination}
                    </small>
                    <TypeBadge type={r.type} />
                  </span>
                </Link>
              ))}
              {!list.length && <div className="list-group-item text-body-secondary">Sin resultados para «{q}».</div>}
            </div>
          </div>
        </aside>
        <section className={`col-lg-8 ${route ? '' : 'd-none d-lg-block'}`}>
          {route && (
            <Link to="/rutas" className="btn btn-sm btn-link px-0 mb-2 d-lg-none">
              <i className="bi bi-arrow-left me-1" aria-hidden="true" /> Todas las rutas
            </Link>
          )}
          {route ? <RouteView id={route.id} key={route.id} /> : <RoutePlaceholder />}
        </section>
      </div>
    </div>
  );
}

function RoutePlaceholder() {
  return (
    <div className="card border-0 shadow-sm empty-state">
      <Icon name="route" size={40} className="text-info" />
      <h2 className="h4">Selecciona una ruta</h2>
      <p className="text-body-secondary">Verás su recorrido, los paraderos en orden, el intervalo programado y los horarios simulados de salida.</p>
    </div>
  );
}

function RouteView({ id }: { id: string }) {
  const s = useSim(1000);
  const nav = useNavigate();
  const r = routeById.get(id)!;
  const cfg = s.engine.configs[id];
  const rt = s.engine.runtime(id);
  const [dirIdx, setDirIdx] = useState(0);
  const mapFilters = useMemo(() => ({ ...defaultFilters(), routes: new Set([id]), showSectors: r.type === 'propuesta' }), [id, r.type]);
  const dir = r.directions[dirIdx];
  const deps = s.engine.departures(id);
  const active = s.provider.vehicles().filter((v) => v.routeId === id && !['fin_servicio', 'fuera_servicio'].includes(v.status)).length;

  // offset programado de cada paradero del sentido elegido respecto del inicio del sentido
  const dirStops = rt.stops.filter((x) => x.dirIdx === dirIdx);
  const base = dirStops[0]?.schedOffset ?? 0;

  return (
    <div className="d-flex flex-column gap-3">
      <div className="card border-0 shadow-sm">
        <div className="card-body">
        <div className="detail-head">
          <RouteBadge id={id} size="lg" />
          <div>
            <h2 className="h4 mb-2">{r.name}</h2>
            <div className="chips">
              <TypeBadge type={r.type} />
              {r.sectors.map((x) => (
                <span key={x} className="badge rounded-pill bg-body-tertiary text-body border fw-normal">
                  {x}
                </span>
              ))}
            </div>
          </div>
        </div>
        {r.type === 'propuesta' && (
          <div className="notice notice--prop">
            <Icon name="warn" size={16} />
            <div>Ruta propuesta: todavía no es una ruta oficial.</div>
          </div>
        )}
        <div className="row g-2 my-2 stats-mini">
          <div className="col-6 col-xl-3"><Stat label="Pasa cada" value={`${cfg.headwayMin} min`} /></div>
          <div className="col-6 col-xl-3"><Stat label="Horario" value={`${fmtHM(cfg.startMin * 60)}–${fmtHM(cfg.endMin * 60)}`} /></div>
          <div className="col-6 col-xl-3"><Stat label="Paraderos" value={r.directions.map((d) => d.stopIds.length).join(' / ')} hint={r.loop ? 'circuito' : 'ida / vuelta'} /></div>
          <div className="col-6 col-xl-3"><Stat label="Unidades en servicio" value={active} /></div>
        </div>
        <div className="d-flex flex-wrap gap-2 mt-2">
          <button className="btn btn-primary" onClick={() => nav(`/mapa?ruta=${id}`)}>
            <Icon name="map" size={16} /> Abrir recorrido en el mapa
          </button>
        </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-xl-6">
        <div className="card border-0 shadow-sm h-100">
          <div className="card-body">
          <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
            <h3 className="h6 fw-bold mb-0">Paraderos en orden</h3>
            {r.directions.length > 1 && (
              <div className="btn-group btn-group-sm" role="group" aria-label="Sentido">
                {r.directions.map((d, i) => (
                  <button key={d.id} className={`btn ${i === dirIdx ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setDirIdx(i)}>
                    {d.id === 'ida' ? 'Ida' : 'Vuelta'}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="text-body-secondary small">{dir.label}</p>
          <ol className="stop-seq" style={{ ['--c' as string]: r.color }}>
            {dir.stopIds.map((sid, i) => {
              const cs = dirStops[i];
              return (
                <li key={`${sid}-${i}`}>
                  <Link to={`/paraderos/${sid}`}>
                    <StopName id={sid} hint={false} />
                  </Link>
                  <span className="font-monospace small text-body-secondary text-nowrap">+{Math.round(((cs?.schedOffset ?? base) - base) / 60)} min</span>
                </li>
              );
            })}
          </ol>
          <p className="fine">«+N min»: tiempo aproximado desde la salida.</p>
          </div>
        </div>
        </div>
        <div className="col-xl-6 d-flex flex-column gap-3">
          <div className="card border-0 shadow-sm map-card">
            <TransitMap compact filters={mapFilters} focusRouteId={id} onSelectStop={(sid) => nav(`/paraderos/${sid}`)} initialView="red" />
          </div>
          <div className="card border-0 shadow-sm">
            <div className="card-body">
            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
              <h3 className="h6 fw-bold mb-0">Salidas desde {r.directions[0].from}</h3>
            </div>
            <p className="text-body-secondary small">
              {deps.length} salidas al día, cada {cfg.headwayMin} min.
            </p>
            <div className="dep-grid">
              {deps.map((t) => (
                <span key={t} className={`dep ${t < s.engine.time ? 'is-past' : ''}`}>
                  {fmtHM(t)}
                </span>
              ))}
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
