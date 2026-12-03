import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { initDatabase } from './src/server/db.ts';
import { registerApiRoutes } from './src/server/routes.ts';

async function startServer() {
  initDatabase();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  registerApiRoutes(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`CareerOS AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerOS AI server:', err);
  process.exit(1);
});
