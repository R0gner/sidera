import { builtinModules } from 'node:module';
import { defineConfig } from 'vite';

// One file without node_modules: dist-server/server.mjs
export default defineConfig({
  publicDir: false,
  ssr: { noExternal: true, external: [...builtinModules] },
  build: { ssr: 'server/main.mjs', target: 'node22', outDir: 'dist-server', emptyOutDir: true, rolldownOptions: { output: { entryFileNames: 'server.mjs', codeSplitting: false } } },
});
