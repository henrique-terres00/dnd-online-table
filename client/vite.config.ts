import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Sem proxy: em dev o client conecta direto no servidor :2580
// (ver API_BASE em api.ts e o endpoint em net.ts). Proxy de WebSocket no
// dev server derruba o Vite inteiro quando uma conexão fecha abruptamente.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
  preview: { port: 4173 },
});
