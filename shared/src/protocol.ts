import type { CharacterSheet } from './character';
import type { Adv, RollResult } from './dice';
import { PROPS, computeFov, dist, hasLineOfSight, idx, inBounds, type Prop, type Scene, type ThemeId, type Tile, type Token } from './map';
import type { Ability, SkillId } from './rules';

export type Track = 'silencio' | 'exploracao' | 'combate' | 'taverna' | 'chefe' | 'misterio';
export const TRACKS: Record<Track, string> = {
  silencio: 'Silêncio', exploracao: 'Exploração', combate: 'Combate', taverna: 'Taverna', chefe: 'Chefão', misterio: 'Mistério',
};

export interface PlayerInfo { userId: string; username: string; online: boolean; characterId: string | null; color: string; isGm: boolean }
export interface InitEntry { id: string; name: string; init: number; tokenId?: string; characterId?: string; kind: 'pc' | 'monster' | 'npc' }
export interface InitiativeState { active: boolean; round: number; turn: number; entries: InitEntry[] }

export type RollKind = 'livre' | 'atributo' | 'pericia' | 'salvaguarda' | 'iniciativa' | 'ataque' | 'dano' | 'morte' | 'cura' | 'monstro' | 'magia';
export interface RollEvent {
  id: string;
  ts: number;
  userId: string;
  author: string;
  color: string;
  label: string;
  kind: RollKind;
  result: RollResult;
  secret: boolean;
  outcome?: 'acerto' | 'erro' | 'sucesso' | 'falha' | 'critico';
  dc?: number;
  targetName?: string;
  note?: string;
}

export interface LogEntry {
  id: string;
  ts: number;
  kind: 'chat' | 'roll' | 'system' | 'narration';
  author: string;
  color: string;
  text: string;
  roll?: RollEvent;
  secret?: boolean;
}

export interface CheckRequest {
  id: string;
  label: string;
  kind: 'pericia' | 'salvaguarda' | 'atributo' | 'iniciativa';
  key: string;
  dc: number | null;
  targets: string[];
  adv: Adv;
}

export interface TableSettings { lockMovement: boolean; autoDamage: boolean; showMonsterHp: boolean }

export interface TokenView extends Token { hpStatus?: string }

export interface TableView {
  campaignId: string;
  name: string;
  inviteCode: string;
  gmUserId: string;
  you: { userId: string; username: string; isGm: boolean; characterId: string | null };
  players: PlayerInfo[];
  characters: Record<string, CharacterSheet>;
  scenes: { id: string; name: string; theme: ThemeId }[];
  sceneId: string;
  tokens: TokenView[];
  initiative: InitiativeState;
  settings: TableSettings;
  music: Track;
  checks: CheckRequest[];
  /** máscara de visão do grupo ('0'/'1' por célula); vazio para o Mestre */
  vis: string;
}

export interface SceneView extends Omit<Scene, 'tokens'> { version: number }

// ---------- mensagens cliente -> servidor ----------
export type StructuredRoll =
  | { kind: 'atributo'; ability: Ability }
  | { kind: 'pericia'; skill: SkillId }
  | { kind: 'salvaguarda'; ability: Ability }
  | { kind: 'iniciativa' }
  | { kind: 'ataque'; attackId: string }
  | { kind: 'dano'; attackId: string; crit?: boolean; sneak?: boolean; hunter?: boolean }
  | { kind: 'magia'; spell: string; targetTokenId?: string }
  | { kind: 'morte' }
  | { kind: 'dadoVida' };

export interface ClientMessages {
  sync: Record<string, never>;
  chat: { text: string };
  roll: { expr: string; label?: string; adv?: Adv; secret?: boolean };
  sheetRoll: { characterId: string; roll: StructuredRoll; adv?: Adv; targetTokenId?: string; checkId?: string; secret?: boolean };
  monsterRoll: { tokenId: string; attackIdx: number; part: 'ataque' | 'dano'; adv?: Adv; targetTokenId?: string; crit?: boolean; secret?: boolean };
  sheetUpdate: { sheet: CharacterSheet };
  tokenMove: { id: string; x: number; y: number };
  ping: { x: number; y: number };
  gmGenerate: { name: string; theme: ThemeId; w: number; h: number; seed?: number };
  gmSelectScene: { id: string };
  gmDeleteScene: { id: string };
  gmRenameScene: { id: string; name: string };
  gmPaint: { cells: { x: number; y: number; t: Tile }[] };
  gmFog: { cells?: number[]; all?: boolean; room?: { x: number; y: number }; value: boolean };
  gmSceneSettings: { dynamicVision?: boolean; ambient?: number };
  gmSetStart: { x: number; y: number };
  gmTokenAdd: { kind: 'monster' | 'npc'; monsterId: string; x: number; y: number; hidden?: boolean; name?: string; count?: number };
  gmTokenUpdate: { id: string; patch: Partial<Pick<Token, 'name' | 'hp' | 'maxHp' | 'ac' | 'hidden' | 'dead' | 'conditions' | 'size'>> };
  gmTokenRemove: { id: string };
  gmTokenDamage: { id: string; amount: number };
  gmPropAdd: { kind: Prop['kind']; x: number; y: number };
  gmPropRemove: { x: number; y: number };
  gmInitStart: Record<string, never>;
  gmInitNext: { dir?: 1 | -1 };
  gmInitEnd: Record<string, never>;
  gmInitRemove: { id: string };
  gmInitSet: { id: string; init: number };
  gmNarrate: { text: string; title?: string };
  gmCheck: Omit<CheckRequest, 'id'>;
  gmMusic: { track: Track };
  gmSettings: Partial<TableSettings>;
  gmXp: { amount: number; characterIds: string[] };
  gmRest: { type: 'curto' | 'longo' };
  gmBanner: { tokenId: string };
  applyDamage: { tokenId: string; amount: number; heal?: boolean };
}

// ---------- mensagens servidor -> cliente ----------
export interface ServerMessages {
  view: TableView;
  scene: SceneView;
  log: LogEntry[];
  logAppend: LogEntry;
  roll: RollEvent;
  narrate: { text: string; title?: string };
  ping: { x: number; y: number; color: string; author: string };
  banner: { title: string; subtitle: string; sprite: string };
  toast: { text: string; tone: 'info' | 'erro' | 'sucesso' };
  sfx: { kind: 'porta' | 'nivel' | 'morte' | 'cura' | 'golpe' | 'critico' | 'falha' };
}

// ---------- visão compartilhada (servidor filtra, cliente renderiza) ----------
export const VISION_LONG = 24;
export function personalVision(darkvision: boolean, ambient: number): number {
  if (ambient >= 0.5) return VISION_LONG;
  return darkvision ? 12 : 7;
}

export function litMask(s: Pick<Scene, 'w' | 'h' | 'tiles' | 'props'>): Uint8Array {
  const lit = new Uint8Array(s.w * s.h);
  for (const p of s.props) {
    const l = PROPS[p.kind].light;
    if (!l) continue;
    const r = Math.ceil(l.r);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = p.x + dx, y = p.y + dy;
      if (!inBounds(s, x, y) || dx * dx + dy * dy > l.r * l.r) continue;
      if (hasLineOfSight(s, p.x, p.y, x, y)) lit[idx(s, x, y)] = 1;
    }
  }
  return lit;
}

export interface Viewer { x: number; y: number; darkvision: boolean }

/** Máscara do que o grupo enxerga agora (visão pessoal + áreas iluminadas em linha de visão). */
export function partyVision(s: Pick<Scene, 'w' | 'h' | 'tiles' | 'props' | 'ambient'>, viewers: Viewer[], lit?: Uint8Array): Uint8Array {
  const out = new Uint8Array(s.w * s.h);
  const L = lit ?? litMask(s);
  const tmp = new Uint8Array(s.w * s.h);
  for (const v of viewers) {
    tmp.fill(0);
    computeFov(s, v.x, v.y, VISION_LONG, tmp);
    const r = personalVision(v.darkvision, s.ambient);
    for (let i = 0; i < tmp.length; i++) {
      if (!tmp[i]) continue;
      const x = i % s.w, y = (i - x) / s.w;
      if (dist(x, y, v.x, v.y) <= r || L[i]) out[i] = 1;
    }
  }
  return out;
}
