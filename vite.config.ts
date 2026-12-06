import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: { chunkSizeWarningLimit: 900 },
  css: {
    preprocessorOptions: {
      // Bootstrap 5.3 todavía usa @import de Sass: se silencian los avisos de deprecación.
      scss: { quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'mixed-decls'] },
    },
  },
});
