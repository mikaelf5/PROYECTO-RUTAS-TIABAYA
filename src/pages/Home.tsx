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
  const featured = stopById.get(FEATURED_STOP)!;
  const arrivals = s.provider.arrivals(FEATURED_STOP);

  const next = arrivals[0];
  return (
    <div className="page home">
      {/* portada */}
      <section className="hero2">
        <div className="row g-4 g-xl-5 align-items-center">
          <div className="col-lg-6">
            <span className="chip-pill mb-3">
              <span className="live-dot" aria-hidden="true" /> Tiabaya · Arequipa
            </span>
            <h1 className="hero2__title">
              Sabe <span className="resaltado">cuándo llega</span> tu bus.
            </h1>
            <p className="hero2__lead">
              Elige tu paradero y mira qué líneas pasan, hacia dónde van y en cuántos minutos llega la siguiente combi. En la web, en el celular y en el panel del paradero.
            </p>
            <div className="d-flex flex-wrap gap-2 mt-4">
              {!s.running && (
                <button className="btn btn-info btn-lg" onClick={s.play}>
                  <Icon name="play" /> {s.started ? 'Reanudar' : 'Iniciar demostración'}
                </button>
              )}
              <Link to="/mapa" className={`btn btn-lg ${s.running ? 'btn-info' : 'btn-primary'}`}>
                <Icon name="map" /> Ver mapa en vivo
              </Link>
              <Link to={`/panel/${FEATURED_STOP}`} className="btn btn-lg btn-outline-primary">
                <Icon name="panel" /> Panel del paradero
              </Link>
            </div>
            <dl className="hero2__stats">
              <div>
                <dt>Rutas</dt>
                <dd>{network.routes.length}</dd>
              </div>
              <div>
                <dt>Paraderos</dt>
                <dd>{network.stops.length}</dd>
              </div>
              <div>
                <dt>Combis en ruta</dt>
                <dd>{active}</dd>
              </div>
              <div>
                <dt>Hora</dt>
                <dd className="font-monospace">{fmtClock(s.engine.time, false)}</dd>
              </div>
            </dl>
          </div>
          <div className="col-lg-6">
            <div className="hero2__map">
              <TransitMap compact initialView="tiabaya" onSelectStop={(id) => nav(`/paraderos/${id}`)} onSelectRoute={(id) => nav(`/rutas/${id}`)} />
              <div className="hero2__next" aria-live="polite">
                <span className="hero2__next-k">Próxima en la Plaza de Tiabaya</span>
                {next ? (
                  <span className="hero2__next-v">
                    <RouteBadge id={next.routeId} /> {next.atStop ? 'Ahora' : fmtEta(next.eta)}
                  </span>
                ) : (
                  <span className="hero2__next-v">Sin unidades</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* llegadas y rutas */}
      <section className="sec">
        <div className="sec__head">
          <h2>Próximas llegadas</h2>
          <p>
            {featured.name} · {stopHint(FEATURED_STOP)}
          </p>
        </div>
        <div className="row g-3">
          <div className="col-lg-7">
            <div className="card h-100">
              <div className="card-body">
                <ArrivalsTable arrivals={arrivals} limit={6} compact />
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
                  <span className="fine m-0">Tiempos estimados: pueden variar según el tránsito.</span>
                  <Link className="link-arrow" to={`/paraderos/${FEATURED_STOP}`}>
                    Ver paradero <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="d-grid gap-3">
              {network.routes.map((r) => (
                <Link key={r.id} to={`/rutas/${r.id}`} className="card route-card" style={{ ['--c' as string]: r.color }}>
                  <span className="card-body d-flex gap-3 align-items-center">
                    <RouteBadge id={r.id} size="lg" />
                    <span className="min-w-0 flex-grow-1">
                      <span className="route-card__name">{r.name}</span>
                      <TypeBadge type={r.type} />
                    </span>
                    <i className="bi bi-arrow-right route-card__go" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* cómo funciona: línea de tiempo con nodos */}
      <section className="sec">
        <div className="sec__head">
          <h2>Cómo funciona</h2>
          <p>Tres pasos para no volver a esperar sin saber.</p>
        </div>
        <ol className="historial">
          {[
            ['geo-alt-fill', 'Elige tu paradero', 'Búscalo por nombre o tócalo en el mapa. Verás qué líneas pasan y hacia dónde van.', '#2b59c3'],
            ['hourglass-split', 'Mira cuánto falta', 'Cada combi envía su ubicación y el sistema calcula en cuántos minutos llega a tu paradero.', '#a23b9c'],
            ['emoji-smile', 'Sal a tiempo', 'Consulta desde el celular o en el panel del paradero y evita esperas largas sin saber.', '#d92d20'],
          ].map(([ic, t, d, c], i) => (
            <li className="historial__item" key={t} style={{ ['--c' as string]: c }}>
              <span className="nodo" aria-hidden="true">
                <i className={`bi bi-${ic}`} />
              </span>
              <div className="historial__body">
                <span className="historial__n">Paso {i + 1}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* módulos */}
      <section className="sec">
        <div className="sec__head">
          <h2>Explora</h2>
          <p>Todo lo que puedes hacer en Tiabaya en Ruta.</p>
        </div>
        <div className="row g-3">
          {MODULES.map((m) => (
            <div className="col-sm-6 col-lg-4" key={m.to}>
              <Link to={m.to} className="card h-100 mod-card">
                <span className="card-body d-flex flex-column">
                  <span className="mod-card__icon">
                    <Icon name={m.icon} size={22} />
                  </span>
                  <span className="mod-card__t">{m.title}</span>
                  <span className="mod-card__d">{m.text}</span>
                  <span className="link-arrow mt-auto pt-3">
                    Abrir <i className="bi bi-arrow-right" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* bloque sólido de cierre */}
      <section className="bloque-rojo">
        <div className="row g-3 align-items-center">
          <div className="col-lg-8">
            <h2>Mira el panel del paradero en vivo.</h2>
            <p>La pantalla que se instalaría en la Plaza de Tiabaya, con las próximas llegadas de cada línea.</p>
          </div>
          <div className="col-lg-4 text-lg-end">
            <Link to={`/panel/${FEATURED_STOP}`} className="btn btn-light btn-lg">
              Abrir panel <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
