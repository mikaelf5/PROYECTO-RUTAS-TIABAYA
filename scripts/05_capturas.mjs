/**
 * Captura pantallas reales del prototipo en ejecución (para el informe PDF).
 * Requiere el servidor de desarrollo activo (npm run dev) y un navegador Chromium.
 *   BASE_URL=http://localhost:5173 CHROME_PATH="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" node scripts/05_capturas.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '..', 'docs', 'capturas');
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const CHROME =
  process.env.CHROME_PATH ??
  ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Chromium.app/Contents/MacOS/Chromium'].find((p) =>
    fs.existsSync(p),
  );

fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (h, m = 0) => h * 3600 + m * 60;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
const page = await browser.newPage();

async function open(url, { w = 1440, h = 900, dsf = 1.5, mobile = false } = {}) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dsf, isMobile: mobile, hasTouch: mobile });
  await page.goto(BASE + url, { waitUntil: 'networkidle2', timeout: 60000 });
  await page.waitForFunction(() => !!window.__tiabayaSim);
}

async function sim(fn, arg) {
  await page.evaluate(fn, arg);
}

async function shot(name, opts = {}) {
  await sleep(opts.wait ?? 1500);
  const file = path.join(OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 86, fullPage: !!opts.fullPage, clip: opts.clip });
  console.log('✓', name);
}

/** Lleva la simulación a una hora, con escenario opcional, y la pone en marcha. */
async function prepare({ t = T(7, 30), scenario, after = 0, speed = 1, run = true } = {}) {
  await sim(
    ({ t, scenario, after, speed, run }) => {
      const s = window.__tiabayaSim;
      s.goto(t);
      if (scenario) s.setScenario(scenario);
      if (after) s.advance(after);
      s.setSpeed(speed);
      if (run) s.play();
    },
    { t, scenario, after, speed, run },
  );
}

// 1. Inicio
await open('/');
await prepare({ t: T(7, 20) });
await shot('01_inicio', { wait: 2500 });

// 2. Mapa en vivo
await open('/mapa');
await prepare({ t: T(7, 35) });
await shot('02_mapa_en_vivo', { wait: 2500 });

// 3. Paradero seleccionado en el mapa
await open('/mapa?paradero=W1647620');
await prepare({ t: T(7, 35) });
await shot('03_mapa_paradero', { wait: 2500 });

// 4. Ruta resaltada
await open('/mapa?ruta=T26');
await prepare({ t: T(7, 35) });
await shot('04_mapa_ruta_T26', { wait: 2500 });

// 5. Ruta propuesta
await open('/mapa?ruta=P1');
await prepare({ t: T(7, 41) });
await shot('05_mapa_ruta_propuesta_P1', { wait: 2500 });

// 6. Vehículo seleccionado
await open('/mapa');
await prepare({ t: T(7, 35) });
const vid = await page.evaluate(() => {
  const e = window.__tiabayaSim.engine;
  const v = e.vehicles.find((x) => x.routeId === 'T21' && x.mode === 'moving' && x.dist > 3000);
  return v?.id;
});
await open(`/mapa?vehiculo=${vid}`);
await prepare({ t: T(7, 35) });
await shot('06_mapa_vehiculo', { wait: 2500 });

// 7. Consulta de rutas
await open('/rutas/T21', { h: 1300 });
await prepare({ t: T(7, 35) });
await shot('07_rutas_T21', { wait: 2500 });

// 8. Consulta de paradero
await open('/paraderos/W1647620', { h: 1250 });
await prepare({ t: T(7, 35) });
await shot('08_paradero_plaza_tiabaya', { wait: 2500 });

// 9. Panel electrónico
await open('/panel/W1647620', { h: 1000 });
await prepare({ t: T(7, 35) });
await page.evaluate(() => window.scrollTo(0, 230));
await shot('09_panel_electronico', { wait: 2000 });

// 10. Panel en modo presentación (otro paradero compartido por T26 y T28)
await open('/panel/W1237898?modo=presentacion', { w: 1600, h: 900, dsf: 1.25 });
await prepare({ t: T(7, 35) });
await shot('10_panel_presentacion', { wait: 2000 });

// 11-12. Centro de control con escenario de retraso
await open('/control', { h: 1000 });
await prepare({ t: T(7, 30), scenario: 'retraso', after: 600 });
await shot('11_control_escenarios', { wait: 1500 });
await page.evaluate(() => {
  const h = [...document.querySelectorAll('h2')].find((x) => x.textContent === 'Vehículos');
  window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 330);
});
await shot('12_control_vehiculos', { wait: 1200 });
await page.evaluate(() => {
  const h = [...document.querySelectorAll('h2')].find((x) => x.textContent === 'Programación simulada');
  window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 150);
});
await shot('13_control_programacion_bitacora', { wait: 1200 });

// 14. Panel durante el escenario de retraso
await open('/panel/W1647620', { h: 1000 });
await prepare({ t: T(7, 30), scenario: 'retraso', after: 600 });
await page.evaluate(() => window.scrollTo(0, 230));
await shot('14_panel_con_retraso', { wait: 2000 });

// 15. Fuera de servicio en el mapa
await open('/mapa');
await prepare({ t: T(7, 30), scenario: 'fuera_servicio', after: 60 });
const outId = await page.evaluate(() => window.__tiabayaSim.engine.vehicles.find((v) => v.out)?.id);
await open(`/mapa?vehiculo=${outId}`);
await prepare({ t: T(7, 30), scenario: 'fuera_servicio', after: 60 });
await shot('15_mapa_fuera_de_servicio', { wait: 2500 });

// 16. Acerca: arquitectura
await open('/acerca', { h: 1300 });
await page.evaluate(() => {
  const h = [...document.querySelectorAll('h2')].find((x) => x.textContent === 'Arquitectura');
  window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 160);
});
await shot('16_acerca_arquitectura', { wait: 1200 });

// 17-19. Móvil
const M = { w: 390, h: 844, dsf: 2, mobile: true };
await open('/', M);
await prepare({ t: T(7, 35) });
await shot('17_movil_inicio', { wait: 2500 });
await open('/mapa?paradero=W1647620', M);
await prepare({ t: T(7, 35) });
await shot('18_movil_mapa', { wait: 2500 });
await open('/panel/W1647620', M);
await prepare({ t: T(7, 35) });
await page.evaluate(() => document.querySelector('.board').scrollIntoView());
await shot('19_movil_panel', { wait: 2000 });

await browser.close();
console.log('Capturas guardadas en', OUT);
