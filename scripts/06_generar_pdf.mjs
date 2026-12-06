/**
 * Genera el informe PDF a partir de docs/informe/informe.html (con las capturas reales de docs/capturas).
 *   CHROME_PATH="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" node scripts/06_generar_pdf.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const HTML = path.join(root, 'docs', 'informe', 'informe.html');
const OUT = path.join(root, 'docs', 'Tiabaya_en_Ruta_Informe.pdf');
const CHROME =
  process.env.CHROME_PATH ??
  ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Chromium.app/Contents/MacOS/Chromium'].find((p) =>
    fs.existsSync(p),
  );

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.goto(pathToFileURL(HTML).href, { waitUntil: 'networkidle0' });
await page.evaluateHandle('document.fonts.ready');

// Comprueba que todas las imágenes cargaron
const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')));
if (broken.length) {
  console.error('Imágenes no encontradas:', broken);
  process.exit(1);
}

const footer = `
<div style="width:100%; font-family: Helvetica, Arial, sans-serif; font-size:7.5px; color:#5b6b7a; padding:0 17mm; display:flex; justify-content:space-between;">
  <span>Tiabaya en Ruta · Prototipo académico — datos simulados, no operativos</span>
  <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
</div>`;

await page.pdf({
  path: OUT,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: '<div></div>',
  footerTemplate: footer,
});
await browser.close();
console.log('PDF generado:', OUT, `(${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB)`);
