import { Link, useNavigate } from 'react-router-dom';
import TransitMap from '../components/TransitMap';
import { ArrivalsTable, Icon, RouteBadge, TypeBadge } from '../components/ui';
import { FEATURED_STOP, network, stopById, stopHint } from '../data/network';
import { useSim } from '../sim/store';
import { fmtClock, fmtEta } from '../utils/format';

const MODULES = [
  { to: '/mapa', icon: 'map', title: 'Mapa en vivo', text: 'Mira las combis moviéndose por sus rutas y toca un paradero.' },
  { to: '/paraderos', icon: 'stop', title: 'Consulta de paraderos', text: 'Qué líneas pasan, hacia dónde van y cuánto falta para la próxima unidad.' },
  { to: '/rutas', icon: 'route', title: 'Consulta de rutas', text: 'Recorrido, paraderos en orden, frecuencia y horario.' },
  { to: '/panel', icon: 'panel', title: 'Panel electrónico', text: 'Pantalla de alto contraste como la que se instalaría en un paradero.' },
  { to: '/control', icon: 'control', title: 'Centro de control', text: 'Para el operador: estado de las combis, retrasos y horarios.' },
  { to: '/acerca', icon: 'info', title: 'Acerca del proyecto', text: 'Qué problema resuelve y cómo nació la idea.' },
];

export default function Home() {
  const s = useSim(500);
  const nav = useNavigate();
  const vehicles = s.provider.vehicles();
  const active = vehicles.filter((v) => !['fuera_servicio', 'fin_servicio', 'en_terminal'].includes(v.status)).length;
  const delayed = vehicles.filter((v) => v.status === 'retrasado').length;
  const featured = stopById.get(FEATURED_STOP)!;
  const arrivals = s.provider.arrivals(FEATURED_STOP);
  const docCount = network.routes.filter((r) => r.type === 'documentada').length;
  const propCount = network.routes.length - docCount;

  const next = arrivals[0];
  return (
    <div className="page home ed">
      {/* 01 — portada */}
      <section className="ed-hero ed-section">
        <div className="row g-0 align-items-stretch">
          <div className="col-lg-6 ed-hero__text">
            <span className="ed-eyebrow">
              01 / 05 <span className="ed-eyebrow__rule" />
            </span>
            <h1 className="ed-display">
              Sabe cuándo
              <br />
              llega tu bus<span className="text-info">.</span>
            </h1>
            <p className="ed-kicker">Que esperar el transporte deje de ser una incertidumbre.</p>
            <p className="ed-lead">
              Tiabaya en Ruta muestra tu ruta, tu paradero y cuánto falta para la siguiente unidad, en la web, en el celular y en un panel electrónico de paradero, inspirado en el
              Metro de Madrid y adaptado a las combis de Tiabaya.
            </p>
            <span className="ed-rule" />
            <div className="d-flex flex-wrap gap-2">
              {!s.running && (
                <button className="btn btn-info btn-lg ed-btn" onClick={s.play}>
                  {s.started ? 'Reanudar simulación' : 'Iniciar simulación'} <i className="bi bi-play-fill" aria-hidden="true" />
                </button>
              )}
              <Link to="/mapa" className={`btn btn-lg ed-btn ${s.running ? 'btn-info' : 'btn-primary'}`}>
                Ver mapa en vivo <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
              <Link to={`/panel/${FEATURED_STOP}`} className="btn btn-lg btn-outline-primary ed-btn">
                Panel del paradero <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="col-lg-6 ed-hero__visual">
            <span className="ed-hero__disc" aria-hidden="true" />
            <div className="ed-hero__map">
              <TransitMap compact initialView="tiabaya" onSelectStop={(id) => nav(`/paraderos/${id}`)} onSelectRoute={(id) => nav(`/rutas/${id}`)} />
            </div>
            <div className="ed-hero__note">
              {next ? (
                <>
                  <span className="ed-hero__note-k">Próxima en la plaza</span>
                  <span className="ed-hero__note-v">
                    <RouteBadge id={next.routeId} size="sm" /> {next.atStop ? 'Ahora' : fmtEta(next.eta)}
                  </span>
                </>
              ) : (
                <span className="ed-hero__note-k">Sin unidades próximas</span>
              )}
            </div>
            <div className="ed-hero__side d-none d-xl-block">
              Tiabaya
              <br />
              Arequipa
              <br />
              Perú
            </div>
          </div>
        </div>
      </section>

      {/* cifras */}
      <section className="ed-stats">
        <div className="row g-0">
          {[
            ['Rutas', network.routes.length, `${docCount} en servicio · ${propCount} propuesta`],
            ['Paraderos', network.stops.length, 'en Tiabaya y alrededores'],
            ['Combis en ruta', active, delayed ? `${delayed} con retraso` : 'todas a tiempo'],
            ['Hora', fmtClock(s.engine.time), 'de la demostración'],
          ].map(([k, v, h]) => (
            <div className="col-6 col-lg-3 ed-stat" key={k as string}>
              <span className="ed-stat__k">{k}</span>
              <span className={`ed-stat__v ${k === 'Hora' ? 'font-monospace' : ''}`}>{v}</span>
              <span className="ed-stat__h">{h}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 02 — llegadas y rutas */}
      <section className="ed-section ed-split">
        <div className="row g-0">
          <div className="col-lg-8 ed-split__main">
            <div className="ed-head">
              <span className="ed-num">02</span>
              <span className="ed-label">En vivo</span>
              <span className="ed-head__rule" />
              <Link className="ed-link" to={`/paraderos/${FEATURED_STOP}`}>
                Ver paradero <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
            <h2 className="ed-title">Próximas llegadas</h2>
            <p className="ed-sub">
              {featured.name} · {stopHint(FEATURED_STOP)}
            </p>
            <ArrivalsTable arrivals={arrivals} limit={6} compact />
            <p className="fine">Tiempos estimados: pueden variar según el tránsito.</p>
          </div>
          <aside className="col-lg-4 ed-split__side">
            <h2 className="ed-title ed-title--sm">Rutas</h2>
            <span className="ed-rule" />
            <ul className="ed-list">
              {network.routes.map((r) => (
                <li key={r.id}>
                  <Link to={`/rutas/${r.id}`}>
                    <RouteBadge id={r.id} size="sm" />
                    <span className="min-w-0">
                      <span className="d-block">{r.name}</span>
                      <TypeBadge type={r.type} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="ed-link mt-3" to="/rutas">
              Ver todas las rutas <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>

      {/* 03 — cómo funciona */}
      <section className="ed-section">
        <div className="ed-head">
          <span className="ed-num">03</span>
          <span className="ed-label">Cómo funciona</span>
          <span className="ed-head__rule" />
        </div>
        <div className="row g-0 ed-steps">
          {[
            ['A', 'Elige tu paradero', 'Búscalo por nombre o tócalo en el mapa. Verás qué líneas pasan y hacia dónde van.'],
            ['B', 'Mira cuánto falta', 'Cada combi envía su ubicación y el sistema calcula en cuántos minutos llega a tu paradero.'],
            ['C', 'Sal a tiempo', 'Consulta desde el celular o en el panel del paradero y evita esperas largas sin saber.'],
          ].map(([n, t, d]) => (
            <div className="col-md-4 ed-step" key={n}>
              <span className="ed-step__n">{n}</span>
              <h3 className="ed-title ed-title--sm">{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 04 — módulos */}
      <section className="ed-section">
        <div className="ed-head">
          <span className="ed-num">04</span>
          <span className="ed-label">Módulos del sistema</span>
          <span className="ed-head__rule" />
        </div>
        <div className="row g-3">
          {MODULES.map((m, i) => (
            <div className="col-sm-6 col-lg-4" key={m.to}>
              <Link to={m.to} className="ed-card">
                <span className={`ed-card__media ed-card__media--${i % 3}`}>
                  <Icon name={m.icon} size={54} />
                </span>
                <span className="ed-card__meta">
                  <span>
                    <span className="ed-card__n">{String(i + 1).padStart(3, '0')}</span>
                    <span className="ed-card__t">{m.title}</span>
                    <span className="ed-card__d">{m.text}</span>
                  </span>
                  <span className="ed-card__go" aria-hidden="true">
                    <i className="bi bi-arrow-right" />
                  </span>
                </span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 05 — cierre */}
      <section className="ed-cta">
        <div className="row g-0 align-items-end">
          <div className="col-lg-7">
            <span className="ed-num text-info">05</span>
            <h2 className="ed-display ed-display--md">
              Mira el panel
              <br />
              del paradero.
            </h2>
            <p className="ed-kicker">La pantalla que se instalaría en la Plaza de Tiabaya, en vivo.</p>
            <Link to={`/panel/${FEATURED_STOP}`} className="btn btn-light btn-lg ed-btn mt-2">
              Abrir panel <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
          <div className="col-lg-5 ed-cta__coords">
            <span>16.45° S</span>
            <span>71.59° O</span>
            <span className="ed-cta__small">Tiabaya · Arequipa</span>
          </div>
        </div>
      </section>
    </div>
  );
}
