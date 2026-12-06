// Compila TODA la aplicación en un único archivo HTML (sin carpetas ni servidor):
//   npm run build:html   →   html/tiabaya-en-ruta.html
// Se puede abrir con doble clic, enviar por WhatsApp/correo o subir a cualquier hosting.
import { defineConfig, mergeConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import base from './vite.config';

export default mergeConfig(
  base,
  defineConfig({
    base: './',
    plugins: [viteSingleFile()],
    define: { 'import.meta.env.VITE_HASH_ROUTER': JSON.stringify('1') },
    build: { outDir: 'html', emptyOutDir: true, assetsInlineLimit: 100_000_000, cssCodeSplit: false },
  }),
);
