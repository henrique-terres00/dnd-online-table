import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// O Colyseus conecta o WebSocket da sala em "/{processId}/{roomId}" (dois
// segmentos alfanuméricos). O proxy abaixo cobre esse caminho sem capturar
// rotas do Vite (que começam com /@, /src, /node_modules ou têm extensão).
const SERVER = 'http://localhost:2580';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5173,
    proxy: {
      '/api': SERVER,
      '/matchmake': { target: SERVER, ws: true },
      '^/[A-Za-z0-9_-]+/[A-Za-z0-9_-]+$': { target: SERVER, ws: true },
    },
  },
  preview: { port: 4173 },
});
