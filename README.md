# D&D Online Table — "Masmorras & Dragões" / "Dungeons & Tables"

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

### Deploy: Render (site) + Supabase (banco) — tudo grátis e permanente

1. **Banco (Supabase)**
   - Crie conta em https://supabase.com → **New project** → anote a senha do banco.
   - Em **Project Settings → Database → Connection string**, copie a URI:
     `postgresql://postgres.<ref>:<senha>@aws-0-<regiao>.pooler.supabase.com:6543/postgres`
     (use a opção **Session pooler / port 6543** — funciona melhor com o plano free).
2. **Site (Render)**
   - Suba o projeto para o GitHub (`git remote add origin … && git push -u origin main`).
   - No Render: **New → Blueprint** → conecte o repositório.
   - Durante o Apply, ele pede `DATABASE_URL` → cole a URI do Supabase → Apply.
3. O jogo fica em `https://masmorras-e-dragoes.onrender.com`. O schema do banco
   é criado sozinho no primeiro boot — não precisa rodar migração no Supabase.

**Atenção (plano free):**
- O **web free do Render hiberna** após ~15 min; primeira visita demora ~50 s.
- O **Supabase free pausa** após ~7 dias sem uso — os dados NÃO são apagados;
  basta clicar em "Restore/Resume" no painel do Supabase que ele volta.
