/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Injects the exact hashed JS, CSS, and WOFF2 asset URLs + cache version hash
 * into dist/sw.js so first-visit offline PWA loads work 100% with zero missing chunks.
 */
function voiceeOfflinePrecachePlugin(): Plugin {
  return {
    name: 'voicee-offline-precache',
    apply: 'build',
    writeBundle(options, bundle) {
      const outDir = options.dir ?? 'dist';
      const swPath = resolve(outDir, 'sw.js');
      if (!existsSync(swPath)) return;

      const assets = Object.keys(bundle)
        .filter((file) => /\.(js|css|woff2)$/.test(file))
        .map((file) => `/${file}`)
        .sort();

      const hash = createHash('sha256')
        .update(assets.join('\n'))
        .digest('hex')
        .slice(0, 8);

      const raw = readFileSync(swPath, 'utf8');
      const patched = raw
        .replace(
          '/* __VOICEE_CACHE_NAME__ */voicee-offline-v4',
          `voicee-offline-v4-${hash}`
        )
        .replace('/* __VOICEE_PRECACHE__ */ []', JSON.stringify(assets));
      writeFileSync(swPath, patched, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), voiceeOfflinePrecachePlugin()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              test: /node_modules/,
            },
            {
              name: 'locales-latin',
              test: /src\/i18n\/locales\/(en|es|fr|pt|de|id)\.ts$/,
            },
            {
              name: 'locales-global',
              test: /src\/i18n\/locales\/(zh|hi|ar|bn|ru|ur)\.ts$/,
            },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
