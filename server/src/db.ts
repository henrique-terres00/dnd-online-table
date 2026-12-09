import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  close(): Promise<void>;
  kind: 'pglite' | 'postgres';
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  pass_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS characters (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  state JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS campaign_members (
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign_id, user_id)
);
CREATE TABLE IF NOT EXISTS scenes (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS log_entries (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS log_entries_campaign_idx ON log_entries (campaign_id, created_at);
`;

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function openDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  let db: Db;
  if (url) {
    const pg = (await import('pg')).default;
    const pool = new pg.Pool({
      connectionString: url,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 10,
    });
    db = {
      kind: 'postgres',
      async query<T>(sql: string, params: unknown[] = []) { return (await pool.query(sql, params)).rows as T[]; },
      async close() { await pool.end(); },
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const dataRoot = path.join(serverDir, 'data');
    const pointerFile = path.join(dataRoot, '.pglite-dir');
    let dir = path.join(dataRoot, 'pglite');
    try {
      const saved = fs.readFileSync(pointerFile, 'utf8').trim();
      if (saved && fs.existsSync(path.join(dataRoot, saved))) dir = path.join(dataRoot, saved);
    } catch { /* sem ponteiro — usa o padrão */ }
    let lite: InstanceType<typeof PGlite> | null = null;
    let lastErr: unknown;
    for (let attempt = 1; attempt <= 3 && !lite; attempt++) {
      try {
        const cand = new PGlite(dir);
        await cand.waitReady;
        lite = cand;
      } catch (e) {
        lastErr = e;
        if (attempt >= 3) break;
        await new Promise((r) => setTimeout(r, 600));
        // Diretório corrompido (ex.: processo morto no meio de escrita). Renomear falha
        // quando há watchers abertos (IDE/antivírus), então usa um diretório novo único.
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        try { fs.renameSync(dir, `${dir}-corrompido-${stamp}`); } catch { /* segue mesmo sem mover */ }
        const fresh = `${dir}-novo-${stamp}`;
        console.warn(`[db] pglite indisponível (tentativa ${attempt}) — recriando em ${fresh}. Dados locais anteriores preservados no diretório antigo.`);
        fs.mkdirSync(fresh, { recursive: true });
        try {
          const cand = new PGlite(fresh);
          await cand.waitReady;
          lite = cand;
          dir = fresh;
          break;
        } catch (e2) { lastErr = e2; }
      }
    }
    if (!lite) throw lastErr;
    // Lembra qual diretório está ativo para o próximo boot não criar outro.
    try { fs.writeFileSync(pointerFile, path.basename(dir)); } catch { /* não-fatal */ }
    db = {
      kind: 'pglite',
      async query<T>(sql: string, params: unknown[] = []) { return (await lite.query<T>(sql, params)).rows; },
      async close() { await lite.close(); },
    };
  }
  for (const stmt of SCHEMA.split(';').map((s) => s.trim()).filter(Boolean)) await db.query(stmt);
  return db;
}
