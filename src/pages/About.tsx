import { Link } from 'react-router-dom';
import { PageHead, RouteBadge, TypeBadge } from '../components/ui';
import { network } from '../data/network';

const TYPE_LABEL: Record<string, string> = {
  oficial: 'Oficial',
  periodistica: 'Periodística',
  colaborativa: 'Colaborativa',
  cartografica: 'Cartográfica',
};

export function ArchitectureDiagram() {
  return (
    <svg viewBox="0 0 860 300" className="diagram" role="img" aria-label="Arquitectura: fuente de datos, motor, estado central y vistas">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 10 5 0 10z" fill="currentColor" />
        </marker>
      </defs>
      <g fontFamily="inherit" fontSize="13">
        <rect x="10" y="30" width="190" height="96" rx="12" className="d-box d-box--data" />
        <text x="105" y="58" textAnchor="middle" className="d-title">Datos de la red</text>
        <text x="105" y="80" textAnchor="middle">network.json: rutas,</text>
        <text x="105" y="97" textAnchor="middle">paraderos, sectores, fuentes</text>
        <text x="105" y="114" textAnchor="middle" className="d-small">WikiRoutes · OSM · OSRM</text>

        <rect x="10" y="160" width="190" height="110" rx="12" className="d-box d-box--sim" />
        <text x="105" y="186" textAnchor="middle" className="d-title">Proveedor de datos</text>
        <text x="105" y="208" textAnchor="middle">SimulationDataProvider</text>
        <text x="105" y="226" textAnchor="middle" className="d-small">(hoy: GPS ficticio)</text>
        <text x="105" y="248" textAnchor="middle" className="d-dash">GpsDataProvider</text>
        <text x="105" y="264" textAnchor="middle" className="d-small">(futuro, con autorización)</text>

        <rect x="250" y="70" width="220" height="160" rx="12" className="d-box d-box--engine" />
        <text x="360" y="98" textAnchor="middle" className="d-inv d-title">Motor de simulación</text>
        <text x="360" y="122" textAnchor="middle" className="d-inv">Reloj simulado (paso 1 s)</text>
        <text x="360" y="142" textAnchor="middle" className="d-inv">Movimiento sobre geometría</text>
        <text x="360" y="162" textAnchor="middle" className="d-inv">Horarios e intervalos</text>
        <text x="360" y="182" textAnchor="middle" className="d-inv">Cálculo de ETA y demora</text>
        <text x="360" y="202" textAnchor="middle" className="d-inv">Escenarios y eventos</text>

        <rect x="520" y="105" width="130" height="90" rx="12" className="d-box d-box--state" />
        <text x="585" y="138" textAnchor="middle" className="d-title">Estado</text>
        <text x="585" y="158" textAnchor="middle" className="d-title">central</text>
        <text x="585" y="178" textAnchor="middle" className="d-small">store + sincronización</text>

        {['Mapa en vivo', 'Rutas y paraderos', 'Panel electrónico', 'Centro de control'].map((t, i) => (
          <g key={t}>
            <rect x="700" y={20 + i * 68} width="150" height="50" rx="10" className="d-box d-box--view" />
            <text x="775" y={50 + i * 68} textAnchor="middle">
              {t}
            </text>
            <path d={`M650 150 C 675 150, 675 ${45 + i * 68}, 698 ${45 + i * 68}`} className="d-arrow" markerEnd="url(#arr)" />
          </g>
        ))}
        <path d="M200 78 C 225 78, 225 120, 248 120" className="d-arrow" markerEnd="url(#arr)" />
        <path d="M200 215 C 225 215, 225 180, 248 180" className="d-arrow" markerEnd="url(#arr)" />
        <path d="M470 150 L 518 150" className="d-arrow" markerEnd="url(#arr)" />
        <path d="M775 290 C 600 300, 470 290, 380 232" className="d-arrow d-arrow--back" markerEnd="url(#arr)" />
        <text x="600" y="292" textAnchor="middle" className="d-small">acciones de control: escenarios, pausas, programación</text>
      </g>
    </svg>
  );
}

export default function About() {
  return (
    <div className="page about">
      <PageHead title="Acerca del proyecto" text="Tiabaya en Ruta — Sistema Inteligente de Información y Monitoreo del Transporte Público (prototipo académico)." />

      <div className="grid-2">
        <div className="card border-0 shadow-sm card-pad prose">
          <h2 className="h5 fw-bold mb-3">El problema</h2>
          <p>
            Según el testimonio que origina el proyecto, en Tiabaya se puede esperar 10, 15, 20 o incluso 25 minutos sin saber cuándo llegará la siguiente unidad. Sin información,
            no es posible planificar el viaje.
          </p>
          <p>
            <em>Diario El Pueblo</em> (12/08/2024) informó que, de unas 78 unidades habilitadas mencionadas por la autoridad distrital, solo entre 50 y 60 estarían operando, y señaló
            dificultades de cobertura en Patasagua, Alto San José, Santa Teresa y Las Peñas, con más de 3 000 residentes afectados según el medio.{' '}
            <strong>Son cifras periodísticas de 2024</strong>, no un censo actual.
          </p>
          <ul>
            <li>Falta de predictibilidad.</li>
            <li>Información insuficiente y dispersa.</li>
            <li>Dificultad para supervisar el cumplimiento de horarios.</li>
            <li>Cobertura desigual en sectores periféricos.</li>
          </ul>
        </div>
        <div className="card border-0 shadow-sm card-pad prose">
          <h2 className="h5 fw-bold mb-3">La propuesta</h2>
          <p>
            Adaptar la lógica de información al pasajero de sistemas como el Metro de Madrid —mapa de líneas, paraderos identificados y paneles con las próximas llegadas— a la realidad
            de las combis y buses de Tiabaya. <strong>No se propone construir un metro.</strong>
          </p>
          <ol>
            <li>
              <strong>Planificación del servicio</strong>: rutas, paraderos, horarios e intervalos.
            </li>
            <li>
              <strong>Monitoreo de vehículos</strong>: ubicación GPS (hoy simulada) y comparación con el horario.
            </li>
            <li>
              <strong>Información al pasajero</strong>: plataforma web y panel electrónico en el paradero.
            </li>
          </ol>
          <p className="text-body-secondary small">Objetivos de Desarrollo Sostenible a los que podría contribuir: ODS 11, ODS 9 y ODS 10.</p>
        </div>
      </div>

      <div className="card border-0 shadow-sm card-pad">
        <h2 className="h5 fw-bold mb-3">¿Qué es real, qué es propuesto y qué es simulado?</h2>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Elemento</th>
                <th>Clasificación</th>
                <th>Origen</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Mapa base, calles, límite distrital</td>
                <td>Cartografía real</td>
                <td>Mapa base Esri Light Gray (datos de Esri, HERE, Garmin y OpenStreetMap)</td>
              </tr>
              <tr>
                <td>Rutas T21, T26, T28 y sus paraderos</td>
                <td>
                  <TypeBadge type="documentada" />
                </td>
                <td>WikiRoutes (fuente colaborativa), consultada el 05/12/2026. Requiere confirmación oficial de la MPA.</td>
              </tr>
              <tr>
                <td>Trazado entre paraderos</td>
                <td>Calculado</td>
                <td>OSRM sobre la red vial de OSM; puede diferir del recorrido real de las unidades.</td>
              </tr>
              <tr>
                <td>Ruta P1 y sus paraderos</td>
                <td>
                  <TypeBadge type="propuesta" />
                </td>
                <td>Propuesta académica por vías existentes de OSM. Ubicaciones referenciales.</td>
              </tr>
              <tr>
                <td>Vehículos, posiciones GPS, horarios, intervalos, ETA, retrasos, escenarios</td>
                <td>
                  <span className="badge tag tag--sim">Simulado</span>
                </td>
                <td>Motor de simulación del prototipo. Parámetros configurables, no oficiales.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="card border-0 shadow-sm card-pad">
        <h2 className="h5 fw-bold mb-3">Arquitectura</h2>
        <ArchitectureDiagram />
        <p className="text-body-secondary small">
          Toda la aplicación se ejecuta en el navegador (React + TypeScript + Leaflet), sin backend. La interfaz consume una estructura común de vehículos; reemplazar el proveedor
          simulado por uno GPS no exige rehacer las vistas.
        </p>
      </div>

      <div className="card border-0 shadow-sm card-pad">
        <h2 className="h5 fw-bold mb-1">Del prototipo al paradero real</h2>
        <p className="text-body-secondary small">Cómo funcionaría con GPS reales, según la propuesta técnica del proyecto (cada paso indica qué lo reemplaza en la maqueta).</p>
        <div className="row g-3 flow">
          {[
            ['geo-alt-fill', '1. GPS en el bus', 'Envía latitud, longitud y velocidad cada 3–5 s por 4G (MQTT).', 'Maqueta: simulador del navegador o un celular.'],
            ['hdd-network', '2. Servidor', 'Ubica el bus sobre la ruta (map-matching) y calcula el ETA a cada paradero.', 'Maqueta: motor de simulación de esta web.'],
            ['database', '3. Datos GTFS', 'Rutas, paraderos y horarios en el estándar internacional GTFS / GTFS-RT.', 'Maqueta: archivo network.json.'],
            ['display', '4. Panel del paradero', 'Pantalla LED o E-Ink con ESP32 que recibe las próximas 3 llegadas por línea.', 'Maqueta: tablet o monitor con el panel en pantalla completa.'],
          ].map(([ic, t, d, m]) => (
            <div className="col-sm-6 col-xl-3" key={t}>
              <div className="flow__step h-100">
                <i className={`bi bi-${ic} fs-3 text-info`} aria-hidden="true" />
                <h3 className="h6 fw-bold mt-2 mb-1">{t}</h3>
                <p className="small mb-2">{d}</p>
                <p className="small text-body-secondary mb-0">
                  <i className="bi bi-tools me-1" aria-hidden="true" />
                  {m}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="card border-0 shadow-sm card-pad prose">
          <h2 className="h5 fw-bold mb-3">Cálculo del tiempo estimado de llegada</h2>
          <p className="formula">ETA = tiempo de recorrido restante + tiempo de detenciones previstas</p>
          <p className="formula">tiempo de recorrido = distancia restante sobre la ruta ÷ velocidad estimada</p>
          <ul>
            <li>La distancia se mide sobre la geometría de la ruta, no en línea recta.</li>
            <li>Velocidad estimada = 50 % velocidad programada (ajustada por escenario) + 50 % velocidad observada suavizada de la unidad.</li>
            <li>Se suman las detenciones previstas en paraderos intermedios (incluye frenado y arranque) y la regulación en terminales.</li>
            <li>Si la unidad está detenida por una incidencia, se suma el tiempo restante de detención.</li>
            <li>Demora = hora estimada − hora programada. Retrasado si supera 3 minutos.</li>
          </ul>
        </div>
        <div className="card border-0 shadow-sm card-pad prose">
          <h2 className="h5 fw-bold mb-3">Limitaciones</h2>
          <ul>
            <li>No hay conexión con GPS reales ni con sistemas de las empresas.</li>
            <li>Los recorridos documentados provienen de una fuente colaborativa; no se encontró en línea un padrón oficial vigente con geometría.</li>
            <li>El trazado calculado por OSRM puede no coincidir con las calles que usan las unidades.</li>
            <li>La correspondencia entre «Las Peñas» (prensa) y «Virgen de las Peñas» (OSM) está pendiente de confirmar.</li>
            <li>La ruta P1 no ha sido verificada en campo (estado de la vía, pendientes, giros).</li>
            <li>No se ha validado con pasajeros reales: solo pruebas funcionales del prototipo.</li>
          </ul>
        </div>
      </div>

      <div className="card border-0 shadow-sm card-pad prose">
        <h2 className="h5 fw-bold mb-3">Guion de pruebas funcionales</h2>
        <ol className="checklist">
          <li>
            El mapa carga y muestra Tiabaya y su entorno → <Link to="/mapa">Mapa en vivo</Link>.
          </li>
          <li>Activar y desactivar rutas con las casillas del panel lateral.</li>
          <li>Seleccionar un paradero: aparecen las rutas que pasan y sus próximas llegadas.</li>
          <li>Iniciar la simulación: los vehículos se desplazan por sus recorridos.</li>
          <li>Los tiempos estimados disminuyen al avanzar el reloj (probar 10x o «+5 min»).</li>
          <li>
            El <Link to="/panel">panel electrónico</Link> muestra las mismas unidades y tiempos que el mapa.
          </li>
          <li>
            En el <Link to="/control">centro de control</Link>, el escenario «Retraso» incrementa ETA y demoras.
          </li>
          <li>Pausar y reanudar conserva la posición y la hora simulada.</li>
          <li>Reducir la ventana del navegador o abrir en un teléfono: la interfaz se adapta.</li>
        </ol>
        <p className="text-body-secondary small">Además, el código incluye pruebas automatizadas del motor (npm test): reproducibilidad, continuidad del movimiento, ETA, retrasos, fuera de servicio y pausa.</p>
      </div>

      <div className="card border-0 shadow-sm card-pad">
        <h2 className="h5 fw-bold mb-3">Rutas</h2>
        <ul className="list-unstyled d-grid gap-2 mb-0">
          {network.routes.map((r) => (
            <li key={r.id} className="d-flex gap-3 align-items-start">
              <RouteBadge id={r.id} />
              <span className="d-flex flex-column">
                <strong>{r.name}</strong>
                <small className="text-body-secondary">{r.verification}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card border-0 shadow-sm card-pad">
        <h2 className="h5 fw-bold mb-3">Fuentes consultadas</h2>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 sources">
            <thead>
              <tr>
                <th>Fuente</th>
                <th>Tipo</th>
                <th>Consulta</th>
                <th>Alcance y limitaciones</th>
              </tr>
            </thead>
            <tbody>
              {network.sources.map((s) => (
                <tr key={s.id}>
                  <td>
                    <a href={s.url} target="_blank" rel="noopener">
                      {s.name}
                    </a>
                  </td>
                  <td>{TYPE_LABEL[s.type]}</td>
                  <td className="font-monospace small">{s.consulted}</td>
                  <td className="small">{s.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="fine">
          Congata y Cerro Verde pertenecen al distrito de Uchumayo; la ruta T28 los conecta con Tiabaya y el Cercado. No se encontraron, a la fecha de consulta, fuentes oficiales en línea
          con la geometría vigente de estas rutas.
        </p>
      </div>
    </div>
  );
}
