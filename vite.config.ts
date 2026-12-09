import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { stampManifestFromPackage } from './scripts/manifest-version.mjs';

const SERVICE_WORKER_NAME = 'service-worker';

// The manifest takes its version from package.json; the build time in version_name tells two
// builds of one version apart on Chrome's extension card.
const stampManifestVersion = (): Plugin => ({
  name: 'stamp-manifest-version',
  closeBundle() {
    stampManifestFromPackage('package.json', 'dist/manifest.json', new Date());
  },
});

export default defineConfig({
  plugins: [svelte(), stampManifestVersion()],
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
