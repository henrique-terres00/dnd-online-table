import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { openDb } from './db';
import { mountApi } from './api';
import { ensureRoom, activeRoom } from './rooms';
import { MesaRoom, initRooms } from './room';

const PORT = Number(process.env.PORT ?? 2580);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = process.env.CLIENT_DIST ?? path.resolve(__dirname, '../../client/dist');

async function main() {
  const db = await openDb();
  initRooms(db);
  console.log(`[db] ${db.kind} pronto`);

  const transport = new WebSocketTransport({ pingInterval: 3000, pingMaxRetries: 4 });

  const gameServer = new Server({
    transport,
    greet: false,
    express: (app) => {
      app.set('trust proxy', 1);
      // CORS: em dev o client (Vite :5173) fala direto com este servidor.
      app.use((req, res, next) => {
        res.setHeader('Access-Control-Allow-Origin', (req.headers.origin as string) ?? '*');
        res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
        if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
        next();
      });
      mountApi(app, { db, ensureRoom, activeRoom });
      // serve o client buildado (produção) + fallback de SPA
      if (fs.existsSync(CLIENT_DIST)) {
        app.use(express.static(CLIENT_DIST, {
          maxAge: '1h', index: 'index.html',
          setHeaders: (res, p) => { if (p.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache'); },
        }));
        app.get(/^(?!\/api|\/matchmake|\/matchmake\/).*/, (_req, res) => {
          res.sendFile(path.join(CLIENT_DIST, 'index.html'));
        });
        console.log(`[http] servindo client de ${CLIENT_DIST}`);
      }
    },
  });

  gameServer.define('mesa', MesaRoom);

  process.on('SIGINT', async () => { await gameServer.gracefullyShutdown(); process.exit(0); });
  process.on('SIGTERM', async () => { await gameServer.gracefullyShutdown(); process.exit(0); });

  await gameServer.listen(PORT);
  console.log(`[mesa] Masmorras & Dragões ouvindo em http://localhost:${PORT}`);
}

main().catch((e) => {
  console.error('Falha ao iniciar:', e);
  process.exit(1);
});

