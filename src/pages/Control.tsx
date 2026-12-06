import { useState } from 'react';
import { Link } from 'react-router-dom';
import SimControls from '../components/SimControls';
import { Icon, PageHead, RouteBadge, Stat, StatusBadge, StopName, TypeBadge } from '../components/ui';
import { network, routeById } from '../data/network';
import { scheduledCycleTime, suggestedFleet, type RouteConfig } from '../sim/engine';
import { SCENARIOS } from '../sim/scenarios';
import { useSim } from '../sim/store';
import { delayClass, fmtClock, fmtDelay, fmtHM, fmtMin, parseTime } from '../utils/format';

export default function Control() {
  const s = useSim(500);
  const [routeFilter, setRouteFilter] = useState('todas');
  const vehicles = s.provider.vehicles();
  const shown = vehicles.filter((v) => routeFilter === 'todas' || v.routeId === routeFilter);
  const count = (fn: (st: string) => boolean) => vehicles.filter((v) => fn(v.status)).length;
  const moving = vehicles.filter((v) => ['en_circulacion', 'en_paradero', 'retrasado', 'incidencia'].includes(v.status));
  const avgDelay = moving.length ? moving.reduce((a, v) => a + v.delay, 0) / moving.length : 0;
  const [gotoTime, setGotoTime] = useState('08:00');

  return (
    <div className="page">
      <PageHead title="Centro de control" text={<>Demostración de supervisión sobre la flota <strong>simulada</strong>. No tiene autoridad ni conexión con las empresas de transporte reales.</>} />

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
          <h2 className="h5 mb-0"><i className="bi bi-stopwatch text-info me-2" aria-hidden="true" />Simulador de operación</h2>
          <span className="text-body-secondary small">Reloj interno compartido por mapa, paneles y consultas</span>
        </div>
        <SimControls variant="full" />
        <div className="d-flex flex-wrap align-items-end gap-2 mt-3">
          <div>
            <label className="form-label small fw-bold mb-1" htmlFor="goto-t">Ir a la hora simulada</label>
            <div className="input-group">
              <input id="goto-t" className="form-control" type="time" value={gotoTime} onChange={(e) => setGotoTime(e.target.value)} />
              <button className="btn btn-outline-primary" onClick={() => s.goto(parseTime(gotoTime))}>
                Ir
              </button>
            </div>
          </div>
          <span className="text-body-secondary small">Ir hacia atrás recalcula la jornada desde el inicio con los eventos registrados hasta esa hora.</span>
        </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
          <h2 className="h5 mb-0"><i className="bi bi-cone-striped text-warning me-2" aria-hidden="true" />Escenario de operación</h2>
          <span className="text-body-secondary small">Demostrativos: no representan un diagnóstico de la operación real</span>
        </div>
        <div className="row g-2">
          {SCENARIOS.map((sc) => (
            <div className="col-md-6 col-xl-3" key={sc.id}>
            <button className={`scenario h-100 w-100 ${s.engine.scenario.id === sc.id ? 'is-active' : ''}`} onClick={() => s.setScenario(sc.id)} aria-pressed={s.engine.scenario.id === sc.id}>
              <span className="d-flex align-items-center gap-2">
                <span className="scenario__radio" />
                <strong>{sc.name}</strong>
              </span>
              <span className="scenario__desc">{sc.description}</span>
            </button>
            </div>
          ))}
        </div>
        </div>
      </div>

      <section className="row g-3 mb-3">
        <div className="col-6 col-md-4 col-xl-2"><Stat label="En servicio" value={moving.length} hint={`de ${vehicles.length} en la flota`} /></div>
        <div className="col-6 col-md-4 col-xl-2"><Stat label="En terminal" value={count((x) => x === 'en_terminal')} /></div>
        <div className="col-6 col-md-4 col-xl-2"><Stat label="Retrasadas (> 3 min)" value={count((x) => x === 'retrasado')} tone={count((x) => x === 'retrasado') ? 'warn' : undefined} /></div>
        <div className="col-6 col-md-4 col-xl-2"><Stat label="Detenidas" value={count((x) => x === 'incidencia' || x === 'detenido_control')} tone={count((x) => x === 'incidencia' || x === 'detenido_control') ? 'warn' : undefined} /></div>
        <div className="col-6 col-md-4 col-xl-2"><Stat label="Fuera de servicio" value={count((x) => x === 'fuera_servicio')} tone={count((x) => x === 'fuera_servicio') ? 'bad' : undefined} /></div>
        <div className="col-6 col-md-4 col-xl-2"><Stat label="Demora media" value={fmtDelay(avgDelay)} hint="unidades en ruta" /></div>
      </section>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <h2 className="h5 mb-0"><i className="bi bi-bus-front text-info me-2" aria-hidden="true" />Vehículos</h2>
          <div className="d-flex flex-wrap gap-1" role="group" aria-label="Filtrar por ruta">
            <button className={`btn btn-sm rounded-pill ${routeFilter === 'todas' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setRouteFilter('todas')}>
              Todas
            </button>
            {network.routes.map((r) => (
              <button key={r.id} className={`btn btn-sm rounded-pill ${routeFilter === r.id ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => setRouteFilter(r.id)}>
                {r.code}
              </button>
            ))}
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-hover table-sm align-middle mb-0 vehicles">
            <thead>
              <tr>
                <th>Unidad</th>
                <th>Sentido</th>
                <th>Estado</th>
                <th>Próximo paradero</th>
                <th className="num">Programada</th>
                <th className="num">Estimada</th>
                <th className="num">Demora</th>
                <th className="num">Velocidad</th>
                <th>Posición GPS (sim.)</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((v) => {
                const eng = s.engine.vehicles.find((x) => x.id === v.id)!;
                const eta = v.nextStopEta;
                return (
                  <tr key={v.id} className={v.status === 'fuera_servicio' ? 'is-out' : ''}>
                    <td>
                      <span className="unit">
                        <RouteBadge id={v.routeId} size="sm" />
                        <span className="font-monospace">{v.code}</span>
                      </span>
                    </td>
                    <td className="small">{v.status === 'fin_servicio' ? '—' : `→ ${v.headsign.replace('Terminal Megabus AQP S.A.C. ', 'Terminal ')}`}</td>
                    <td>
                      <StatusBadge s={v.status} />
                      {v.reason && <div className="tiny text-body-secondary">{v.reason}</div>}
                    </td>
                    <td className="small">{v.nextStopId ? <StopName id={v.nextStopId} hint={false} /> : '—'}</td>
                    <td className="num mono">{v.nextStopScheduled !== undefined ? fmtHM(v.nextStopScheduled) : '—'}</td>
                    <td className="num mono">{eta !== undefined && Number.isFinite(eta) ? fmtHM(s.engine.time + eta) : '—'}</td>
                    <td className={`num ${v.status === 'fin_servicio' || v.status === 'fuera_servicio' ? '' : delayClass(v.delay)}`}>
                      {v.status === 'fin_servicio' || v.status === 'fuera_servicio' ? '—' : fmtDelay(v.delay)}
                    </td>
                    <td className="num">{Math.round(v.speedKmh)} km/h</td>
                    <td className="mono tiny">
                      {v.position[0].toFixed(5)}, {v.position[1].toFixed(5)}
                    </td>
                    <td>
                      <div className="actions">
                        {!eng.out && v.status !== 'fin_servicio' &&
                          (eng.manualHold ? (
                            <button className="btn btn-sm btn-success" onClick={() => s.releaseVehicle(v.id)}>
                              Reanudar
                            </button>
                          ) : (
                            <button className="btn btn-sm btn-outline-secondary" onClick={() => s.holdVehicle(v.id)}>
                              Pausar
                            </button>
                          ))}
                        {eng.out ? (
                          <button className="btn btn-sm btn-success" onClick={() => s.activateVehicle(v.id)}>
                            Activar
                          </button>
                        ) : (
                          v.status !== 'fin_servicio' && (
                            <button className="btn btn-sm btn-outline-danger" onClick={() => s.withdrawVehicle(v.id)}>
                              Retirar
                            </button>
                          )
                        )}
                        <Link className="btn btn-sm btn-outline-primary" to={`/mapa?vehiculo=${v.id}`} title="Ubicar en el mapa">
                          <Icon name="map" size={14} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="fine">«Programada» y «Estimada» se refieren al próximo paradero de cada unidad. «Pausar» detiene la unidad simulada hasta «Reanudar»; «Retirar» la saca de servicio y desaparece de las próximas llegadas.</p>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-xl-6"><ScheduleEditor /></div>
        <div className="col-xl-6">
        <div className="card border-0 shadow-sm h-100">
          <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <h2 className="h5 mb-0"><i className="bi bi-journal-text text-info me-2" aria-hidden="true" />Bitácora de eventos</h2>
            <span className="text-body-secondary small">{s.engine.events.length} eventos registrados</span>
          </div>
          <ul className="log">
            {[...s.engine.log].reverse().slice(0, 60).map((l, i) => (
              <li key={i} className={`log--${l.level}`}>
                <span className="font-monospace">{fmtClock(l.t)}</span>
                <span>{l.text}</span>
              </li>
            ))}
            {!s.engine.log.length && <li className="text-body-secondary">Sin eventos todavía. Activa un escenario o gestiona una unidad.</li>}
          </ul>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

function ScheduleEditor() {
  const s = useSim(2000);
  const [routeId, setRouteId] = useState(network.routes[0].id);
  const route = routeById.get(routeId)!;
  const current = s.engine.configs[routeId];
  const [draft, setDraft] = useState<RouteConfig>(current);
  const [loadedFor, setLoadedFor] = useState(routeId);
  if (loadedFor !== routeId) {
    setLoadedFor(routeId);
    setDraft(s.engine.configs[routeId]);
  }
  const sugg = suggestedFleet(route, draft);
  const cycle = scheduledCycleTime(route, draft);
  const changed = JSON.stringify(draft) !== JSON.stringify(current);
  const upd = (patch: Partial<RouteConfig>) => setDraft({ ...draft, ...patch });
  const valid = draft.headwayMin >= 2 && draft.fleet >= 1 && draft.endMin > draft.startMin && draft.speedKmh >= 8;

  return (
    <div className="card border-0 shadow-sm h-100">
      <div className="card-body">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <h2 className="h5 mb-0"><i className="bi bi-calendar-week text-info me-2" aria-hidden="true" />Programación simulada</h2>
        <span className="badge tag tag--sim">No oficial</span>
      </div>
      <div className="btn-group btn-group-sm flex-wrap" role="group" aria-label="Ruta">
        {network.routes.map((r) => (
          <button key={r.id} className={`btn ${routeId === r.id ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setRouteId(r.id)}>
            {r.code}
          </button>
        ))}
      </div>
      <div className="detail-head detail-head--sm">
        <RouteBadge id={routeId} />
        <div>
          <strong>{route.name}</strong>
          <TypeBadge type={route.type} />
        </div>
      </div>
      <div className="form-check form-switch mb-2">
        <input className="form-check-input" type="checkbox" role="switch" id="cfg-enabled" checked={draft.enabled} onChange={(e) => upd({ enabled: e.target.checked })} />
        <label className="form-check-label" htmlFor="cfg-enabled">Ruta activa en la simulación</label>
      </div>
      <div className="form-grid">
        <label>
          Inicio del servicio
          <input className="form-control" type="time" value={fmtHM(draft.startMin * 60)} onChange={(e) => upd({ startMin: parseTime(e.target.value) / 60 })} />
        </label>
        <label>
          Fin del servicio
          <input className="form-control" type="time" value={fmtHM(draft.endMin * 60)} onChange={(e) => upd({ endMin: parseTime(e.target.value) / 60 })} />
        </label>
        <label>
          Intervalo entre salidas (min)
          <div className="inline">
            <input className="form-control" type="number" min={2} max={60} value={draft.headwayMin} onChange={(e) => upd({ headwayMin: Number(e.target.value) })} />
            {[5, 10, 15].map((h) => (
              <button key={h} type="button" className="btn btn-sm btn-outline-secondary" onClick={() => upd({ headwayMin: h })}>
                {h}
              </button>
            ))}
          </div>
        </label>
        <label>
          Unidades simuladas
          <div className="inline">
            <input className="form-control" type="number" min={1} max={30} value={draft.fleet} onChange={(e) => upd({ fleet: Number(e.target.value) })} />
            <button type="button" className="btn btn-sm btn-outline-secondary text-nowrap" onClick={() => upd({ fleet: sugg })}>
              Sugerido: {sugg}
            </button>
          </div>
        </label>
        <label>
          Velocidad de crucero (km/h)
          <input className="form-control" type="number" min={8} max={50} value={draft.speedKmh} onChange={(e) => upd({ speedKmh: Number(e.target.value) })} />
        </label>
        <label>
          Detención por paradero (s)
          <input className="form-control" type="number" min={0} max={120} value={draft.dwellSec} onChange={(e) => upd({ dwellSec: Number(e.target.value) })} />
        </label>
      </div>
      <p className="text-body-secondary small">
        Tiempo de ciclo programado ≈ <strong>{fmtMin(cycle)}</strong>. Con un intervalo de {draft.headwayMin} min se necesitan al menos <strong>{sugg}</strong> unidades.
      </p>
      {draft.fleet < sugg && (
        <div className="alert alert-warning d-flex gap-2 py-2 small">
          <Icon name="warn" size={16} />
          <div>Flota insuficiente para el intervalo elegido: las unidades acumularán demora en cada vuelta.</div>
        </div>
      )}
      <div className="d-flex flex-wrap gap-2 mt-2">
        <button className="btn btn-primary" disabled={!changed || !valid} onClick={() => s.setRouteConfig(routeId, draft)}>
          Aplicar y recalcular
        </button>
        <button className="btn btn-outline-secondary" disabled={!changed} onClick={() => setDraft(current)}>
          Descartar
        </button>
        <button
          className="btn btn-link text-body-secondary"
          onClick={() => {
            if (confirm('¿Restaurar la programación por defecto de todas las rutas?')) {
              s.restoreDefaults();
              setLoadedFor('');
            }
          }}
        >
          Restaurar valores por defecto
        </button>
      </div>
      <p className="fine">
        Al aplicar, el motor recalcula la jornada desde el inicio del servicio con la nueva programación y reproduce los eventos registrados hasta la hora actual. La programación se guarda
        en este navegador.
      </p>
      </div>
    </div>
  );
}
