import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  base: '/MI-NUR/',
  plugins: [react()],
  define: {
    // Webpack used to polyfill these Node globals; Vite does not
    global: 'globalThis',
    'process.env.NODE_ENV': JSON.stringify(mode),
  },
  optimizeDeps: {
    // Pre-bundle together so the locale and the app share one moment instance
    include: ['moment', 'moment/dist/locale/cs'],
  },
}));
