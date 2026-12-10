import {
  ABILITIES, ALIGNMENTS, BACKGROUNDS, CLASSES, RACES, SKILLS, SKILL_IDS,
  mod, profBonus, spellSlotsFor,
  type Ability, type BackgroundId, type ClassId, type RaceId, type SkillId, type WeaponDef,
} from './rules';
import { ARMOR_BY_ID, CANTRIPS, SPELLS } from './equipment';

export const HAIR_STYLES = ['curto', 'longo', 'rabo', 'tranças', 'moicano', 'careca'] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];
export const MARKS = ['nenhuma', 'cicatriz', 'pintura', 'tatuagem'] as const;
export type Mark = (typeof MARKS)[number];

export interface Appearance {
  skin: string;
  hair: string;
  eyes: string;
  hairStyle: HairStyle;
  beard: boolean;
  mark: Mark;
}

export interface InventoryItem { id: string; name: string; qty: number; notes: string }
export interface CustomAttack { id: string; name: string; ability: Ability; dice: string; bonus: number; range: number; damageType: string }

export interface CharacterSheet {
  id: string;
  ownerId: string;
  name: string;
  race: RaceId;
  cls: ClassId;
  background: BackgroundId;
  alignment: string;
  level: number;
  xp: number;
  base: Record<Ability, number>;
  asi: Record<Ability, number>;
  skills: SkillId[];
  expertise: SkillId[];
  hp: number;
  maxHp: number;
  tempHp: number;
  hitDiceUsed: number;
  deathSaves: { s: number; f: number };
  acBonus: number;
  armor: string;
  shield: boolean;
  inventory: InventoryItem[];
  gold: number;
  featureUses: Record<string, number>;
  slotsUsed: number[];
  conditions: string[];
  customAttacks: CustomAttack[];
  spells: string[];
  cantrips: string[];
  appearance: Appearance;
  portrait: string;
  backstory: string;
  notes: string;
}

export const emptyAbilities = (v = 10): Record<Ability, number> => ({ for: v, des: v, con: v, int: v, sab: v, car: v });

export function score(c: CharacterSheet, ab: Ability): number {
  return Math.min(30, c.base[ab] + (RACES[c.race].bonus[ab] ?? 0) + (c.asi[ab] ?? 0));
}
export const abilityMod = (c: CharacterSheet, ab: Ability): number => mod(score(c, ab));
export const prof = (c: CharacterSheet): number => profBonus(c.level);

export function allSkillProfs(c: CharacterSheet): Set<SkillId> {
  const s = new Set<SkillId>(c.skills);
  BACKGROUNDS[c.background].skills.forEach((k) => s.add(k));
  RACES[c.race].skills?.forEach((k) => s.add(k));
  return s;
}

export function skillBonus(c: CharacterSheet, sk: SkillId): number {
  const profs = allSkillProfs(c);
  const p = profs.has(sk) ? prof(c) * (c.expertise.includes(sk) ? 2 : 1) : 0;
  return abilityMod(c, SKILLS[sk].ability) + p;
}
export function saveBonus(c: CharacterSheet, ab: Ability): number {
  return abilityMod(c, ab) + (CLASSES[c.cls].saves.includes(ab) ? prof(c) : 0);
}
export const initiativeBonus = (c: CharacterSheet): number => abilityMod(c, 'des');
export const passivePerception = (c: CharacterSheet): number => 10 + skillBonus(c, 'percepcao');
export const speedOf = (c: CharacterSheet): number => RACES[c.race].speed + (c.cls === 'barbaro' && c.level >= 5 ? 3 : 0);

export function armorClass(c: CharacterSheet): number {
  const dex = abilityMod(c, 'des');
  let ac: number;
  if (c.armor && c.armor !== 'classe') {
    const a = ARMOR_BY_ID[c.armor];
    ac = a ? a.base + (a.dexCap === null ? dex : Math.min(dex, a.dexCap)) : 10 + dex;
    if (c.shield) ac += 2;
  } else {
    const a = CLASSES[c.cls].armor;
    ac = a.base + (a.dexCap === null ? dex : Math.min(dex, a.dexCap));
    if (a.extra) ac += abilityMod(c, a.extra);
    if (a.shield) ac += 2;
    if (c.cls === 'guerreiro') ac += 1;
  }
  return ac + c.acBonus;
}

export function hitDieAvg(cls: ClassId): number {
  return CLASSES[cls].hitDie / 2 + 1;
}
export function computeMaxHp(c: Pick<CharacterSheet, 'cls' | 'race' | 'level'> & { conMod: number }): number {
  const hd = CLASSES[c.cls].hitDie;
  const perLevelExtra = c.race === 'anao' ? 1 : 0;
  let hp = hd + c.conMod + perLevelExtra;
  for (let l = 2; l <= c.level; l++) hp += Math.max(1, hitDieAvg(c.cls) + c.conMod + perLevelExtra);
  return Math.max(1, hp);
}

export interface AttackOption { id: string; name: string; toHit: number; damage: string; damageType: string; range: number; spell: boolean }

export function cantripDice(dice: string, level: number): string {
  const n = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;
  return dice.replace(/^1d/, `${n}d`);
}

export function attacksOf(c: CharacterSheet): AttackOption[] {
  const list: AttackOption[] = CLASSES[c.cls].weapons.map((w: WeaponDef, i) => {
    const m = abilityMod(c, w.ability);
    const rage = c.conditions.includes('Fúria') && !w.spell && w.ability === 'for' ? 2 : 0;
    const dice = w.spell ? cantripDice(w.dice, c.level) : w.dice;
    return {
      id: `w${i}`, name: w.name, toHit: prof(c) + m, damage: `${dice}${w.spell ? '' : fmt(m + rage)}`,
      damageType: w.damageType, range: w.range, spell: !!w.spell,
    };
  });
  for (const a of c.customAttacks) {
    const m = abilityMod(c, a.ability);
    list.push({ id: a.id, name: a.name, toHit: prof(c) + m + a.bonus, damage: `${a.dice}${fmt(m + a.bonus)}`, damageType: a.damageType, range: a.range, spell: false });
  }
  return list;
}

const fmt = (n: number): string => (n === 0 ? '' : n > 0 ? `+${n}` : `${n}`);

export function spellDC(c: CharacterSheet): number | null {
  const sc = CLASSES[c.cls].spellcasting;
  return sc ? 8 + prof(c) + abilityMod(c, sc) : null;
}
export function spellAttack(c: CharacterSheet): number | null {
  const sc = CLASSES[c.cls].spellcasting;
  return sc ? prof(c) + abilityMod(c, sc) : null;
}
export const slotsOf = (c: CharacterSheet): number[] => spellSlotsFor(c.cls, c.level);
export const sneakDice = (c: CharacterSheet): string | null => (c.cls === 'ladino' ? `${Math.ceil(c.level / 2)}d6` : null);
export const isLucky = (c: CharacterSheet): boolean => c.race === 'halfling';

export function featuresOf(c: CharacterSheet) {
  return CLASSES[c.cls].features.filter((f) => f.level <= c.level);
}

export function hpStatus(hp: number, max: number): string {
  if (hp <= 0) return 'Caído';
  const r = hp / Math.max(1, max);
  if (r >= 1) return 'Ileso';
  if (r > 0.6) return 'Arranhado';
  if (r > 0.3) return 'Ferido';
  if (r > 0.1) return 'Muito ferido';
  return 'À beira da morte';
}

// ---------- validação / saneamento (servidor nunca confia no cliente) ----------
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max: number, def = ''): string => (typeof v === 'string' ? v.slice(0, max) : def);
const int = (v: unknown, min: number, max: number, def: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : def;
  return Math.min(max, Math.max(min, n));
};
const color = (v: unknown, def: string): string => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : def);
const oneOf = <T extends string>(v: unknown, opts: readonly T[], def: T): T => (typeof v === 'string' && (opts as readonly string[]).includes(v) ? (v as T) : def);
const abilities = (v: unknown, min: number, max: number, def: number): Record<Ability, number> => {
  const o = isObj(v) ? v : {};
  const r = emptyAbilities(def);
  ABILITIES.forEach((a) => { r[a] = int(o[a], min, max, def); });
  return r;
};
const skillList = (v: unknown): SkillId[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is SkillId => typeof s === 'string' && (SKILL_IDS as string[]).includes(s)))] : []);
const shortId = (v: unknown, def: string): string => (typeof v === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(v) ? v : def);

export function sanitizeSheet(input: unknown, ids: { id: string; ownerId: string }): CharacterSheet {
  const o = isObj(input) ? input : {};
  const race = oneOf(o.race, Object.keys(RACES) as RaceId[], 'humano');
  const cls = oneOf(o.cls, Object.keys(CLASSES) as ClassId[], 'guerreiro');
  const ap = isObj(o.appearance) ? o.appearance : {};
  const ds = isObj(o.deathSaves) ? o.deathSaves : {};
  const level = int(o.level, 1, 20, 1);
  const sheet: CharacterSheet = {
    id: ids.id,
    ownerId: ids.ownerId,
    name: str(o.name, 40, 'Aventureiro').trim() || 'Aventureiro',
    race, cls,
    background: oneOf(o.background, Object.keys(BACKGROUNDS) as BackgroundId[], 'heroi'),
    alignment: oneOf(o.alignment, ALIGNMENTS, 'Neutro'),
    level,
    xp: int(o.xp, 0, 1_000_000, 0),
    base: abilities(o.base, 3, 20, 10),
    asi: abilities(o.asi, 0, 10, 0),
    skills: skillList(o.skills),
    expertise: skillList(o.expertise).slice(0, 4),
    hp: 0, maxHp: int(o.maxHp, 1, 999, 10), tempHp: int(o.tempHp, 0, 999, 0),
    hitDiceUsed: int(o.hitDiceUsed, 0, level, 0),
    deathSaves: { s: int(ds.s, 0, 3, 0), f: int(ds.f, 0, 3, 0) },
    acBonus: int(o.acBonus, -5, 10, 0),
    armor: typeof o.armor === 'string' && (o.armor === '' || o.armor in ARMOR_BY_ID) ? o.armor : '',
    shield: o.shield === true,
    inventory: Array.isArray(o.inventory)
      ? o.inventory.slice(0, 60).filter(isObj).map((it, i) => ({
        id: shortId(it.id, `it${i}`), name: str(it.name, 60, 'Item'), qty: int(it.qty, 0, 9999, 1), notes: str(it.notes, 200),
      }))
      : [],
    gold: int(o.gold, 0, 10_000_000, 0),
    featureUses: (() => {
      const r: Record<string, number> = {};
      if (isObj(o.featureUses)) Object.entries(o.featureUses).slice(0, 30).forEach(([k, v]) => { r[k.slice(0, 60)] = int(v, 0, 99, 0); });
      return r;
    })(),
    slotsUsed: Array.isArray(o.slotsUsed) ? o.slotsUsed.slice(0, 9).map((v) => int(v, 0, 9, 0)) : [],
    conditions: Array.isArray(o.conditions) ? [...new Set(o.conditions.filter((v): v is string => typeof v === 'string').map((v) => v.slice(0, 30)))].slice(0, 12) : [],
    spells: (() => {
      const known = CLASSES[cls].spells ?? [];
      if (!Array.isArray(o.spells)) return known;
      return [...new Set(o.spells.filter((s): s is string => typeof s === 'string' && known.includes(s) && s in SPELLS))].slice(0, 20);
    })(),
    cantrips: (() => {
      const max = CLASSES[cls].cantrips ?? 0;
      if (!Array.isArray(o.cantrips) || max <= 0) return [];
      return [...new Set(o.cantrips.filter((s): s is string => typeof s === 'string' && s in CANTRIPS))].slice(0, max);
    })(),
    customAttacks: Array.isArray(o.customAttacks)
      ? o.customAttacks.slice(0, 10).filter(isObj).map((a, i) => ({
        id: shortId(a.id, `ca${i}`), name: str(a.name, 40, 'Ataque'), ability: oneOf(a.ability, ABILITIES, 'for'),
        dice: typeof a.dice === 'string' && /^\d{1,2}d\d{1,3}$/.test(a.dice) ? a.dice : '1d6',
        bonus: int(a.bonus, -5, 10, 0), range: int(a.range, 1, 60, 1), damageType: str(a.damageType, 20, 'cortante'),
      }))
      : [],
    appearance: {
      skin: color(ap.skin, RACES[race].skinTones[0]),
      hair: color(ap.hair, '#3b2a1a'),
      eyes: color(ap.eyes, '#3a6ea5'),
      hairStyle: oneOf(ap.hairStyle, HAIR_STYLES, 'curto'),
      beard: ap.beard === true,
      mark: oneOf(ap.mark, MARKS, 'nenhuma'),
    },
    portrait: typeof o.portrait === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(o.portrait) && o.portrait.length <= 400_000 ? o.portrait : '',
    backstory: str(o.backstory, 2000),
    notes: str(o.notes, 4000),
  };
  sheet.hp = int(o.hp, 0, sheet.maxHp, sheet.maxHp);
  return sheet;
}

export function validateNewSheet(s: CharacterSheet): string | null {
  const total = ABILITIES.reduce((a, k) => a + s.base[k], 0);
  if (total > 6 * 18) return 'Atributos inválidos.';
  const cls = CLASSES[s.cls];
  const chosen = s.skills.filter((k) => cls.skillChoices.includes(k));
  if (chosen.length > cls.skillCount) return `Escolha no máximo ${cls.skillCount} perícias de classe.`;
  return null;
}

export function newCharacterDefaults(cls: ClassId, race: RaceId): Omit<CharacterSheet, 'id' | 'ownerId'> {
  const base = { ...CLASSES[cls].suggested };
  const draft = {
    name: '', race, cls, background: 'heroi' as BackgroundId, alignment: 'Neutro e Bom', level: 1, xp: 0, base,
    asi: emptyAbilities(0), skills: [] as SkillId[], expertise: [] as SkillId[], hp: 10, maxHp: 10, tempHp: 0, hitDiceUsed: 0,
    deathSaves: { s: 0, f: 0 }, acBonus: 0, armor: '', shield: false, inventory: [] as InventoryItem[], gold: 15, featureUses: {}, slotsUsed: [], conditions: [],
    customAttacks: [] as CustomAttack[], spells: CLASSES[cls].spells ?? [], cantrips: [] as string[],
    appearance: { skin: RACES[race].skinTones[0], hair: '#3b2a1a', eyes: '#3a6ea5', hairStyle: 'curto' as HairStyle, beard: false, mark: 'nenhuma' as Mark },
    portrait: '',
    backstory: '', notes: '',
  };
  return draft;
}

export const STARTING_GEAR: Record<ClassId, string[]> = {
  guerreiro: ['Cota de Malha', 'Escudo', 'Espada Longa', 'Besta Leve + 20 virotes', 'Pacote de Aventureiro'],
  mago: ['Grimório', 'Cajado Arcano', 'Bolsa de Componentes', 'Pacote de Estudioso'],
  ladino: ['Armadura de Couro', 'Rapieira', 'Arco Curto + 20 flechas', 'Ferramentas de Ladrão', 'Pacote de Assaltante'],
  clerigo: ['Brunea', 'Escudo', 'Maça', 'Símbolo Sagrado', 'Pacote de Sacerdote'],
  barbaro: ['Machado Grande', '2 Machadinhas', 'Pacote de Explorador'],
  patrulheiro: ['Couro Batido', 'Arco Longo + 20 flechas', 'Duas Espadas Curtas', 'Pacote de Explorador'],
  paladino: ['Cota de Malha', 'Escudo', 'Espada Longa', '5 Azagaias', 'Símbolo Sagrado'],
  bardo: ['Armadura de Couro', 'Rapieira', 'Alaúde', 'Pacote de Artista'],
};
