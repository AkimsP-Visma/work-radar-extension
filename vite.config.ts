import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const SERVICE_WORKER_NAME = 'service-worker';

export default defineConfig({
  plugins: [svelte()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        popup: 'src/popup/popup.html',
        dashboard: 'src/dashboard/dashboard.html',
        options: 'src/options/options.html',
        [SERVICE_WORKER_NAME]: 'src/background/service-worker.ts',
      },
      output: {
        // The manifest points at the worker by name, so it cannot carry a content hash.
        entryFileNames: (chunk) =>
          chunk.name === SERVICE_WORKER_NAME ? '[name].js' : 'assets/[name]-[hash].js',
      },
    },
  },
});
