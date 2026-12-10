import crypto from 'node:crypto';
import { Room, type Client } from '@colyseus/core';
import type { Db } from './db';
import { userFromToken, newId } from './auth';
import { roomDisposed } from './rooms';
import {
  applyAdvantage, critDamage, isValidDice, rollDice,
  ABILITY_NAMES, SKILLS, MONSTER_BY_ID, RACES, CLASSES, TILE_INFO, PROPS, PROPS as PROPS_MAP,
  abilityMod, attacksOf, cantripDice, computeMaxHp, critDamage as _cd, featuresOf, fmtMod, hpStatus,
  initiativeBonus, isLucky, levelForXp, mod, profBonus, saveBonus, sanitizeSheet, skillBonus, spellSlotsFor, SPELLS, CANTRIPS,
  canStand, computeFov, dist, findPath, floodRegion, freeSpotNear, generateScene, idx, inBounds,
  isTile, litMask, partyVision, setChar, tileAt,
  type Ability, type Adv, type CharacterSheet, type CheckRequest, type InitiativeState, type LogEntry,
  type MonsterDef, type Prop, type RollEvent, type RollKind, type Scene, type SceneView, type TableSettings, type TokenView,
  type TableView, type ThemeId, type Tile, type Token, type Track,
} from '@dnd/shared';

let DB: Db;
export function setDb(db: Db) { DB = db; }

interface Member { userId: string; username: string; characterId: string | null }
interface CampaignRow { id: string; owner_id: string; name: string; invite_code: string; state: unknown }

interface CampaignState {
  sceneId: string;
  initiative: InitiativeState;
  settings: TableSettings;
  music: Track;
}

const PLAYER_COLORS = ['#e8b04b', '#5aa9e6', '#7fc8a9', '#d77fa1', '#b98dd9', '#f2994a', '#6fcf97'];
const MAX_LOG = 300;
const MAX_PLAYERS = 7;

const rollMaxAvg = (expr: string): number => {
  let total = 0;
  for (const m of expr.replace(/\s+/g, '').matchAll(/([+-])?(\d*)d(\d+)|([+-])?(\d+)/g)) {
    if (m[3]) total += (m[1] === '-' ? -1 : 1) * Math.ceil(((m[2] ? Number(m[2]) : 1) * (Number(m[3]) + 1)) / 2);
    else total += (m[4] === '-' ? -1 : 1) * Number(m[5]);
  }
  return Math.max(1, total);
};

const PLAYER_DAMAGE_TYPES = new Set(['cortante', 'perfurante', 'concussão']);

export class MesaRoom extends Room {
  campaign!: CampaignRow;
  st!: CampaignState;
  scenes = new Map<string, Scene>();
  scene!: Scene;
  sceneVersion = 0;
  members = new Map<string, Member>();
  characters = new Map<string, CharacterSheet>();
  sessions = new Map<string, string>();
  log: LogEntry[] = [];
  checks: CheckRequest[] = [];
  lastHit = new Map<string, { tokenId: string; charId: string | null; hit: boolean; crit: boolean; t: number }>();
  lastSceneSent = new Map<string, number>();
  private dirtyTimer: NodeJS.Timeout | null = null;
  private saveTimer: NodeJS.Timeout | null = null;
  private rate = new Map<string, Record<string, number>>();

  // ---------- bootstrap ----------
  static db: Db;

  static async onAuth(token: string): Promise<{ id: string; username: string } | null> {
    const u = await userFromToken(DB, token);
    return u ? { id: u.id, username: u.username } : null;
  }

  async onCreate(options: { campaignId?: string }) {
    const campaignId = String(options?.campaignId ?? '');
    const rows = await DB.query<CampaignRow>('SELECT id, owner_id, name, invite_code, state FROM campaigns WHERE id = $1', [campaignId]);
    if (!rows[0]) throw new Error('Campanha inexistente');
    this.campaign = rows[0];
    const saved = (typeof this.campaign.state === 'object' && this.campaign.state !== null ? this.campaign.state : {}) as Partial<CampaignState>;
    this.st = {
      sceneId: saved.sceneId ?? '',
      initiative: saved.initiative ?? { active: false, round: 0, turn: 0, entries: [] },
      settings: { lockMovement: false, autoDamage: true, showMonsterHp: false, ...(saved.settings ?? {}) },
      music: (saved.music as Track) ?? 'exploracao',
    };

    const memberRows = await DB.query<{ user_id: string; username: string; character_id: string | null }>(
      `SELECT m.user_id, u.username, m.character_id FROM campaign_members m JOIN users u ON u.id = m.user_id WHERE m.campaign_id = $1`,
      [campaignId],
    );
    for (const m of memberRows) this.members.set(m.user_id, { userId: m.user_id, username: m.username, characterId: m.character_id });

    const charIds = memberRows.map((m) => m.character_id).filter((v): v is string => !!v);
    if (charIds.length) {
      const chars = await DB.query<{ data: CharacterSheet }>(`SELECT data FROM characters WHERE id = ANY($1)`, [charIds]);
      for (const c of chars) this.characters.set(c.data.id, sanitizeSheet(c.data, { id: c.data.id, ownerId: c.data.ownerId }));
    }

    const sceneRows = await DB.query<{ data: Scene }>('SELECT data FROM scenes WHERE campaign_id = $1', [campaignId]);
    for (const r of sceneRows) this.scenes.set(r.data.id, r.data as Scene);
    if (this.scenes.size === 0) {
      const scene = generateScene({ id: newId(), name: 'A Taverna do Javali Dourado', theme: 'taverna', w: 46, h: 32, seed: crypto.randomInt(1e9) });
      this.scenes.set(scene.id, scene);
      this.st.sceneId = scene.id;
      await this.persistScene(scene);
    }
    this.scene = this.scenes.get(this.st.sceneId) ?? [...this.scenes.values()][0];
    this.st.sceneId = this.scene.id;

    const logRows = await DB.query<{ data: LogEntry }>('SELECT data FROM log_entries WHERE campaign_id = $1 ORDER BY created_at DESC LIMIT 60', [campaignId]);
    this.log = logRows.map((r) => r.data).reverse();

    this.registerHandlers();
    this.saveTimer = setInterval(() => void this.saveAll(), 5000);
  }

  async onDispose() {
    if (this.saveTimer) clearInterval(this.saveTimer);
    if (this.dirtyTimer) clearTimeout(this.dirtyTimer);
    await this.saveAll();
    roomDisposed(this.campaign.id);
  }

  // ---------- join / leave ----------
  async onJoin(client: Client, options: { campaignId?: string }, auth: { id: string; username: string }) {
    if (options?.campaignId !== this.campaign.id) { client.leave(4000, 'Sala incorreta'); return; }
    // Quem entrou na campanha (ou vinculou herói) depois da sala abrir ainda não está no cache.
    await this.refreshMembers();
    const member = this.members.get(auth.id);
    if (!member) { client.leave(4001, 'Você não é membro desta mesa'); return; }
    const onlineCount = new Set(this.sessions.values()).size;
    if (onlineCount >= MAX_PLAYERS && !this.sessions.has(client.sessionId)) { client.leave(4002, 'Mesa cheia'); return; }
    (client as unknown as { userData: { userId: string } }).userData = { userId: auth.id };
    this.sessions.set(client.sessionId, auth.id);
    this.ensurePcToken(member);
    this.sysLog(`${member.username} entrou na mesa.`, true);
    client.send('scene', this.sceneFor(auth.id));
    this.lastSceneSent.set(client.sessionId, this.sceneVersion);
    client.send('log', this.log.filter((e) => this.canSee(auth.id, e)));
    this.sendView(client);
  }

  onDrop(client: Client) {
    const sid = client.sessionId;
    this.allowReconnection(client, 60).then((newClient) => {
      const userId = this.sessions.get(sid);
      this.sessions.delete(sid);
      this.lastSceneSent.delete(sid);
      if (!userId) return;
      this.sessions.set(newClient.sessionId, userId);
      (newClient as unknown as { userData: { userId: string } }).userData = { userId };
      newClient.send('scene', this.sceneFor(userId));
      this.lastSceneSent.set(newClient.sessionId, this.sceneVersion);
      newClient.send('log', this.log.filter((e) => this.canSee(userId, e)));
      this.sendView(newClient);
      this.touch();
    }).catch(() => {
      const userId = this.sessions.get(sid);
      this.sessions.delete(sid);
      this.lastSceneSent.delete(sid);
      const m = userId ? this.members.get(userId) : null;
      if (m) this.sysLog(`${m.username} saiu da mesa.`, true);
      this.touch();
    });
  }

  onLeave(client: Client) {
    const userId = this.sessions.get(client.sessionId);
    this.sessions.delete(client.sessionId);
    this.lastSceneSent.delete(client.sessionId);
    const m = userId ? this.members.get(userId) : null;
    if (m) this.sysLog(`${m.username} saiu da mesa.`, true);
    this.touch();
  }

  onUncaughtException(error: unknown, method: string) {
    console.error(`[mesa ${this.roomId}] erro em ${method}:`, error);
  }

  // ---------- helpers ----------
  private uid(client: Client): string {
    return (client as unknown as { userData?: { userId?: string } }).userData?.userId ?? this.sessions.get(client.sessionId) ?? '';
  }
  private isGm(userId: string): boolean { return userId === this.campaign.owner_id; }
  private gmOnly(userId: string, client?: Client): boolean {
    if (this.isGm(userId)) return true;
    client?.send('toast', { text: 'Apenas o Mestre pode fazer isso.', tone: 'erro' });
    return false;
  }
  private memberCharId(userId: string): string | null { return this.members.get(userId)?.characterId ?? null; }
  private canSee(userId: string, e: LogEntry): boolean {
    return !e.secret || this.isGm(userId) || this.logAuthor(e) === this.members.get(userId)?.username;
  }
  private logAuthor(e: LogEntry): string { return e.author; }

  private throttle(client: Client, key: string, perSec: number): boolean {
    const sid = client.sessionId;
    const now = Date.now();
    let r = this.rate.get(sid);
    if (!r) { r = {}; this.rate.set(sid, r); }
    const last = r[key] ?? 0;
    if (now - last < 1000 / perSec) return false;
    r[key] = now;
    return true;
  }

  private touch() {
    if (this.dirtyTimer) return;
    this.dirtyTimer = setTimeout(() => { this.dirtyTimer = null; this.flush(); }, 90);
  }

  private flush() {
    for (const client of this.clients) {
      const userId = this.uid(client);
      if (!userId) continue;
      if (this.lastSceneSent.get(client.sessionId) !== this.sceneVersion) {
        client.send('scene', this.sceneFor(userId));
        this.lastSceneSent.set(client.sessionId, this.sceneVersion);
      }
      this.sendView(client);
    }
  }

  private sendView(client: Client) {
    client.send('view', this.viewFor(this.uid(client)));
  }

  private colorOf(userId: string): string {
    if (this.isGm(userId)) return '#c9a640';
    const ids = [...this.members.keys()].filter((id) => id !== this.campaign.owner_id);
    return PLAYER_COLORS[Math.max(0, ids.indexOf(userId)) % PLAYER_COLORS.length];
  }

  private partyViewers() {
    return this.scene.tokens
      .filter((t) => t.kind === 'pc' && t.characterId && this.characters.has(t.characterId))
      .map((t) => ({ x: t.x, y: t.y, darkvision: RACES[this.characters.get(t.characterId!)!.race].darkvision }));
  }

  private partyVis(): Uint8Array {
    return this.scene.dynamicVision ? partyVision(this.scene, this.partyViewers()) : new Uint8Array(this.scene.w * this.scene.h);
  }

  // ---------- views ----------
  private viewFor(userId: string): TableView {
    const gm = this.isGm(userId);
    const vis = gm ? null : this.partyVis();
    const myCharId = this.memberCharId(userId);
    const tokens = this.scene.tokens
      .filter((t) => {
        if (t.kind === 'pc') return true;
        if (gm) return true;
        if (t.hidden) return false;
        const i = idx(this.scene, t.x, t.y);
        if (t.dead) return this.scene.fog[i] === '1';
        return vis ? vis[i] === 1 : this.scene.fog[i] === '1';
      })
      .map((t) => {
        const v: TokenView = { ...t } as TokenView;
        if (!gm && t.kind !== 'pc') {
          v.hpStatus = hpStatus(t.hp, t.maxHp);
          if (!this.st.settings.showMonsterHp) { v.hp = -1; v.maxHp = -1; }
        }
        return v;
      });
    return {
      campaignId: this.campaign.id,
      name: this.campaign.name,
      inviteCode: this.campaign.invite_code,
      gmUserId: this.campaign.owner_id,
      you: { userId, username: this.members.get(userId)?.username ?? '?', isGm: gm, characterId: myCharId },
      players: [...this.members.values()].map((m) => ({
        userId: m.userId, username: m.username, online: [...this.sessions.values()].includes(m.userId),
        characterId: m.characterId, color: this.colorOf(m.userId), isGm: this.isGm(m.userId),
      })),
      characters: Object.fromEntries([...this.characters.entries()]),
      scenes: [...this.scenes.values()].map((s) => ({ id: s.id, name: s.name, theme: s.theme })),
      sceneId: this.scene.id,
      tokens,
      initiative: this.st.initiative,
      settings: this.st.settings,
      music: this.st.music,
      checks: this.checks.filter((c) => gm || (myCharId ? c.targets.includes(myCharId) : false)),
      vis: gm ? '' : [...(vis ?? new Uint8Array(0))].join(''),
    };
  }

  private sceneFor(userId: string): SceneView {
    const gm = this.isGm(userId);
    const s = this.scene;
    if (gm) {
      const { tokens: _t, ...rest } = s;
      return { ...rest, version: this.sceneVersion };
    }
    let tiles = '';
    let fog = s.fog;
    for (let i = 0; i < s.tiles.length; i++) tiles += s.fog[i] === '1' ? s.tiles[i] : '0';
    const props = s.props.filter((p) => s.fog[idx(s, p.x, p.y)] === '1');
    const { tokens: _t, ...rest } = s;
    return { ...rest, tiles, fog, props, version: this.sceneVersion };
  }

  // ---------- log / rolls ----------
  private addLog(e: LogEntry, persist = true) {
    this.log.push(e);
    if (this.log.length > MAX_LOG) this.log.splice(0, this.log.length - MAX_LOG);
    for (const client of this.clients) {
      const uid = this.uid(client);
      if (uid && this.canSee(uid, e)) client.send('logAppend', e);
    }
    if (persist) DB.query('INSERT INTO log_entries (id, campaign_id, data) VALUES ($1, $2, $3)', [e.id, this.campaign.id, JSON.stringify(e)]).catch(() => undefined);
  }

  private sysLog(text: string, quiet = false) {
    this.addLog({ id: newId(), ts: Date.now(), kind: 'system', author: '', color: '', text }, !quiet);
  }

  private performRoll(o: {
    userId: string; label: string; expr: string; kind: RollKind;
    adv?: Adv; secret?: boolean; dc?: number; targetName?: string; note?: string; lucky?: boolean;
  }): RollEvent | null {
    const expr = applyAdvantage(o.expr, o.adv ?? 'normal');
    const result = rollDice(expr, (max) => crypto.randomInt(1, max + 1), o.lucky ?? false);
    if (!result) return null;
    const m = this.members.get(o.userId);
    const ev: RollEvent = {
      id: newId(), ts: Date.now(), userId: o.userId,
      author: this.isGm(o.userId) ? `Mestre` : m?.username ?? '?',
      color: this.colorOf(o.userId),
      label: o.label, kind: o.kind, result, secret: !!o.secret,
      dc: o.dc, targetName: o.targetName, note: o.note,
    };
    if (o.dc != null) ev.outcome = result.crit ? 'critico' : result.fumble ? 'falha' : result.total >= o.dc ? 'sucesso' : 'falha';
    const entry: LogEntry = {
      id: ev.id, ts: ev.ts, kind: 'roll', author: ev.author, color: ev.color,
      text: `${ev.label}: ${result.total}${ev.outcome ? ` — ${ev.outcome}` : ''}`, roll: ev, secret: ev.secret,
    };
    this.addLog(entry);
    for (const client of this.clients) {
      const uid = this.uid(client);
      if (!uid) continue;
      if (!ev.secret || this.isGm(uid) || uid === o.userId) client.send('roll', ev);
      else client.send('roll', { ...ev, result: { ...ev.result, dice: [], total: -1 }, note: '(rolagem secreta)' });
    }
    if (result.crit) this.broadcast('sfx', { kind: 'critico' });
    else if (result.fumble) this.broadcast('sfx', { kind: 'falha' });
    return ev;
  }

  // ---------- mensagens ----------
  private registerHandlers() {
    this.onMessage('sync', (client: Client) => {
      const uid = this.uid(client);
      if (!uid) return;
      client.send('scene', this.sceneFor(uid));
      this.lastSceneSent.set(client.sessionId, this.sceneVersion);
      client.send('log', this.log.filter((e) => this.canSee(uid, e)));
      this.sendView(client);
    });

    this.onMessage('chat', (client: Client, msg: { text?: string }) => {
      const uid = this.uid(client);
      const m = uid ? this.members.get(uid) : null;
      if (!m || typeof msg?.text !== 'string' || !msg.text.trim() || !this.throttle(client, 'chat', 3)) return;
      const text = msg.text.trim().slice(0, 500);
      if (text.startsWith('/r ') || text.startsWith('/roll ')) {
        const expr = text.slice(text.indexOf(' ') + 1);
        if (isValidDice(expr)) this.performRoll({ userId: uid, label: expr, expr, kind: 'livre', lucky: this.luckyOf(uid) });
        return;
      }
      this.addLog({ id: newId(), ts: Date.now(), kind: 'chat', author: this.isGm(uid) ? 'Mestre' : m.username, color: this.colorOf(uid), text });
    });

    this.onMessage('roll', (client: Client, msg: { expr?: string; label?: string; adv?: Adv; secret?: boolean }) => {
      const uid = this.uid(client);
      if (!uid || !this.throttle(client, 'roll', 6)) return;
      const expr = String(msg?.expr ?? '').slice(0, 80);
      if (!isValidDice(expr)) { client.send('toast', { text: 'Expressão inválida (ex: 2d6+3, 4d6kh3).', tone: 'erro' }); return; }
      const adv = msg?.adv === 'vantagem' || msg?.adv === 'desvantagem' ? msg.adv : 'normal';
      this.performRoll({ userId: uid, label: String(msg?.label ?? expr).slice(0, 80), expr, kind: 'livre', adv, secret: !!msg?.secret && this.isGm(uid), lucky: this.luckyOf(uid) });
    });

    this.onMessage('sheetRoll', (client: Client, msg: { characterId?: string; roll?: { kind: string; [k: string]: unknown }; adv?: Adv; targetTokenId?: string; checkId?: string; secret?: boolean }) => {
      const uid = this.uid(client);
      if (!uid || !this.throttle(client, 'roll', 6)) return;
      const c = this.characters.get(String(msg?.characterId ?? ''));
      if (!c || (c.ownerId !== uid && !this.isGm(uid))) return;
      this.handleSheetRoll(client, uid, c, msg);
    });

    this.onMessage('monsterRoll', (client: Client, msg: { tokenId?: string; attackIdx?: number; part?: string; adv?: Adv; targetTokenId?: string; crit?: boolean }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client) || !this.throttle(client, 'roll', 8)) return;
      this.handleMonsterRoll(uid, msg);
    });

    this.onMessage('sheetUpdate', (client: Client, msg: { sheet?: unknown }) => {
      const uid = this.uid(client);
      if (!uid || !this.throttle(client, 'sheet', 5)) return;
      const raw = msg?.sheet as Partial<CharacterSheet> | undefined;
      if (!raw || typeof raw.id !== 'string') return;
      const existing = this.characters.get(raw.id);
      if (!existing || (existing.ownerId !== uid && !this.isGm(uid))) return;
      const sheet = sanitizeSheet(raw, { id: existing.id, ownerId: existing.ownerId });
      const prevLevel = existing.level;
      this.characters.set(sheet.id, sheet);
      if (sheet.level > prevLevel) {
        sheet.maxHp = computeMaxHp({ cls: sheet.cls, race: sheet.race, level: sheet.level, conMod: abilityMod(sheet, 'con') });
      }
      this.syncPcToken(sheet);
      this.persistChar(sheet);
      this.touch();
    });

    this.onMessage('syncMembers', async (client: Client) => {
      const uid = this.uid(client);
      if (!uid) return;
      await this.refreshMembers();
      this.touch();
    });

    this.onMessage('tokenMove', (client: Client, msg: { id?: string; x?: number; y?: number }) => {
      const uid = this.uid(client);
      if (!uid || !this.throttle(client, 'move', 15)) return;
      const t = this.scene.tokens.find((tk) => tk.id === String(msg?.id ?? ''));
      const x = Math.round(Number(msg?.x)), y = Math.round(Number(msg?.y));
      if (!t || !Number.isFinite(x) || !Number.isFinite(y) || !inBounds(this.scene, x, y)) return;
      const gm = this.isGm(uid);
      if (!gm) {
        if (t.kind !== 'pc' || t.ownerId !== uid) return;
        if (this.st.initiative.active && this.st.settings.lockMovement) {
          const cur = this.st.initiative.entries[this.st.initiative.turn];
          if (!cur || cur.characterId !== t.characterId) { client.send('toast', { text: 'Não é o seu turno.', tone: 'erro' }); return; }
        }
      }
      if (t.x === x && t.y === y) return;
      const occupied = new Set(this.scene.tokens.filter((o) => o.id !== t.id && !o.dead).map((o) => idx(this.scene, o.x, o.y)));
      const path = findPath(this.scene, t.x, t.y, x, y, occupied, 9000);
      if (!path || path.length > 40) return;
      // abre portas no caminho
      let doorOpened = false;
      for (const [px, py] of path) {
        if (tileAt(this.scene, px, py) === '3') {
          this.scene.tiles = setChar(this.scene.tiles, idx(this.scene, px, py), '4');
          doorOpened = true;
        }
      }
      t.x = x; t.y = y;
      if (doorOpened) { this.broadcast('sfx', { kind: 'porta' }); this.sceneVersion++; }
      if (t.kind === 'pc' && this.scene.dynamicVision) this.updateFogFromVision();
      this.touch();
    });

    this.onMessage('ping', (client: Client, msg: { x?: number; y?: number }) => {
      const uid = this.uid(client);
      const m = uid ? this.members.get(uid) : null;
      if (!m || !this.throttle(client, 'ping', 3)) return;
      const x = Math.round(Number(msg?.x)), y = Math.round(Number(msg?.y));
      if (!inBounds(this.scene, x, y)) return;
      this.broadcast('ping', { x, y, color: this.colorOf(uid), author: this.isGm(uid) ? 'Mestre' : m.username });
    });

    // ---------- GM ----------
    this.onMessage('gmGenerate', (client: Client, msg: { name?: string; theme?: ThemeId; w?: number; h?: number; seed?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      if (this.scenes.size >= 20) { client.send('toast', { text: 'Limite de 20 cenas.', tone: 'erro' }); return; }
      const name = String(msg?.name ?? 'Nova cena').slice(0, 60) || 'Nova cena';
      const scene = generateScene({ id: newId(), name, theme: msg?.theme ?? 'cripta', w: Number(msg?.w) || 52, h: Number(msg?.h) || 36, seed: Number(msg?.seed) || crypto.randomInt(1e9) });
      this.scenes.set(scene.id, scene);
      void this.persistScene(scene);
      this.selectScene(scene.id);
    });

    this.onMessage('gmSelectScene', (client: Client, msg: { id?: string }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      if (this.scenes.has(String(msg?.id ?? ''))) this.selectScene(String(msg?.id));
    });

    this.onMessage('gmDeleteScene', async (client: Client, msg: { id?: string }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const id = String(msg?.id ?? '');
      if (id === this.st.sceneId || this.scenes.size <= 1) return;
      this.scenes.delete(id);
      await DB.query('DELETE FROM scenes WHERE id = $1', [id]).catch(() => undefined);
      this.touch();
    });

    this.onMessage('gmRenameScene', async (client: Client, msg: { id?: string; name?: string }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const s = this.scenes.get(String(msg?.id ?? ''));
      const name = String(msg?.name ?? '').trim().slice(0, 60);
      if (!s || !name) return;
      s.name = name;
      await this.persistScene(s);
      this.sceneVersion++;
      this.touch();
    });

    this.onMessage('gmPaint', (client: Client, msg: { cells?: { x: number; y: number; t: Tile }[] }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const cells = Array.isArray(msg?.cells) ? msg.cells.slice(0, 500) : [];
      let changed = false;
      for (const c of cells) {
        const x = Math.round(c.x), y = Math.round(c.y);
        if (!inBounds(this.scene, x, y) || !isTile(c.t)) continue;
        this.scene.tiles = setChar(this.scene.tiles, idx(this.scene, x, y), c.t);
        changed = true;
      }
      if (changed) { this.sceneVersion++; this.persistScene(this.scene); this.touch(); }
    });

    this.onMessage('gmSetStart', (client: Client, msg: { x?: number; y?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const x = Math.round(Number(msg?.x)), y = Math.round(Number(msg?.y));
      if (!inBounds(this.scene, x, y)) return;
      const t = tileAt(this.scene, x, y);
      if (!TILE_INFO[t]?.move) { client.send('toast', { text: 'A entrada precisa ser num tile caminhável.', tone: 'erro' }); return; }
      this.scene.start = { x, y };
      this.sceneVersion++;
      void this.persistScene(this.scene);
      this.touch();
    });

    this.onMessage('gmFog', (client: Client, msg: { cells?: number[]; all?: boolean; room?: { x: number; y: number }; value?: boolean }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const v = msg?.value !== false ? '1' : '0';
      if (msg?.all) {
        this.scene.fog = v.repeat(this.scene.w * this.scene.h);
      } else if (msg?.room) {
        const x = Math.round(msg.room.x), y = Math.round(msg.room.y);
        if (!inBounds(this.scene, x, y)) return;
        for (const i of floodRegion(this.scene, x, y)) this.scene.fog = setChar(this.scene.fog, i, v);
      } else if (Array.isArray(msg?.cells)) {
        for (const i of msg.cells.slice(0, 4000)) if (Number.isInteger(i) && i >= 0 && i < this.scene.fog.length) this.scene.fog = setChar(this.scene.fog, i, v);
      } else return;
      this.sceneVersion++;
      void this.persistScene(this.scene);
      this.touch();
    });

    this.onMessage('gmSceneSettings', (client: Client, msg: { dynamicVision?: boolean; ambient?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      if (typeof msg?.dynamicVision === 'boolean') this.scene.dynamicVision = msg.dynamicVision;
      if (typeof msg?.ambient === 'number') this.scene.ambient = Math.min(1, Math.max(0, msg.ambient));
      if (this.scene.dynamicVision) this.updateFogFromVision();
      this.sceneVersion++;
      void this.persistScene(this.scene);
      this.touch();
    });

    this.onMessage('gmTokenAdd', (client: Client, msg: { kind?: string; monsterId?: string; x?: number; y?: number; hidden?: boolean; name?: string; count?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const def = MONSTER_BY_ID[String(msg?.monsterId ?? '')];
      if (!def) return;
      const count = Math.min(8, Math.max(1, Math.round(Number(msg?.count) || 1)));
      const x = Math.round(Number(msg?.x)), y = Math.round(Number(msg?.y));
      if (!inBounds(this.scene, x, y)) return;
      const same = this.scene.tokens.filter((t) => t.monsterId === def.id).length;
      for (let i = 0; i < count; i++) {
        const spot = freeSpotNear(this.scene, x, y);
        const hp = rollMaxAvg(def.hp);
        this.scene.tokens.push({
          id: newId().slice(0, 8), kind: msg?.kind === 'npc' ? 'npc' : 'monster',
          name: String(msg?.name ?? '').slice(0, 40) || (same + i > 0 ? `${def.name} ${same + i + 1}` : def.name),
          x: spot.x, y: spot.y, size: def.size, sprite: def.id,
          monsterId: def.id, hp, maxHp: hp, ac: def.ac,
          hidden: !!msg?.hidden, dead: false, conditions: [],
        });
      }
      this.sysLog(`O Mestre colocou ${count > 1 ? `${count}x ` : ''}${def.name} no mapa.`, true);
      void this.persistScene(this.scene);
      this.touch();
    });

    this.onMessage('gmTokenUpdate', (client: Client, msg: { id?: string; patch?: Partial<Token> }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const t = this.scene.tokens.find((tk) => tk.id === String(msg?.id ?? ''));
      const p = msg?.patch;
      if (!t || !p) return;
      if (typeof p.name === 'string') t.name = p.name.slice(0, 40);
      if (typeof p.hp === 'number' && Number.isFinite(p.hp)) t.hp = Math.round(p.hp);
      if (typeof p.maxHp === 'number') t.maxHp = Math.max(1, Math.round(p.maxHp));
      if (typeof p.ac === 'number') t.ac = Math.min(40, Math.max(0, Math.round(p.ac)));
      if (typeof p.hidden === 'boolean') t.hidden = p.hidden;
      if (typeof p.dead === 'boolean') t.dead = p.dead;
      if (typeof p.size === 'number') t.size = Math.min(4, Math.max(0.5, p.size));
      if (Array.isArray(p.conditions)) t.conditions = p.conditions.filter((c): c is string => typeof c === 'string').slice(0, 10);
      t.hp = Math.min(t.hp, t.maxHp);
      if (t.hp <= 0 && !t.dead && t.kind === 'monster') t.dead = true;
      void this.persistScene(this.scene);
      this.touch();
    });

    this.onMessage('gmTokenRemove', (client: Client, msg: { id?: string }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const i = this.scene.tokens.findIndex((t) => t.id === String(msg?.id ?? ''));
      if (i < 0) return;
      this.scene.tokens.splice(i, 1);
      void this.persistScene(this.scene);
      this.touch();
    });

    this.onMessage('gmTokenDamage', (client: Client, msg: { id?: string; amount?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const t = this.scene.tokens.find((tk) => tk.id === String(msg?.id ?? ''));
      const amount = Math.round(Number(msg?.amount));
      if (!t || !Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 999) return;
      this.applyTokenDamage(t, amount);
      this.touch();
    });

    this.onMessage('applyDamage', (client: Client, msg: { tokenId?: string; amount?: number; heal?: boolean }) => {
      const uid = this.uid(client);
      if (!uid) return;
      const t = this.scene.tokens.find((tk) => tk.id === String(msg?.tokenId ?? ''));
      const amount = Math.round(Number(msg?.amount));
      if (!t || !Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 999) return;
      const gm = this.isGm(uid);
      // jogadores podem curar aliados (poções, magia) e se ferir; dano em monstros só pelo fluxo de ataque ou pelo GM
      if (!gm) {
        if (t.kind !== 'pc') return;
        const target = t.characterId ? this.characters.get(t.characterId) : null;
        if (!target) return;
        if (amount < 0 && !msg?.heal) return;
      }
      this.applyTokenDamage(t, msg?.heal ? -Math.abs(amount) : amount);
      this.touch();
    });

    this.onMessage('gmPropAdd', (client: Client, msg: { kind?: string; x?: number; y?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const kind = msg?.kind as keyof typeof PROPS_MAP;
      const x = Math.round(Number(msg?.x)), y = Math.round(Number(msg?.y));
      if (!(kind in PROPS_MAP) || !inBounds(this.scene, x, y)) return;
      if (this.scene.props.length >= 400) return;
      this.scene.props.push({ id: newId().slice(0, 8), kind: kind as Prop['kind'], x, y });
      this.sceneVersion++;
      void this.persistScene(this.scene);
      this.touch();
    });

    this.onMessage('gmPropRemove', (client: Client, msg: { x?: number; y?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const x = Math.round(Number(msg?.x)), y = Math.round(Number(msg?.y));
      const i = this.scene.props.findIndex((p) => p.x === x && p.y === y);
      if (i < 0) return;
      this.scene.props.splice(i, 1);
      this.sceneVersion++;
      void this.persistScene(this.scene);
      this.touch();
    });

    this.onMessage('gmInitStart', (client: Client) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client) || this.st.initiative.active) return;
      this.startInitiative(uid);
    });

    this.onMessage('gmInitNext', (client: Client, msg: { dir?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      this.nextTurn(msg?.dir === -1 ? -1 : 1);
    });

    this.onMessage('gmInitEnd', (client: Client) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      this.st.initiative = { active: false, round: 0, turn: 0, entries: [] };
      this.st.music = 'exploracao';
      this.sysLog('O combate terminou.');
      this.touch();
    });

    this.onMessage('gmInitRemove', (client: Client, msg: { id?: string }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const i = this.st.initiative.entries.findIndex((e) => e.id === String(msg?.id ?? ''));
      if (i < 0) return;
      this.st.initiative.entries.splice(i, 1);
      if (this.st.initiative.turn >= this.st.initiative.entries.length) this.st.initiative.turn = 0;
      this.touch();
    });

    this.onMessage('gmInitSet', (client: Client, msg: { id?: string; init?: number }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const e = this.st.initiative.entries.find((en) => en.id === String(msg?.id ?? ''));
      const v = Math.round(Number(msg?.init));
      if (!e || !Number.isFinite(v)) return;
      e.init = Math.min(99, Math.max(-10, v));
      this.st.initiative.entries.sort((a, b) => b.init - a.init);
      this.touch();
    });

    this.onMessage('gmNarrate', (client: Client, msg: { text?: string; title?: string }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const text = String(msg?.text ?? '').trim().slice(0, 1500);
      if (!text) return;
      const title = String(msg?.title ?? '').trim().slice(0, 80) || undefined;
      this.addLog({ id: newId(), ts: Date.now(), kind: 'narration', author: 'Mestre', color: '#c9a640', text });
      this.broadcast('narrate', { text, title });
    });

    this.onMessage('gmCheck', (client: Client, msg: Omit<CheckRequest, 'id'>) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const kinds = ['pericia', 'salvaguarda', 'atributo', 'iniciativa'];
      if (!msg || !kinds.includes(msg.kind) || typeof msg.key !== 'string') return;
      const all = msg.targets?.[0] === 'todos';
      const targets = all
        ? [...this.members.values()].map((m) => m.characterId).filter((v): v is string => !!v)
        : (Array.isArray(msg.targets) ? msg.targets.filter((t): t is string => typeof t === 'string').slice(0, 8) : []);
      if (!targets.length) return;
      const adv = msg.adv === 'vantagem' || msg.adv === 'desvantagem' ? msg.adv : 'normal';
      this.checks.push({
        id: newId().slice(0, 8), label: String(msg.label ?? 'Teste').slice(0, 80),
        kind: msg.kind, key: msg.key.slice(0, 30), dc: typeof msg.dc === 'number' ? Math.round(msg.dc) : null,
        targets, adv,
      });
      this.touch();
    });

    this.onMessage('gmMusic', (client: Client, msg: { track?: Track }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      if (typeof msg?.track === 'string' && msg.track in { silencio: 1, exploracao: 1, combate: 1, taverna: 1, chefe: 1, misterio: 1 }) {
        this.st.music = msg.track;
        this.touch();
      }
    });

    this.onMessage('gmSettings', (client: Client, msg: Partial<TableSettings>) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      if (typeof msg?.lockMovement === 'boolean') this.st.settings.lockMovement = msg.lockMovement;
      if (typeof msg?.autoDamage === 'boolean') this.st.settings.autoDamage = msg.autoDamage;
      if (typeof msg?.showMonsterHp === 'boolean') this.st.settings.showMonsterHp = msg.showMonsterHp;
      this.touch();
    });

    this.onMessage('gmXp', (client: Client, msg: { amount?: number; characterIds?: string[] }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const amount = Math.round(Number(msg?.amount));
      if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) return;
      for (const id of Array.isArray(msg?.characterIds) ? msg.characterIds : []) {
        const c = this.characters.get(String(id));
        if (!c) continue;
        this.grantXp(c, amount);
      }
      this.touch();
    });

    this.onMessage('gmRest', (client: Client, msg: { type?: string }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      for (const c of this.characters.values()) this.applyRest(c, msg?.type === 'longo');
      this.sysLog(msg?.type === 'longo' ? 'O grupo concluiu um descanso longo.' : 'O grupo concluiu um descanso curto.');
      this.broadcast('sfx', { kind: 'cura' });
      this.touch();
    });

    this.onMessage('gmBanner', (client: Client, msg: { tokenId?: string }) => {
      const uid = this.uid(client);
      if (!this.gmOnly(uid, client)) return;
      const t = this.scene.tokens.find((tk) => tk.id === String(msg?.tokenId ?? ''));
      const def = t?.monsterId ? MONSTER_BY_ID[t.monsterId] : null;
      if (!t || !def) return;
      this.broadcast('banner', { title: t.name, subtitle: def.desc, sprite: def.sprite });
    });
  }

  private luckyOf(uid: string): boolean {
    const cid = this.memberCharId(uid);
    const c = cid ? this.characters.get(cid) : null;
    return c ? isLucky(c) : false;
  }

  // ---------- rolagens de ficha ----------
  private handleSheetRoll(client: Client, uid: string, c: CharacterSheet, msg: { roll?: { kind: string;[k: string]: unknown }; adv?: Adv; targetTokenId?: string; checkId?: string; secret?: boolean }) {
    const r = msg?.roll;
    if (!r || typeof r.kind !== 'string') return;
    const adv: Adv = msg?.adv === 'vantagem' || msg?.adv === 'desvantagem' ? msg.adv : 'normal';
    const secret = !!msg?.secret;
    const check = msg?.checkId ? this.checks.find((ck) => ck.id === msg.checkId && ck.targets.includes(c.id)) : undefined;
    const dc = check?.dc ?? undefined;
    const checkAdv = check && check.adv !== 'normal' ? check.adv : adv;

    switch (r.kind) {
      case 'atributo': {
        const ab = String(r.ability) as Ability;
        if (!['for', 'des', 'con', 'int', 'sab', 'car'].includes(ab)) return;
        this.performRoll({ userId: uid, label: `Teste de ${ABILITY_NAMES[ab]}`, expr: `1d20${fmtMod(abilityMod(c, ab))}`, kind: 'atributo', adv: checkAdv, secret, dc, lucky: isLucky(c) });
        break;
      }
      case 'pericia': {
        const sk = String(r.skill);
        if (!(sk in SKILLS)) return;
        this.performRoll({ userId: uid, label: SKILLS[sk as keyof typeof SKILLS].name, expr: `1d20${fmtMod(skillBonus(c, sk as keyof typeof SKILLS))}`, kind: 'pericia', adv: checkAdv, secret, dc, lucky: isLucky(c) });
        break;
      }
      case 'salvaguarda': {
        const ab = String(r.ability) as Ability;
        if (!['for', 'des', 'con', 'int', 'sab', 'car'].includes(ab)) return;
        let a = checkAdv;
        if (a === 'normal' && c.race === 'gnomo' && ['int', 'sab', 'car'].includes(ab)) a = 'vantagem';
        this.performRoll({ userId: uid, label: `Salvaguarda de ${ABILITY_NAMES[ab]}`, expr: `1d20${fmtMod(saveBonus(c, ab))}`, kind: 'salvaguarda', adv: a, secret, dc, lucky: isLucky(c) });
        break;
      }
      case 'iniciativa': {
        const ev = this.performRoll({ userId: uid, label: 'Iniciativa', expr: `1d20${fmtMod(initiativeBonus(c))}`, kind: 'iniciativa', adv, secret, lucky: isLucky(c) });
        if (ev && this.st.initiative.active) this.upsertInitiative({ id: `pc:${c.id}`, name: c.name, init: ev.result.total, characterId: c.id, kind: 'pc' });
        break;
      }
      case 'ataque': {
        const atk = attacksOf(c).find((a) => a.id === String(r.attackId));
        if (!atk) return;
        const target = this.scene.tokens.find((t) => t.id === String(msg?.targetTokenId ?? ''));
        const ev = this.performRoll({ userId: uid, label: `Ataque: ${atk.name}`, expr: `1d20${fmtMod(atk.toHit)}`, kind: 'ataque', adv, secret, lucky: isLucky(c), targetName: target?.name });
        if (ev && target && target.kind !== 'pc' && target.ac > 0) {
          const hit = ev.result.crit || (!ev.result.fumble && ev.result.total >= target.ac);
          ev.outcome = ev.result.crit ? 'critico' : hit ? 'acerto' : 'erro';
          ev.note = hit ? 'Acertou!' : 'Errou';
          this.updateRollLog(ev);
          if (this.st.settings.autoDamage) this.lastHit.set(`${c.id}:${target.id}`, { tokenId: target.id, charId: null, hit, crit: ev.result.crit, t: Date.now() });
        } else if (ev && target?.kind === 'pc' && target.characterId) {
          const tc = this.characters.get(target.characterId);
          if (tc) {
            const ac = target.ac;
            const hit = ev.result.crit || (!ev.result.fumble && ev.result.total >= ac);
            ev.outcome = ev.result.crit ? 'critico' : hit ? 'acerto' : 'erro';
            this.updateRollLog(ev);
            if (this.st.settings.autoDamage) this.lastHit.set(`${c.id}:${target.id}`, { tokenId: target.id, charId: tc.id, hit, crit: ev.result.crit, t: Date.now() });
          }
        }
        break;
      }
      case 'dano': {
        const atk = attacksOf(c).find((a) => a.id === String(r.attackId));
        if (!atk) return;
        let expr = atk.damage;
        if (r.crit) {
          const modMatch = atk.damage.match(/([+-]\d+)$/);
          expr = critDamage(modMatch ? atk.damage.slice(0, modMatch.index) : atk.damage) + (modMatch?.[0] ?? '');
        }
        if (r.sneak && c.cls === 'ladino') expr += `+${Math.ceil(c.level / 2)}d6`;
        if (r.hunter) expr += '+1d6';
        const ev = this.performRoll({ userId: uid, label: `Dano: ${atk.name} (${atk.damageType})`, expr, kind: 'dano', secret });
        if (ev && this.st.settings.autoDamage && msg?.targetTokenId) {
          const last = this.lastHit.get(`${c.id}:${msg.targetTokenId}`);
          const t = this.scene.tokens.find((tk) => tk.id === msg.targetTokenId);
          if (last && t && Date.now() - last.t < 60000) {
            if (last.hit) this.applyTokenDamage(t, ev.result.total, atk.damageType, c);
            this.lastHit.delete(`${c.id}:${msg.targetTokenId}`);
          }
        }
        break;
      }
      case 'magia': {
        const name = String(r.spell);
        if (!c.spells.includes(name) && !c.cantrips.includes(name)) return;
        const sp = SPELLS[name] ?? CANTRIPS[name];
        const sc = CLASSES[c.cls].spellcasting;
        if (!sp || !sc) return;
        if (sp.level > 0) {
          const slots = spellSlotsFor(c.cls, c.level);
          const si = sp.level - 1;
          if (si < 0 || si >= slots.length) return;
          if ((c.slotsUsed[si] ?? 0) >= slots[si]) {
            client.send('toast', { text: `Sem espaços de magia de nível ${sp.level}.`, tone: 'erro' });
            return;
          }
          const su = [...c.slotsUsed];
          su[si] = (su[si] ?? 0) + 1;
          c.slotsUsed = su;
        }
        this.sysLog(`${c.name} conjura ${sp.name}!`, true);
        const target = msg?.targetTokenId ? this.scene.tokens.find((tk) => tk.id === msg.targetTokenId) : undefined;
        if (sp.damage) {
          const expr = sp.level === 0 ? cantripDice(sp.damage, c.level) : sp.damage;
          const ev = this.performRoll({ userId: uid, label: `Magia: ${sp.name} (${sp.damageType})`, expr, kind: 'magia', secret, targetName: target?.name });
          if (ev && target && this.st.settings.autoDamage) this.applyTokenDamage(target, ev.result.total, sp.damageType ?? '', c);
        }
        if (sp.heal) {
          const ev = this.performRoll({ userId: uid, label: `Cura: ${sp.name}`, expr: `${sp.heal}${fmtMod(abilityMod(c, sc))}`, kind: 'cura', secret });
          if (ev) {
            const pcTarget = target && target.kind === 'pc' ? target : this.scene.tokens.find((tk) => tk.characterId === c.id);
            if (pcTarget) this.applyTokenDamage(pcTarget, -ev.result.total, 'cura', c);
            else this.applyCharDamage(c, -ev.result.total, 'cura');
          }
        }
        this.broadcast('sfx', { kind: sp.heal ? 'cura' : 'magia' });
        this.persistChar(c);
        this.touch();
        break;
      }
      case 'morte': {
        const ev = this.performRoll({ userId: uid, label: 'Salvaguarda contra a Morte', expr: '1d20', kind: 'morte', secret });
        if (!ev) return;
        const nat = ev.result.natural ?? ev.result.total;
        if (ev.result.crit) {
          c.hp = 1; c.deathSaves = { s: 0, f: 0 };
          c.conditions = c.conditions.filter((k) => k !== 'Caído');
          this.sysLog(`${c.name} desperta com um sopro de vida!`);
          this.broadcast('sfx', { kind: 'cura' });
        } else if (ev.result.fumble) c.deathSaves.f = Math.min(3, c.deathSaves.f + 2);
        else if (nat >= 10) c.deathSaves.s = Math.min(3, c.deathSaves.s + 1);
        else c.deathSaves.f = Math.min(3, c.deathSaves.f + 1);
        if (c.deathSaves.s >= 3) { c.conditions = [...new Set([...c.conditions, 'Estável'])]; this.sysLog(`${c.name} está estável.`); }
        if (c.deathSaves.f >= 3) { c.conditions = [...new Set([...c.conditions, 'Morto'])]; this.sysLog(`${c.name} morreu.`); this.broadcast('sfx', { kind: 'morte' }); }
        this.syncPcToken(c);
        this.persistChar(c);
        this.touch();
        break;
      }
      case 'dadoVida': {
        const hd = Math.min(c.level - c.hitDiceUsed, 1);
        if (hd <= 0) return;
        c.hitDiceUsed += 1;
        const die = { guerreiro: 10, mago: 6, ladino: 8, clerigo: 8, barbaro: 12, patrulheiro: 10, paladino: 10, bardo: 8 }[c.cls];
        const ev = this.performRoll({ userId: uid, label: `Dado de Vida (d${die})`, expr: `1d${die}${fmtMod(abilityMod(c, 'con'))}`, kind: 'cura', secret });
        if (ev) {
          c.hp = Math.min(c.maxHp, c.hp + Math.max(1, ev.result.total));
          this.syncPcToken(c);
          this.persistChar(c);
          this.broadcast('sfx', { kind: 'cura' });
          this.touch();
        }
        break;
      }
    }
    if (check) {
      check.targets = check.targets.filter((id) => id !== c.id);
      if (check.targets.length === 0) this.checks = this.checks.filter((ck) => ck.id !== check.id);
      this.touch();
    }
  }

  private updateRollLog(ev: RollEvent) {
    const entry = this.log.find((e) => e.id === ev.id);
    if (entry) {
      entry.roll = ev;
      entry.text = `${ev.label}: ${ev.result.total}${ev.outcome ? ` — ${ev.outcome}` : ''}`;
      for (const client of this.clients) {
        const uid2 = this.uid(client);
        if (uid2 && this.canSee(uid2, entry)) client.send('logAppend', { ...entry, text: entry.text });
      }
    }
  }

  private handleMonsterRoll(uid: string, msg: { tokenId?: string; attackIdx?: number; part?: string; adv?: Adv; targetTokenId?: string; crit?: boolean }) {
    const t = this.scene.tokens.find((tk) => tk.id === String(msg?.tokenId ?? ''));
    const def: MonsterDef | undefined = t?.monsterId ? MONSTER_BY_ID[t.monsterId] : undefined;
    const atk = def?.attacks[Math.round(Number(msg?.attackIdx))];
    if (!t || !def || !atk) return;
    const adv: Adv = msg?.adv === 'vantagem' || msg?.adv === 'desvantagem' ? msg.adv : 'normal';
    if (msg?.part === 'dano') {
      const expr = msg?.crit ? critDamage(atk.damage) : atk.damage;
      const ev = this.performRoll({ userId: uid, label: `Dano: ${t.name} — ${atk.name}`, expr, kind: 'monstro' });
      const target = this.scene.tokens.find((tk) => tk.id === String(msg?.targetTokenId ?? ''));
      const last = target ? this.lastHit.get(`mon:${t.id}:${target.id}`) : null;
      if (ev && last?.hit && Date.now() - last.t < 60000 && target) {
        this.applyTokenDamage(target, ev.result.total, atk.damageType);
        this.lastHit.delete(`mon:${t.id}:${target.id}`);
      }
    } else {
      const target = this.scene.tokens.find((tk) => tk.id === String(msg?.targetTokenId ?? ''));
      const ev = this.performRoll({ userId: uid, label: `${t.name}: ${atk.name}`, expr: `1d20${fmtMod(atk.toHit)}`, kind: 'monstro', adv, targetName: target?.name });
      if (ev && target && target.kind === 'pc' && target.characterId) {
        const hit = ev.result.crit || (!ev.result.fumble && ev.result.total >= target.ac);
        ev.outcome = ev.result.crit ? 'critico' : hit ? 'acerto' : 'erro';
        ev.note = hit ? 'Acertou!' : 'Errou';
        this.updateRollLog(ev);
        this.lastHit.set(`mon:${t.id}:${target.id}`, { tokenId: target.id, charId: target.characterId, hit, crit: ev.result.crit, t: Date.now() });
        if (hit) this.broadcast('sfx', { kind: 'golpe' });
      }
    }
  }

  // ---------- dano / cura ----------
  private applyTokenDamage(t: Token, amount: number, damageType = '', sourceChar?: CharacterSheet) {
    if (t.kind === 'pc' && t.characterId) {
      const c = this.characters.get(t.characterId);
      if (c) this.applyCharDamage(c, amount, damageType);
      return;
    }
    t.hp -= amount;
    if (t.hp <= 0 && !t.dead) {
      t.hp = 0;
      t.dead = true;
      if (t.kind === 'monster' && t.monsterId) {
        const def = MONSTER_BY_ID[t.monsterId];
        this.sysLog(`${t.name} caiu! (+${def?.xp ?? 0} XP)`);
        this.broadcast('sfx', { kind: 'golpe' });
        if (def) for (const c of this.characters.values()) this.grantXp(c, Math.floor(def.xp / Math.max(1, [...this.characters.values()].length)));
      }
    } else if (amount < 0) {
      t.hp = Math.min(t.maxHp, t.hp);
      if (t.hp > 0 && t.dead) t.dead = false;
    }
    void this.persistScene(this.scene);
  }

  private applyCharDamage(c: CharacterSheet, amount: number, damageType = '') {
    if (amount < 0) {
      c.hp = Math.min(c.maxHp, c.hp - amount);
      if (c.hp > 0) c.conditions = c.conditions.filter((k) => k !== 'Caído' && k !== 'Estável');
      this.broadcast('sfx', { kind: 'cura' });
      this.syncPcToken(c);
      this.persistChar(c);
      return;
    }
    let dmg = amount;
    if (c.conditions.includes('Fúria') && PLAYER_DAMAGE_TYPES.has(damageType)) dmg = Math.floor(dmg / 2);
    if (c.tempHp > 0) {
      const absorbed = Math.min(c.tempHp, dmg);
      c.tempHp -= absorbed;
      dmg -= absorbed;
    }
    c.hp = Math.max(0, c.hp - dmg);
    if (c.hp === 0 && !c.conditions.includes('Caído')) {
      if (dmg >= c.maxHp) {
        c.conditions = [...new Set([...c.conditions, 'Morto'])];
        this.sysLog(`${c.name} foi morto instantaneamente!`);
        this.broadcast('sfx', { kind: 'morte' });
      } else if (c.race === 'meioorc' && !c.featureUses['Resistência Implacável']) {
        c.hp = 1;
        c.featureUses['Resistência Implacável'] = 1;
        this.sysLog(`${c.name} se recusa a cair — Resistência Implacável!`);
      } else {
        c.conditions = [...new Set([...c.conditions, 'Caído'])];
        c.deathSaves = { s: 0, f: 0 };
        this.sysLog(`${c.name} caiu inconsciente!`);
        this.broadcast('sfx', { kind: 'morte' });
      }
    }
    this.syncPcToken(c);
    this.persistChar(c);
  }

  private grantXp(c: CharacterSheet, amount: number) {
    if (amount <= 0) return;
    const before = c.level;
    c.xp += amount;
    const lvl = levelForXp(c.xp);
    if (lvl > before) {
      c.level = lvl;
      c.maxHp = computeMaxHp({ cls: c.cls, race: c.race, level: lvl, conMod: abilityMod(c, 'con') });
      c.hp = c.maxHp;
      this.sysLog(`${c.name} subiu para o nível ${lvl}!`);
      this.broadcast('sfx', { kind: 'nivel' });
    }
    this.persistChar(c);
  }

  private applyRest(c: CharacterSheet, long: boolean) {
    if (long) {
      c.hp = c.maxHp;
      c.tempHp = 0;
      c.hitDiceUsed = Math.max(0, c.hitDiceUsed - Math.ceil(c.level / 2));
      c.featureUses = {};
      c.slotsUsed = [];
      c.deathSaves = { s: 0, f: 0 };
      c.conditions = c.conditions.filter((k) => !['Caído', 'Estável', 'Fúria'].includes(k));
    } else {
      for (const f of featuresOf(c)) if (f.recharge === 'curto') delete c.featureUses[f.name];
    }
    this.syncPcToken(c);
    this.persistChar(c);
  }

  // ---------- tokens ----------
  private ensurePcToken(member: Member) {
    if (!member.characterId) return;
    const c = this.characters.get(member.characterId);
    if (!c) return;
    let t = this.scene.tokens.find((tk) => tk.characterId === c.id);
    if (!t) {
      const spot = freeSpotNear(this.scene, this.scene.start.x, this.scene.start.y);
      t = {
        id: `pc-${c.id.slice(0, 8)}`, kind: 'pc', name: c.name, x: spot.x, y: spot.y, size: 1,
        sprite: 'pc', characterId: c.id, ownerId: member.userId, hp: c.hp, maxHp: c.maxHp,
        ac: 0, hidden: false, dead: false, conditions: [],
      };
      this.scene.tokens.push(t);
      this.updateFogFromVision();
      void this.persistScene(this.scene);
    }
    t.ownerId = member.userId;
    t.name = c.name;
    t.hp = c.hp;
    t.maxHp = c.maxHp;
    this.touch();
  }

  private syncPcToken(c: CharacterSheet) {
    const t = this.scene.tokens.find((tk) => tk.characterId === c.id);
    if (t) { t.hp = c.hp; t.maxHp = c.maxHp; t.name = c.name; t.conditions = c.conditions.slice(0, 10); }
  }

  private updateFogFromVision() {
    const vis = partyVision(this.scene, this.partyViewers());
    let changed = false;
    for (let i = 0; i < vis.length; i++) {
      if (vis[i] && this.scene.fog[i] !== '1') { this.scene.fog = setChar(this.scene.fog, i, '1'); changed = true; }
    }
    if (changed) { this.sceneVersion++; void this.persistScene(this.scene); }
  }

  // ---------- iniciativa ----------
  private startInitiative(uid: string) {
    const entries: { id: string; name: string; init: number; tokenId?: string; characterId?: string; kind: 'pc' | 'monster' | 'npc' }[] = [];
    for (const t of this.scene.tokens) {
      if (t.dead || t.hidden) continue;
      if (t.kind === 'monster' || t.kind === 'npc') {
        const def = t.monsterId ? MONSTER_BY_ID[t.monsterId] : null;
        const bonus = def ? mod(def.abilities.des) : 0;
        const r = rollDice(`1d20${fmtMod(bonus)}`, (max) => crypto.randomInt(1, max + 1));
        if (r) {
          entries.push({ id: `tk:${t.id}`, name: t.name, init: r.total, tokenId: t.id, kind: t.kind });
          this.performRoll({ userId: uid, label: `Iniciativa: ${t.name}`, expr: `1d20${fmtMod(bonus)}`, kind: 'iniciativa', secret: true });
        }
      }
    }
    const pcTargets = [...this.members.values()].map((m) => m.characterId).filter((v): v is string => !!v);
    if (pcTargets.length) {
      this.checks.push({ id: newId().slice(0, 8), label: 'Rolem Iniciativa!', kind: 'iniciativa', key: 'iniciativa', dc: null, targets: pcTargets, adv: 'normal' });
    }
    for (const cid of pcTargets) {
      const c = this.characters.get(cid);
      if (c) entries.push({ id: `pc:${cid}`, name: c.name, init: -99, characterId: cid, kind: 'pc' });
    }
    this.st.initiative = { active: true, round: 1, turn: 0, entries: entries.sort((a, b) => b.init - a.init) };
    this.st.music = 'combate';
    const boss = this.scene.tokens.filter((t) => t.kind === 'monster' && !t.dead && !t.hidden).sort((a, b) => b.maxHp - a.maxHp)[0];
    if (boss?.monsterId) {
      const def = MONSTER_BY_ID[boss.monsterId];
      this.broadcast('banner', { title: boss.name, subtitle: def?.desc ?? '', sprite: def?.sprite ?? '' });
    }
    this.sysLog('⚔️ O combate começou! Rolem iniciativa.');
    this.touch();
  }

  private upsertInitiative(entry: { id: string; name: string; init: number; characterId?: string; tokenId?: string; kind: 'pc' | 'monster' | 'npc' }) {
    const e = this.st.initiative.entries.find((en) => en.id === entry.id);
    if (e) e.init = entry.init;
    else this.st.initiative.entries.push(entry);
    this.st.initiative.entries.sort((a, b) => b.init - a.init);
    this.touch();
  }

  private nextTurn(dir: 1 | -1) {
    const init = this.st.initiative;
    if (!init.active || !init.entries.length) return;
    const len = init.entries.length;
    for (let i = 0; i < len; i++) {
      init.turn = (init.turn + dir + len) % len;
      if (init.turn === 0 && dir === 1) init.round++;
      const cur = init.entries[init.turn];
      const tok = cur.tokenId ? this.scene.tokens.find((t) => t.id === cur.tokenId) : null;
      if (tok?.dead) continue;
      this.sysLog(`Turno de ${cur.name}.`);
      break;
    }
    this.touch();
  }

  // ---------- persistência ----------
  private async refreshMembers() {
    const rows = await DB.query<{ user_id: string; username: string; character_id: string | null }>(
      `SELECT m.user_id, u.username, m.character_id FROM campaign_members m JOIN users u ON u.id = m.user_id WHERE m.campaign_id = $1`,
      [this.campaign.id],
    );
    for (const m of rows) {
      const old = this.members.get(m.user_id);
      this.members.set(m.user_id, { userId: m.user_id, username: m.username, characterId: m.character_id });
      if (m.character_id && !this.characters.has(m.character_id)) {
        const cs = await DB.query<{ data: CharacterSheet }>('SELECT data FROM characters WHERE id = $1', [m.character_id]);
        if (cs[0]) this.characters.set(cs[0].data.id, sanitizeSheet(cs[0].data, { id: cs[0].data.id, ownerId: cs[0].data.ownerId }));
      }
      if (old?.characterId !== m.character_id) this.ensurePcToken(this.members.get(m.user_id)!);
    }
  }

  private selectScene(id: string) {
    const s = this.scenes.get(id);
    if (!s || s.id === this.scene.id) return;
    this.scene = s;
    this.st.sceneId = s.id;
    for (const m of this.members.values()) this.ensurePcToken(m);
    if (s.dynamicVision) this.updateFogFromVision();
    this.sceneVersion++;
    this.sysLog(`O Mestre mudou a cena para "${s.name}".`);
    this.lastSceneSent.clear();
    this.touch();
  }

  private persistChar(c: CharacterSheet) {
    DB.query('UPDATE characters SET data = $2, updated_at = now() WHERE id = $1', [c.id, JSON.stringify(c)]).catch(() => undefined);
  }

  private persistScene(s: Scene) {
    DB.query(
      `INSERT INTO scenes (id, campaign_id, data, updated_at) VALUES ($1, $2, $3, now())
       ON CONFLICT (id) DO UPDATE SET data = $3, updated_at = now()`,
      [s.id, this.campaign.id, JSON.stringify(s)],
    ).catch(() => undefined);
  }

  private async saveAll() {
    try {
      await DB.query('UPDATE campaigns SET state = $2, updated_at = now() WHERE id = $1', [this.campaign.id, JSON.stringify(this.st)]);
      await this.persistScene(this.scene);
    } catch (e) {
      console.error('[mesa] erro ao salvar:', e);
    }
  }
}

export function initRooms(db: Db) { DB = db; }
