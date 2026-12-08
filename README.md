# Masmorras & Dragões — As Profundezas de Khar-Morath

Mesa virtual multiplayer de D&D 5e para jogar online com os amigos: criação de
ficha, rolagem de dados autoritativa no servidor (ninguém trapaceia), mapas
procedurais com névoa de guerra e luz dinâmica, bestiário ilustrado, combate por
iniciativa, trilha sonora e ferramentas completas para o Mestre.

## Stack

| Pacote   | Tecnologia |
|----------|------------|
| `shared` | TypeScript — regras de D&D 5e, dados, monstros, geradores de mapa, protocolo |
| `server` | Node + Express + Colyseus 0.18 + PGlite (Postgres embutido) |
| `client` | React 18 + Vite + Canvas 2D + WebAudio |

## Como rodar (desenvolvimento)

Requisito: **Node.js 20+**.

```bash
npm install        # uma vez, na raiz (instala os 3 workspaces)
npm run dev        # sobe servidor :2580 e cliente :5173 juntos
```

Abra **http://localhost:5173** no navegador. O Vite faz proxy da API e do
WebSocket para o servidor. Os dados ficam em `server/data/pglite/` — nenhum
banco externo é necessário.

## Como rodar (produção / uma porta só)

```bash
npm run build      # compila o cliente para client/dist
npm start          # servidor em http://localhost:2580 (serve o site + WebSocket)
```

Para jogar com amigos na mesma rede, abra `http://<seu-ip>:2580` nos outros
computadores. Para internet, suba num host Node (Render, Railway…) ou use um
túnel (ex.: `cloudflared tunnel`).

## Como jogar

1. **Mestre**: crie conta → "Criar como Mestre" → anote o **código de convite**
   (ex.: `LX489X`) → "Abrir Mesa".
2. **Jogadores**: criem conta → cole o código em "Código de convite" → "Entrar"
   → escolham/forjem um herói → "Jogar".
3. **Mestre na mesa** (painel "Mestre"):
   - **Cena**: gerar novas masmorras (cripta, caverna, fortaleza, covil,
     floresta, taverna), renomear, alternar entre cenas.
   - **Mapa**: revelar/esconder névoa, pintar tiles, colocar objetos e criaturas.
   - **Bestiário**: clique num monstro e depois no mapa para posicioná-lo;
     edite PV, esconda, dramatize (banner de encontro).
   - **Combate**: iniciativa automática, pedir testes aos jogadores
     ("Percepção CD 15"), descansos, conceder XP.
   - **Mesa**: narração em pergaminho, trilha sonora, trava de movimento.
4. **Jogador na mesa**: arraste seu token, clique nas rolagens da ficha
   (atributos, perícias, salvaguardas, ataques), use a bandeja de dados
   (`2d6+3`, `4d6kh3`, `/r 1d20` no chat), vantagem/desvantagem, mire num
   monstro clicando no token dele.
5. Duplo-clique no mapa solta um **ping** visível para todos.

## Variáveis de ambiente (produção)

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | `2580` | porta HTTP/WS (o Render injeta automaticamente) |
| `DATABASE_URL` | — | se definido, usa Postgres real; senão, PGlite embutido |
| `DATABASE_SSL` | `true` | `false` para Postgres local sem TLS |
| `CLIENT_DIST` | `client/dist` | pasta estática servida |

Sessões usam tokens opacos guardados no banco — não há segredo JWT para configurar.
O schema do banco é criado automaticamente no primeiro boot (`CREATE TABLE IF NOT EXISTS`).

### Deploy no Render (tudo junto)

1. Suba este projeto para um repositório no GitHub:
   ```bash
   git init && git add -A && git commit -m "Masmorras & Dragões"
   git remote add origin https://github.com/<você>/<repo>.git && git push -u origin main
   ```
2. No painel do Render: **New → Blueprint** → conecte o repositório.
   O `render.yaml` cria os dois recursos de uma vez:
   - `masmorras-e-dragoes` — serviço web (site + API + WebSocket, mesma URL)
   - `masmorras-db` — Postgres (o `DATABASE_URL` é ligado automaticamente)
3. Aplique e aguarde o build. O jogo fica em `https://masmorras-e-dragoes.onrender.com`.

**Atenção (plano free):**
- O **Postgres free do Render expira em 30 dias** — depois é preciso recriar
  (perde os dados) ou fazer upgrade para o plano pago (~US$7/mês).
- O **web free hiberna** após ~15 min sem acesso; a primeira visita depois
  disso demora ~50 s para acordar. Combinado com os amigos, é só pedir que
  esperem a primeira carga.
- Para banco gratuito permanente, troque por **Neon** ou **Supabase** e
  defina `DATABASE_URL` manualmente no serviço web.
