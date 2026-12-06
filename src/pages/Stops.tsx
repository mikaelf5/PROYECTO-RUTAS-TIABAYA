import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import TransitMap from '../components/TransitMap';
import { ArrivalsTable, Icon, PageHead, PrecisionBadge, RouteBadge, SearchBox, StopName } from '../components/ui';
import { network, routeById, stopById, stopHint } from '../data/network';
import { useSim } from '../sim/store';
import { normalize } from '../utils/format';

export default function Stops() {
  const { id } = useParams();
  const [q, setQ] = useState('');
  const [route, setRoute] = useState('todas');
  const nq = normalize(q.trim());
  const list = useMemo(
    () =>
      network.stops.filter(
        (s) => (route === 'todas' || s.routes.includes(route)) && (!nq || normalize(`${s.name} ${stopHint(s.id)}`).includes(nq)),
      ),
    [nq, route],
  );

  const selected = !!(id && stopById.get(id));
  return (
    <div className="page">
      <PageHead title="Consulta de paraderos" text="Busca tu paradero y mira cuánto falta para la próxima combi. Si un nombre aparece dos veces, es uno a cada lado de la pista." />
      <div className="row g-3">
        <aside className={`col-lg-4 ${selected ? 'd-none d-lg-block' : ''}`}>
          <div className="card border-0 shadow-sm split__list">
            <div className="card-body pb-2 d-flex flex-column gap-2">
              <SearchBox value={q} onChange={setQ} placeholder="Ej.: Plaza de Tiabaya, Tingo, Patasagua…" label="Buscar paraderos" />
              <div className="d-flex flex-wrap gap-1" role="group" aria-label="Filtrar por ruta">
                <button className={`btn btn-sm rounded-pill ${route === 'todas' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setRoute('todas')}>
                  Todas
                </button>
                {network.routes.map((r) => (
                  <button key={r.id} className={`btn btn-sm rounded-pill ${route === r.id ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setRoute(r.id)}>
                    {r.code}
                  </button>
                ))}
              </div>
              <p className="text-body-secondary small mb-0">{list.length} resultados</p>
            </div>
            <div className="list-group list-group-flush">
              {list.map((s) => (
                <Link key={s.id} to={`/paraderos/${s.id}`} className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2 ${s.id === id ? 'active-soft' : ''}`}>
                  <StopName id={s.id} />
                  <span className="d-flex flex-wrap gap-1 flex-none justify-content-end">
                    {s.routes.map((r) => (
                      <RouteBadge key={r} id={r} size="sm" />
                    ))}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
        <section className={`col-lg-8 ${selected ? '' : 'd-none d-lg-block'}`}>
          {selected && (
            <Link to="/paraderos" className="btn btn-sm btn-link px-0 mb-2 d-lg-none">
              <i className="bi bi-arrow-left me-1" aria-hidden="true" /> Todos los paraderos
            </Link>
          )}
          {selected ? <StopView id={id!} key={id} /> : <Placeholder />}
        </section>
      </div>
    </div>
  );
}

function Placeholder() {
  return (
    <div className="card border-0 shadow-sm empty-state">
      <Icon name="stop" size={40} className="text-info" />
      <h2 className="h4">Selecciona un paradero</h2>
      <p className="text-body-secondary">Verás las líneas que pasan, su sentido, las próximas unidades, la hora programada, la hora estimada y la diferencia entre ambas.</p>
      <Link className="btn btn-primary" to="/paraderos/W1647620">
        Probar con «Pardo (Plaza de Tiabaya)»
      </Link>
    </div>
  );
}

function StopView({ id }: { id: string }) {
  const s = useSim(500);
  const nav = useNavigate();
  const stop = stopById.get(id)!;
  const arrivals = s.provider.arrivals(id);
  const served = stop.served.map((x) => {
    const r = routeById.get(x.routeId)!;
    const d = r.directions.find((dd) => dd.id === x.dirId)!;
    const isEnd = d.stopIds[d.stopIds.length - 1] === id;
    return { r, d, isEnd };
  });

  return (
    <div className="d-flex flex-column gap-3">
      <div className="card border-0 shadow-sm">
        <div className="card-body">
        <div className="detail-head">
          <span className="stop-ico">
            <Icon name="stop" size={24} />
          </span>
          <div>
            <h2 className="h4 mb-1">{stop.name}</h2>
            <p className="text-body-secondary mb-0">{stopHint(id)}</p>
          </div>
        </div>
        {stop.precision !== 'documentada' && (
          <div className="chips">
            <PrecisionBadge p={stop.precision} />
          </div>
        )}
        <div className="d-flex flex-wrap gap-2 mt-3">
          <Link to={`/panel/${id}`} className="btn btn-primary">
            <Icon name="panel" size={16} /> Abrir panel electrónico
          </Link>
          <button className="btn btn-outline-primary" onClick={() => nav(`/mapa?paradero=${id}`)}>
            <Icon name="map" size={16} /> Ver en el mapa
          </button>
        </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <h3 className="h5 mb-0"><i className="bi bi-hourglass-split text-info me-2" aria-hidden="true" />Próximas unidades</h3>
          <span className="text-body-secondary small"><span className="live-dot" aria-hidden="true" /> Actualización automática</span>
        </div>
        <ArrivalsTable arrivals={arrivals} limit={10} />
        <p className="fine">Tiempos estimados: pueden variar según el tránsito.</p>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-xl-6">
        <div className="card border-0 shadow-sm h-100">
          <div className="card-body">
          <h3 className="h6 fw-bold mb-3">Rutas que pasan por aquí</h3>
          <ul className="served">
            {served.map(({ r, d, isEnd }) => (
              <li key={`${r.id}-${d.id}`}>
                <RouteBadge id={r.id} size="sm" />
                <span>
                  <strong>{r.loop ? 'Circuito' : d.id === 'ida' ? 'Ida' : 'Vuelta'}</strong> → {isEnd ? 'fin de recorrido (llegada)' : d.headsign}
                  {r.type === 'propuesta' && <small className="text-body-secondary"> · ruta propuesta</small>}
                </span>
                <Link to={`/rutas/${r.id}`} className="btn btn-link btn-sm p-0">
                  Ruta
                </Link>
              </li>
            ))}
          </ul>
          </div>
        </div>
        </div>
        <div className="col-xl-6">
        <div className="card border-0 shadow-sm map-card h-100">
          <TransitMap compact selectedStopId={id} onSelectStop={(sid) => nav(`/paraderos/${sid}`)} />
        </div>
        </div>
      </div>
    </div>
  );
}
