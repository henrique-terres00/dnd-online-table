import type { Application, Request, Response } from 'express';
import express from 'express';
import type { Db } from './db';
import {
  createSession, deleteSession, hashPassword, inviteCode, newId,
  registerAttempt, tooManyAttempts, userFromToken, verifyPassword, type AuthUser,
} from './auth';
import { sanitizeSheet, validateNewSheet, type CharacterSheet } from '@dnd/shared';

export interface ApiDeps { db: Db; ensureRoom: (campaignId: string) => Promise<string>; activeRoom: (campaignId: string) => string | null }

interface MemberRow { campaign_id: string; user_id: string; character_id: string | null }
interface CampaignRow { id: string; owner_id: string; name: string; invite_code: string }

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,20}$/;

export function mountApi(app: Application, { db, ensureRoom }: ApiDeps): void {
  app.use('/api', express.json({ limit: '256kb' }));

  const auth = async (req: Request, res: Response): Promise<AuthUser | null> => {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    const user = token ? await userFromToken(db, token) : null;
    if (!user) res.status(401).json({ error: 'Não autenticado.' });
    return user;
  };

  const campaignOf = async (user: AuthUser, id: string) => {
    const rows = await db.query<CampaignRow & MemberRow>(
      `SELECT c.id, c.owner_id, c.name, c.invite_code, m.character_id FROM campaigns c
       JOIN campaign_members m ON m.campaign_id = c.id AND m.user_id = $2 WHERE c.id = $1`,
      [id, user.id],
    );
    return rows[0] ?? null;
  };

  app.post('/api/register', async (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
      return res.status(400).json({ error: 'Nome de usuário: 3–20 letras, números, _ ou -.' });
    }
    if (typeof password !== 'string' || password.length < 4 || password.length > 100) {
      return res.status(400).json({ error: 'Senha deve ter entre 4 e 100 caracteres.' });
    }
    const exists = await db.query('SELECT id FROM users WHERE lower(username) = lower($1)', [username]);
    if (exists.length) return res.status(409).json({ error: 'Este nome já está em uso.' });
    const id = newId();
    await db.query('INSERT INTO users (id, username, pass_hash) VALUES ($1, $2, $3)', [id, username, hashPassword(password)]);
    const token = await createSession(db, id);
    res.json({ token, user: { id, username } });
  });

  app.post('/api/login', async (req, res) => {
    const ip = req.ip ?? 'x';
    if (tooManyAttempts(ip)) return res.status(429).json({ error: 'Muitas tentativas. Aguarde um minuto.' });
    const { username, password } = req.body ?? {};
    const rows = await db.query<{ id: string; username: string; pass_hash: string }>(
      'SELECT id, username, pass_hash FROM users WHERE lower(username) = lower($1)', [String(username ?? '')],
    );
    const row = rows[0];
    const ok = !!row && typeof password === 'string' && verifyPassword(password, row.pass_hash);
    registerAttempt(ip, ok);
    if (!ok || !row) return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
    const token = await createSession(db, row.id);
    res.json({ token, user: { id: row.id, username: row.username } });
  });

  app.post('/api/logout', async (req, res) => {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (token) await deleteSession(db, token);
    res.json({ ok: true });
  });

  app.get('/api/me', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    res.json({ user });
  });

  // ---------- personagens ----------
  app.get('/api/characters', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const rows = await db.query<{ data: CharacterSheet }>('SELECT data FROM characters WHERE user_id = $1 ORDER BY updated_at DESC', [user.id]);
    res.json({ characters: rows.map((r) => r.data) });
  });

  app.post('/api/characters', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const id = newId();
    const sheet = sanitizeSheet(req.body, { id, ownerId: user.id });
    const err = validateNewSheet(sheet);
    if (err) return res.status(400).json({ error: err });
    await db.query('INSERT INTO characters (id, user_id, data) VALUES ($1, $2, $3)', [id, user.id, JSON.stringify(sheet)]);
    res.json({ character: sheet });
  });

  app.put('/api/characters/:id', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const id = String(req.params.id);
    const sheet = sanitizeSheet(req.body, { id, ownerId: user.id });
    const r = await db.query('UPDATE characters SET data = $3, updated_at = now() WHERE id = $1 AND user_id = $2', [id, user.id, JSON.stringify(sheet)]);
    void r;
    res.json({ character: sheet });
  });

  app.delete('/api/characters/:id', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    await db.query('DELETE FROM characters WHERE id = $1 AND user_id = $2', [String(req.params.id), user.id]);
    res.json({ ok: true });
  });

  // ---------- campanhas ----------
  app.get('/api/campaigns', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const rows = await db.query<CampaignRow & { character_id: string | null; members: number; char_name: string | null }>(
      `SELECT c.id, c.owner_id, c.name, c.invite_code, m.character_id,
              (SELECT count(*)::int FROM campaign_members mm WHERE mm.campaign_id = c.id) AS members,
              (SELECT data->>'name' FROM characters ch WHERE ch.id = m.character_id) AS char_name
       FROM campaigns c JOIN campaign_members m ON m.campaign_id = c.id AND m.user_id = $1
       ORDER BY c.updated_at DESC`,
      [user.id],
    );
    res.json({ campaigns: rows.map((r) => ({ ...r, isGm: r.owner_id === user.id })) });
  });

  app.post('/api/campaigns', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 60) : '';
    if (name.length < 3) return res.status(400).json({ error: 'O nome da campanha precisa de 3+ letras.' });
    const id = newId();
    await db.query('INSERT INTO campaigns (id, owner_id, name, invite_code, state) VALUES ($1, $2, $3, $4, $5)', [
      id, user.id, name, inviteCode(), JSON.stringify({ sceneId: null, settings: { lockMovement: false, autoDamage: true, showMonsterHp: false }, music: 'exploracao' }),
    ]);
    await db.query('INSERT INTO campaign_members (campaign_id, user_id) VALUES ($1, $2)', [id, user.id]);
    res.json({ campaign: { id, owner_id: user.id, name, invite_code: (await db.query<{ invite_code: string }>('SELECT invite_code FROM campaigns WHERE id=$1', [id]))[0].invite_code, isGm: true, members: 1 } });
  });

  app.post('/api/campaigns/join', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const rows = await db.query<CampaignRow>('SELECT id, owner_id, name, invite_code FROM campaigns WHERE invite_code = $1', [code]);
    const c = rows[0];
    if (!c) return res.status(404).json({ error: 'Código inválido.' });
    const already = await db.query('SELECT 1 FROM campaign_members WHERE campaign_id = $1 AND user_id = $2', [c.id, user.id]);
    if (!already.length) {
      const count = (await db.query<{ n: number }>('SELECT count(*)::int AS n FROM campaign_members WHERE campaign_id = $1', [c.id]))[0].n;
      if (count >= 7) return res.status(400).json({ error: 'A mesa está cheia (Mestre + 6 jogadores).' });
      await db.query('INSERT INTO campaign_members (campaign_id, user_id) VALUES ($1, $2)', [c.id, user.id]);
    }
    res.json({ campaign: { id: c.id, owner_id: c.owner_id, name: c.name, invite_code: c.invite_code, isGm: c.owner_id === user.id } });
  });

  app.post('/api/campaigns/:id/character', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const c = await campaignOf(user, String(req.params.id));
    if (!c) return res.status(404).json({ error: 'Campanha não encontrada.' });
    const charId = typeof req.body?.characterId === 'string' ? req.body.characterId : null;
    if (charId) {
      const owned = await db.query('SELECT 1 FROM characters WHERE id = $1 AND user_id = $2', [charId, user.id]);
      if (!owned.length) return res.status(400).json({ error: 'Personagem não é seu.' });
    }
    await db.query('UPDATE campaign_members SET character_id = $3 WHERE campaign_id = $1 AND user_id = $2', [c.id, user.id, charId]);
    res.json({ ok: true });
  });

  app.post('/api/campaigns/:id/leave', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const id = String(req.params.id);
    const c = await campaignOf(user, id);
    if (!c) return res.status(404).json({ error: 'Campanha não encontrada.' });
    if (c.owner_id === user.id) return res.status(400).json({ error: 'O Mestre não pode sair. Exclua a campanha se quiser encerrar.' });
    await db.query('DELETE FROM campaign_members WHERE campaign_id = $1 AND user_id = $2', [id, user.id]);
    res.json({ ok: true });
  });

  app.delete('/api/campaigns/:id', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const id = String(req.params.id);
    await db.query('DELETE FROM campaigns WHERE id = $1 AND owner_id = $2', [id, user.id]);
    res.json({ ok: true });
  });

  /** Cria (ou reutiliza) a sala Colyseus da campanha e retorna o roomId para joinById. */
  app.post('/api/campaigns/:id/room', async (req, res) => {
    const user = await auth(req, res);
    if (!user) return;
    const c = await campaignOf(user, String(req.params.id));
    if (!c) return res.status(404).json({ error: 'Você não é membro desta campanha.' });
    const roomId = await ensureRoom(c.id);
    res.json({ roomId, isGm: c.owner_id === user.id, name: c.name });
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
}
