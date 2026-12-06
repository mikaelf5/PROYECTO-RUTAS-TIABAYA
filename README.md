# Tiabaya en Ruta

**Sistema Inteligente de Información y Monitoreo del Transporte Público — prototipo web académico**

> ⚠️ **Simulación académica — datos ficticios, no operativos.** Los vehículos, horarios, intervalos, posiciones GPS y tiempos de llegada son simulados. El prototipo **no** está conectado a GPS reales ni a sistemas de empresas o autoridades. Los recorridos T21, T26 y T28 proceden de una fuente colaborativa (WikiRoutes) y están pendientes de confirmación oficial. La ruta **P1 es una propuesta académica, no oficial**.

Prototipo para el distrito de Tiabaya (Arequipa, Perú): un pasajero elige un paradero y ve qué líneas pasan, hacia dónde van y cuánto falta para la siguiente unidad, en la web o en un panel electrónico de paradero. Inspirado en la lógica de información al pasajero del Metro de Madrid, adaptada a combis y buses.

---

## Diseño (versión 1.3 — Bootstrap, estilo con línea de tiempo)

La interfaz se rediseñó con **Bootstrap 5.3** y **Bootstrap Icons**, siguiendo la estructura de los ejemplos oficiales (`twbs/examples`, carpeta *vite*): el tema se define con variables Sass en `src/scss/bootstrap-theme.scss` y luego se importa Bootstrap. Los estilos propios del sistema (insignias de ruta, mapa, panel LED) están en `src/styles.css`.

Estilo inspirado en una página de una sola columna con línea de tiempo: fondo crema, tinta negra y un solo acento rojo; títulos en Bricolage Grotesque, texto en Atkinson Hyperlegible Next (pensada para leerse fácil), palabras clave resaltadas como con plumón, tarjetas redondeadas, un "Cómo funciona" en pasos con nodos de colores y un único bloque rojo sólido para la llamada principal. Botones de 44 px como mínimo para el dedo. Los avisos de simulación se muestran como una línea discreta.

- **Web y celular:** rejilla responsive; en el celular hay menú lateral (offcanvas), barra inferior de accesos rápidos, cabecera en dos filas y el detalle del mapa aparece como hoja inferior.
- **Modo claro / oscuro / automático** (selector en la cabecera o en el menú), basado en el ejemplo *color-modes*.
- **Panel electrónico** mejorado según el documento del proyecto: muestra el número de bus de la próxima unidad, tiempo en minutos («3 min») o en mm:ss y estilo «LED ámbar» sobre negro.
- **Vista del pasajero sin detalles técnicos:** las pantallas de inicio, mapa, rutas, paraderos y panel muestran solo lo que necesita el pasajero (líneas, destino, cuánto falta, hora de llegada y estado). Los detalles técnicos (fuentes, metodología, arquitectura) quedan en «Acerca del proyecto» y en el centro de control.
- **Acerca del proyecto:** nueva sección «Del prototipo al paradero real» (GPS → servidor → GTFS → panel) con el reemplazo usado en la maqueta.

Se usó Bootstrap 5.3 estable (los ejemplos enviados usan Bootstrap 6 alfa, que todavía no es estable).

## Contenido del repositorio

| Ruta | Contenido |
|---|---|
| `src/` | Aplicación web (React + TypeScript + Vite + Leaflet) |
| `src/sim/engine.ts` | Motor de simulación: reloj, movimiento, horarios, ETA, escenarios |
| `src/sim/engine.test.ts` | 8 pruebas automatizadas del motor (Vitest) |
| `src/providers/` | Capa de datos: `SimulationDataProvider` (implementado) y `GpsDataProvider` (esqueleto futuro) |
| `src/data/network.json` | Red generada: rutas, paraderos, sectores, límite distrital y fuentes |
| `scripts/` | Preparación de datos GIS (Python), capturas de pantalla y generación del PDF |
| `docs/Tiabaya_en_Ruta_Informe.pdf` | Informe técnico en PDF (22 secciones + anexos) |
| `docs/informe/` | Fuente HTML/CSS del informe |
| `docs/capturas/` | Capturas de pantalla reales del prototipo |
| `docs/presentacion_pitch.md` | Estructura del pitch (7 diapositivas) |
| `docs/guion_video.md` | Guion de video/audio (1–1,5 min) |

## Cómo ejecutar

Requisitos: **Node.js 18 o superior**.

```bash
npm install
npm run dev          # http://localhost:5173
```

Otros comandos:

```bash
npm test             # pruebas del motor de simulación (Vitest)
npm run build        # compilación de producción en dist/
npm run preview      # sirve la compilación de producción
```

## Guía de demostración (≈ 3 minutos)

1. **Inicio** → señalar el aviso «Modo demostración — datos simulados» y pulsar **Iniciar simulación** (cabecera).
2. **Mapa en vivo** → las combis se mueven por las calles. Subir la velocidad con **2x / 5x / 10x**.
3. **Seleccionar una ruta** → en el panel lateral, «Resaltar» junto a T26 (o pulsar la línea en el mapa). Las casillas activan o desactivan cada ruta.
4. **Seleccionar un paradero** → pulsar el marcador de la Plaza de Tiabaya («Pardo»): líneas, destino, hora programada/estimada y cuánto falta.
5. **Panel electrónico** → «Abrir panel» → **Pantalla completa**, o **Abrir en ventana nueva** (modo presentación, sincronizado con la ventana principal).
6. **Activar un retraso** → **Centro de control** → escenario «Retraso» → «+5 min»: las demoras aumentan en la tabla, el mapa y el panel.
7. **Fuera de servicio** → escenario «Unidad fuera de servicio» o botón «Retirar» en una unidad: desaparece de las próximas llegadas.
8. **Programación** → cambiar el intervalo de una ruta y pulsar «Aplicar y recalcular».

**Qué explicar al profesor:** el problema (espera sin información; nota de El Pueblo de 2024 presentada como dato periodístico), la idea, qué es real / documentado / propuesto / simulado, cómo se calcula el ETA (distancia restante sobre la calle ÷ velocidad estimada + detenciones) y que todas las vistas usan un mismo motor, sustituible por GPS reales con autorización.

Atajos por URL: `/mapa?paradero=W1647620`, `/mapa?ruta=P1`, `/panel/W1647620?modo=presentacion`.

## Funcionalidades

- Mapa real (OpenStreetMap) con 3 rutas documentadas y 1 propuesta diferenciadas, 167 paraderos, sectores de cobertura y límite distrital referencial.
- 31 vehículos simulados con movimiento continuo sobre la geometría de las calles, frenado y detención en paraderos.
- ETA automático, hora programada vs. estimada, demora y estado de cada unidad.
- Programación configurable por ruta (horario, intervalo, flota, velocidad, detención), guardada en el navegador.
- Panel electrónico de alto contraste con pantalla completa y ventana de presentación sincronizada (BroadcastChannel).
- Centro de control: reloj (1x–10x, +1/+5/+15 min, ir a una hora), 4 escenarios, acciones por unidad y bitácora.
- Diseño adaptable a teléfono, tablet y computadora (Bootstrap), con modo oscuro.

## Datos y fuentes

| Dato | Origen | Script |
|---|---|---|
| Paraderos T21, T26, T28 (nombre y coordenada) | WikiRoutes, fuente colaborativa, consultada el 05/12/2026 | `scripts/01_extraer_paraderos_wikiroutes.py` |
| Mapa base | Teselas Esri «Light Gray Canvas» (sin clave; funcionan desde cualquier dominio y desde un archivo local). Antes se usaron OSM y CARTO, pero bloquean o piden clave fuera de su dominio | — |
| Trazado sobre calles | OSRM sobre la red vial de OpenStreetMap | `scripts/02_trazar_rutas_osrm.py` |
| Ruta propuesta P1 | Puntos ancla geocodificados con Nominatim (OSM); variante sin giros en U | `scripts/03_trazar_ruta_propuesta.py`, `scripts/03b_comparar_variantes_p1.py` |
| Red final | Fusión, proyección de paraderos, sectores, fuentes | `scripts/04_generar_red.py` |

Los datos ya procesados están en `scripts/raw/*.json` y `src/data/network.json`; no hace falta volver a ejecutar los scripts para usar la aplicación. Las cifras de Diario El Pueblo (78 unidades habilitadas, 50–60 operando, más de 3 000 residentes) corresponden a una nota de **2024**. **Congata y Cerro Verde pertenecen al distrito de Uchumayo**, no a Tiabaya.

## Limitaciones

- Sin GPS reales; todas las posiciones son simuladas.
- No se encontró en línea un padrón oficial con la geometría vigente de las rutas.
- El trazado OSRM puede no coincidir con las calles que usan realmente las unidades.
- Paraderos no verificados en campo; P1 no verificada ni evaluada por la autoridad.
- Modelo de tránsito simplificado (sin semáforos, demanda ni congestión real).
- Sin validación con usuarios reales.

## Regenerar capturas y PDF

Con el servidor de desarrollo activo (`npm run dev`) y un navegador Chromium instalado (Chrome, Brave o Chromium):

```bash
npm run capturas     # docs/capturas/*.jpg
npm run pdf          # docs/Tiabaya_en_Ruta_Informe.pdf
```

Si el navegador no está en una ruta estándar de macOS, indicar `CHROME_PATH=/ruta/al/navegador`.

## Versión de un solo archivo HTML

```bash
npm run build:html   # genera html/tiabaya-en-ruta.html
```

Ese archivo contiene toda la aplicación (código, estilos, fuentes y datos). Se abre con doble clic en la computadora o el celular, sin instalar nada. Para que cualquiera lo abra con un enlace, súbelo a un hosting estático, por ejemplo [Netlify Drop](https://app.netlify.com/drop) (arrastrar el archivo renombrado como `index.html`) o GitHub Pages. El fondo de calles del mapa necesita internet.

## Publicar en Vercel

1. Subir este repositorio a GitHub.
2. En [vercel.com](https://vercel.com) → **Add New… → Project** → importar el repositorio.
3. Framework preset: **Vite** · Build command: `npm run build` · Output directory: `dist`.
4. **Deploy**. El archivo `vercel.json` ya redirige todas las rutas a `index.html` para que funcionen enlaces como `/panel/W1647620`.

## Tecnologías

React 18 · TypeScript 5 · Vite 5 · Bootstrap 5.3 · Bootstrap Icons · React Router 6 · Leaflet 1.9 · OpenStreetMap · OSRM · Vitest · Python 3 · Puppeteer · Bricolage Grotesque, Atkinson Hyperlegible Next, JetBrains Mono.

Cartografía © colaboradores de OpenStreetMap (ODbL).
