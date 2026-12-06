import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import type { Plugin } from 'vitest/config';
import { defineConfig } from 'vitest/config';

function tajApiDevPlugin(): Plugin {
  const attachMiddleware = async (middlewares: {
    use: (
      fn: (
        req: import('node:http').IncomingMessage,
        res: import('node:http').ServerResponse,
        next: (err?: unknown) => void
      ) => void
    ) => unknown;
  }) => {
    const dotenv = await import('dotenv');
    dotenv.config({ path: path.resolve(import.meta.dirname, '.env') });
    const { createApp } = await import('./server/app.ts');
    const apiApp = createApp();
    middlewares.use((req, res, next) => {
      if (req.url?.startsWith('/api/')) {
        apiApp(req as never, res as never, next);
        return;
      }
      next();
    });
  };

  return {
    name: 'taj-api-dev-middleware',
    async configureServer(server) {
      await attachMiddleware(server.middlewares);
    },
    async configurePreviewServer(server) {
      await attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), tajApiDevPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom)[\\/]/ },
            { name: 'three-vendor', test: /node_modules[\\/]three[\\/]/ },
            { name: 'motion-vendor', test: /node_modules[\\/](gsap|motion)[\\/]/ },
          ],
        },
      },
    },
  },
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
  },
});
