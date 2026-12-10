import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const page = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // Relative base so the site also works under a repo sub-path on GitHub Pages.
  base: './',
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      // One real HTML page per address: /, /recipes/ and /shopping-list/.
      input: {
        home: page('./index.html'),
        recipes: page('./recipes/index.html'),
        shoppingList: page('./shopping-list/index.html'),
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
