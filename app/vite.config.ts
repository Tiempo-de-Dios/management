import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5179, strictPort: true, fs: { allow: ['..'] } },
  // PGlite (la base de la demo) trae su propio WebAssembly: Vite no debe pre-empaquetarla.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
});
