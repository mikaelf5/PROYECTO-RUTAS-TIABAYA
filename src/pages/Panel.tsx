import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon, PageHead } from '../components/ui';
import { FEATURED_STOP, network, routeById, stopById, stopHint } from '../data/network';
import type { Arrival } from '../sim/engine';
import { useSim } from '../sim/store';
import { fmtClock, fmtMinSec, normalize, simDateLabel } from '../utils/format';

type Formato = 'min' | 'mmss';
type Estilo = 'led' | 'ambar';

interface Row {
  key: string;
  routeId: string;
  headsign: string;
  arrivals: Arrival[];
}

function statusOf(a?: Arrival): { text: string; tone: string } {
  if (!a) return { text: 'Sin unidades próximas', tone: 'muted' };
  if (a.status === 'incidencia') return { text: 'Detenida por incidencia', tone: 'warn' };
  if (a.atStop) return { text: 'En paradero', tone: 'ok' };
  if (a.delay > 180) return { text: `Retraso +${Math.round(a.delay / 60)} min`, tone: 'warn' };
  if (a.eta < 60) return { text: 'Llegando', tone: 'ok' };
  return { text: 'En camino', tone: 'ok' };
}

export default function Panel() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const stopId = id && stopById.get(id) ? id : FEATURED_STOP;
  const presentation = params.get('modo') === 'presentacion';
  const formato: Formato = params.get('formato') === 'mmss' ? 'mmss' : 'min';
  const estilo: Estilo = params.get('estilo') === 'ambar' ? 'ambar' : 'led';
  const setOpt = (k: 'formato' | 'estilo', v: string) => {
    const p = new URLSearchParams(params);
    p.set(k, v);
    setParams(p, { replace: true });
  };
  const optQuery = `formato=${formato}&estilo=${estilo}`;
  const presentationPath = `/panel/${stopId}?modo=presentacion&${optQuery}`;
  // Con HashRouter (versión de un solo archivo HTML) la ruta va después de «#».
  const presentationUrl = import.meta.env.VITE_HASH_ROUTER ? `${location.href.split('#')[0]}#${presentationPath}` : presentationPath;
  const s = useSim(250);
  const board = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [isFs, setIsFs] = useState(false);

  useEffect(() => {
    const f = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);

  const stop = stopById.get(stopId)!;
  const arrivals = s.provider.arrivals(stopId);
  const rows: Row[] = (() => {
    const m = new Map<string, Row>();
    // incluir todas las líneas/sentidos que sirven el paradero, aunque no tengan unidades próximas
    for (const x of stop.served) {
      const r = routeById.get(x.routeId)!;
      const d = r.directions.find((dd) => dd.id === x.dirId)!;
      if (d.stopIds[d.stopIds.length - 1] === stopId) continue;
      const key = `${r.id}|${d.headsign}`;
      if (!m.has(key)) m.set(key, { key, routeId: r.id, headsign: d.headsign, arrivals: [] });
    }
    for (const a of arrivals) {
      const key = `${a.routeId}|${a.headsign}`;
      const row = m.get(key) ?? { key, routeId: a.routeId, headsign: a.headsign, arrivals: [] };
      if (row.arrivals.length < 3) row.arrivals.push(a);
      m.set(key, row);
    }
    return [...m.values()].sort((a, b) => (a.arrivals[0]?.eta ?? 1e9) - (b.arrivals[0]?.eta ?? 1e9));
  })();

  const messages = s.engine.log.filter((l) => l.level !== 'info').slice(-3).reverse();
  const anyService = rows.some((r) => r.arrivals.length);

  const options = network.stops.filter((x) => !q || normalize(`${x.name} ${stopHint(x.id)}`).includes(normalize(q)));

  /** Tiempo para el panel: «3 min» (como en un paradero real) o «03:12» (demostración). */
  const fmtBoard = (a?: Arrival) => {
    if (!a) return formato === 'min' ? '--' : '--:--';
    if (a.atStop) return 'AHORA';
    if (formato === 'mmss') return fmtMinSec(a.eta);
    const m = Math.round(a.eta / 60);
    return m < 1 ? '<1 min' : `${m} min`;
  };

  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else board.current?.requestFullscreen?.();
  };

  const boardEl = (
    <div ref={board} className={`board board--${estilo} ${presentation ? 'board--presentation' : ''}`} aria-live="polite">
      <div className="board__head">
        <div>
          <span className="board__label">PARADERO</span>
          <h2 className="board__stop">{stop.name}</h2>
          <span className="board__hint">{stopHint(stopId)}</span>
        </div>
        <div className="board__clock">
          <span className="board__time">{fmtClock(s.engine.time)}</span>
          <span className="board__date">{simDateLabel()} · hora simulada</span>
        </div>
      </div>
      <div className="board__table" role="table" aria-label="Próximas llegadas">
        <div className="board__row board__row--head" role="row">
          <span role="columnheader">Línea</span>
          <span role="columnheader">Destino</span>
          <span role="columnheader" className="hide-xs">Unidad</span>
          <span role="columnheader" className="r">Próxima</span>
          <span role="columnheader" className="r hide-xs">2.ª</span>
          <span role="columnheader" className="r hide-xs">3.ª</span>
          <span role="columnheader">Estado</span>
        </div>
        {rows.map((row) => {
          const r = routeById.get(row.routeId)!;
          const st = statusOf(row.arrivals[0]);
          return (
            <div key={row.key} className="board__row" role="row">
              <span role="cell">
                <span className={`board__line ${r.type === 'propuesta' ? 'is-prop' : ''}`} style={{ ['--c' as string]: r.color }}>
                  {r.code}
                </span>
              </span>
              <span role="cell" className="board__dest">
                {row.headsign.replace('Terminal Megabus AQP S.A.C. ', 'Terminal ')}
                {r.type === 'propuesta' && <small> · ruta propuesta</small>}
                {row.arrivals[0] && <small className="board__unit-xs"> · {row.arrivals[0].vehicleCode}</small>}
              </span>
              <span role="cell" className="board__unit hide-xs">
                {row.arrivals[0] ? `#${row.arrivals[0].vehicleCode}` : '—'}
              </span>
              <span role="cell" className="r board__eta">
                {fmtBoard(row.arrivals[0])}
              </span>
              <span role="cell" className="r board__eta2 hide-xs">
                {fmtBoard(row.arrivals[1])}
              </span>
              <span role="cell" className="r board__eta2 hide-xs">
                {fmtBoard(row.arrivals[2])}
              </span>
              <span role="cell" className={`board__status is-${st.tone}`}>
                {st.text}
              </span>
            </div>
          );
        })}
        {!anyService && <div className="board__empty">No hay unidades próximas en este momento. Servicio simulado fuera de horario o sin unidades disponibles.</div>}
      </div>
      <div className="board__foot">
        <div className="board__ticker">
          <div className="board__ticker-inner">
            {messages.map((m, i) => (
              <span key={i} className={`msg msg--${m.level}`}>
                ⚠ {fmtClock(m.t, false)} — {m.text}
              </span>
            ))}
            <span>{formato === 'mmss' ? 'Tiempos en minutos:segundos' : 'Tiempos en minutos'} · Estimaciones, no garantizan la hora exacta de llegada.</span>
            <span>SIMULACIÓN ACADÉMICA — DATOS FICTICIOS, NO OPERATIVOS.</span>
          </div>
        </div>
      </div>
      {presentation && (
        <div className="board__exit">
          <button onClick={fullscreen}>{isFs ? 'Salir de pantalla completa' : 'Pantalla completa'}</button>
          <Link to={`/panel/${stopId}?${optQuery}`}>Volver a la plataforma</Link>
        </div>
      )}
    </div>
  );

  if (presentation) return <div className="presentation">{boardEl}</div>;

  return (
    <div className="page">
      <PageHead title="Panel electrónico del paradero" text="Así se vería la pantalla instalada en el paradero, con las próximas llegadas de cada línea." />
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-4 col-xl-3">
              <label className="form-label small fw-bold text-body-secondary mb-1" htmlFor="p-filtro">
                Buscar paradero
              </label>
              <div className="input-group">
                <span className="input-group-text bg-body">
                  <Icon name="search" size={15} />
                </span>
                <input id="p-filtro" type="search" className="form-control" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar…" />
              </div>
            </div>
            <div className="col-md-8 col-xl-5">
              <label className="form-label small fw-bold text-body-secondary mb-1" htmlFor="p-paradero">
                Paradero
              </label>
              <select id="p-paradero" className="form-select" value={stopId} onChange={(e) => nav(`/panel/${e.target.value}?${optQuery}`)}>
                {options.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} — {stopHint(x.id)}
                  </option>
                ))}
                {!options.some((o) => o.id === stopId) && <option value={stopId}>{stop.name}</option>}
              </select>
            </div>
            <div className="col-6 col-md-3 col-xl-2">
              <label className="form-label small fw-bold text-body-secondary mb-1">Tiempo</label>
              <div className="btn-group w-100" role="group" aria-label="Formato del tiempo">
                <button className={`btn ${formato === 'min' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setOpt('formato', 'min')}>
                  min
                </button>
                <button className={`btn ${formato === 'mmss' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setOpt('formato', 'mmss')}>
                  mm:ss
                </button>
              </div>
            </div>
            <div className="col-6 col-md-3 col-xl-2">
              <label className="form-label small fw-bold text-body-secondary mb-1">Pantalla</label>
              <div className="btn-group w-100" role="group" aria-label="Estilo de la pantalla">
                <button className={`btn ${estilo === 'led' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setOpt('estilo', 'led')}>
                  Color
                </button>
                <button className={`btn ${estilo === 'ambar' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setOpt('estilo', 'ambar')}>
                  Ámbar
                </button>
              </div>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2 mt-3">
            <button className="btn btn-info fw-bold" onClick={fullscreen}>
              <Icon name="full" size={16} /> Pantalla completa
            </button>
            <button className="btn btn-outline-primary" onClick={() => window.open(presentationUrl, `panel-${stopId}`, 'width=1280,height=760')}>
              <Icon name="external" size={16} /> Abrir en ventana nueva
            </button>
            <Link className="btn btn-outline-secondary" to={`/mapa?paradero=${stopId}`}>
              <Icon name="map" size={16} /> Elegir en el mapa
            </Link>
          </div>
        </div>
      </div>
      {boardEl}
    </div>
  );
}
