# Tiabaya en Ruta — Estructura del pitch (máximo 5 minutos)

> **Nota sobre el número de diapositivas.** El documento de estructura del *Pitch de Innovación – ABP* menciona siete apartados y recomienda un máximo de **siete diapositivas**. En el audio se mencionó una posible indicación posterior de ocho diapositivas. Esta propuesta usa **siete** y **no asume** que el límite de ocho reemplace al documento sin confirmación del docente.
>
> El documento ABP no se adjuntó a este trabajo, por lo que los títulos de abajo son descriptivos: **ajústalos a los nombres exactos de los siete apartados del documento ABP** antes de presentar.

Duración total aproximada: **5 minutos**. Toda cifra externa debe citarse con su fuente y año.

---

## Diapositiva 1 — El problema (≈ 40 s)

- **Título:** «¿Cuánto falta para que llegue?»
- **Contenido:**
  - Testimonio que origina el proyecto: esperas de 10, 15, 20 o hasta 25 minutos sin saber cuándo llegará la siguiente unidad.
  - Dato de contexto: *Diario El Pueblo* (12/08/2024) informó que, de unas 78 unidades habilitadas, solo 50–60 operarían, con dificultades en Patasagua, Alto San José, Santa Teresa y Las Peñas.
- **Visual:** foto de un paradero (propia) o icono de reloj + interrogación.
- **Decir:** «Es un dato periodístico de 2024, no una estadística actual.»

## Diapositiva 2 — A quién afecta (≈ 30 s)

- Residentes, estudiantes, trabajadores, adultos mayores y visitantes.
- Operadores y autoridades, que no tienen una visualización integrada del servicio.
- Cuatro dimensiones: falta de predictibilidad, información insuficiente, dificultad para supervisar, cobertura desigual.

## Diapositiva 3 — La solución (≈ 40 s)

- **Tiabaya en Ruta:** sistema de información y monitoreo del transporte público.
- Tres componentes: **planificación** (rutas, paraderos, horarios) → **monitoreo** (GPS de cada unidad) → **información** (web + panel electrónico en el paradero).
- Inspiración: la información al pasajero del Metro de Madrid. *No construimos un metro*: llevamos esa claridad a las combis.
- **Visual:** diagrama de los tres componentes (sección 6 del informe).

## Diapositiva 4 — Prototipo en vivo (≈ 80 s)

- Demostración con el enlace de Vercel o `npm run dev`:
  1. Mapa en vivo con las combis moviéndose (10x).
  2. Pulsar el paradero de la Plaza de Tiabaya → líneas, destino, minutos.
  3. Abrir el panel electrónico en pantalla completa.
  4. Centro de control → escenario «Retraso» → el panel cambia.
- **Respaldo si falla internet:** capturas del informe (figuras 3, 16, 18).
- **Decir:** «Los vehículos y horarios son simulados; los recorridos vienen de una fuente colaborativa por confirmar; P1 es una propuesta nuestra.»

## Diapositiva 5 — Cómo funciona (≈ 40 s)

- Un solo motor de simulación alimenta mapa, consultas, panel y centro de control.
- **ETA = distancia restante sobre la calle ÷ velocidad estimada + detenciones previstas.**
- Capa de datos intercambiable: hoy `SimulationDataProvider`; mañana `GpsDataProvider`, con autorización.
- **Visual:** diagrama de arquitectura (sección 9) o flujo GPS → pasajero (sección 10).

## Diapositiva 6 — Impacto y viabilidad (≈ 40 s)

- Pasajeros: menos incertidumbre, mejor planificación, información también sin teléfono (paneles).
- Operadores/autoridades: comparar programado vs. estimado, detectar intervalos irregulares.
- ODS 11, 9 y 10 (contribución potencial).
- Requisitos para GPS reales: autorización, datos, servidor, paneles; empezar con un **piloto en una ruta**.

## Diapositiva 7 — Cierre (≈ 30 s)

- Limitaciones honestas: sin GPS reales, rutas por confirmar, sin validación con usuarios todavía.
- Próximos pasos: confirmar recorridos con la MPA, verificar paraderos en campo, encuestar a usuarios, piloto.
- **Frase final:** «Tiabaya en Ruta: que esperar el transporte deje de ser una incertidumbre. Conoce tu ruta y cuánto falta para que llegue.»

---

### Recomendaciones de diseño

- Una idea por diapositiva, poco texto, letra grande.
- Mismos colores que el prototipo: azul `#0b3c5d`, turquesa `#2bb3a3`, rutas T21 `#2B59C3`, T26 `#A23B9C`, T28 `#16807A`, P1 `#C2410C` (discontinua).
- Mantener visible la etiqueta «Simulación académica — datos ficticios» en las diapositivas con capturas.
