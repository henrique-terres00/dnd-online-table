import type { Ability, WeaponDef } from './rules';

export interface ArmorDef { id: string; name: string; base: number; dexCap: number | null }

/** '' = armadura padrão da classe. */
export const ARMORS: ArmorDef[] = [
  { id: 'nenhuma', name: 'Sem Armadura', base: 10, dexCap: null },
  { id: 'acolchoada', name: 'Acolchoada', base: 11, dexCap: null },
  { id: 'couro', name: 'Couro', base: 11, dexCap: null },
  { id: 'couro-batido', name: 'Couro Batido', base: 12, dexCap: null },
  { id: 'brunea', name: 'Brunea', base: 14, dexCap: 2 },
  { id: 'cota-malha', name: 'Cota de Malha', base: 16, dexCap: 0 },
  { id: 'placas', name: 'Placas Completas', base: 18, dexCap: 0 },
];
export const ARMOR_BY_ID: Record<string, ArmorDef> = Object.fromEntries(ARMORS.map((a) => [a.id, a]));

export interface CatalogWeapon extends WeaponDef { id: string }

export const WEAPONS_CATALOG: CatalogWeapon[] = [
  { id: 'adaga', name: 'Adaga', dice: '1d4', ability: 'des', range: 4, damageType: 'perfurante' },
  { id: 'espada-curta', name: 'Espada Curta', dice: '1d6', ability: 'des', range: 1, damageType: 'perfurante' },
  { id: 'espada-longa', name: 'Espada Longa', dice: '1d8', ability: 'for', range: 1, damageType: 'cortante' },
  { id: 'espada-grande', name: 'Espada Grande', dice: '2d6', ability: 'for', range: 1, damageType: 'cortante' },
  { id: 'rapieira', name: 'Rapieira', dice: '1d8', ability: 'des', range: 1, damageType: 'perfurante' },
  { id: 'cimitarra', name: 'Cimitarra', dice: '1d6', ability: 'des', range: 1, damageType: 'cortante' },
  { id: 'maca', name: 'Maça', dice: '1d6', ability: 'for', range: 1, damageType: 'concussão' },
  { id: 'martelo-guerra', name: 'Martelo de Guerra', dice: '1d8', ability: 'for', range: 1, damageType: 'concussão' },
  { id: 'machado', name: 'Machado de Mão', dice: '1d6', ability: 'for', range: 4, damageType: 'cortante' },
  { id: 'machado-grande', name: 'Machado Grande', dice: '1d12', ability: 'for', range: 1, damageType: 'cortante' },
  { id: 'lanca', name: 'Lança', dice: '1d6', ability: 'for', range: 3, damageType: 'perfurante' },
  { id: 'cajado', name: 'Cajado', dice: '1d6', ability: 'for', range: 1, damageType: 'concussão' },
  { id: 'arco-curto', name: 'Arco Curto', dice: '1d6', ability: 'des', range: 16, damageType: 'perfurante' },
  { id: 'arco-longo', name: 'Arco Longo', dice: '1d8', ability: 'des', range: 30, damageType: 'perfurante' },
  { id: 'besta-leve', name: 'Besta Leve', dice: '1d8', ability: 'des', range: 16, damageType: 'perfurante' },
  { id: 'besta-pesada', name: 'Besta Pesada', dice: '1d10', ability: 'des', range: 20, damageType: 'perfurante' },
  { id: 'funda', name: 'Funda', dice: '1d4', ability: 'des', range: 9, damageType: 'concussão' },
];
export const WEAPON_BY_ID: Record<string, CatalogWeapon> = Object.fromEntries(WEAPONS_CATALOG.map((w) => [w.id, w]));

export interface SpellDef {
  name: string;
  level: number;
  desc: string;
  damage?: string;
  damageType?: string;
  heal?: string;
  save?: Ability;
}

export const SPELLS: Record<string, SpellDef> = {
  'Mísseis Mágicos': { name: 'Mísseis Mágicos', level: 1, desc: 'Três dardos de energia que nunca erram. 1d4+1 cada.', damage: '3d4+3', damageType: 'energia' },
  'Escudo Arcano': { name: 'Escudo Arcano', level: 1, desc: 'Reação: +5 de CA até o início do seu próximo turno.' },
  'Sono': { name: 'Sono', level: 1, desc: 'Adormece criaturas somando até 5d8 PV, das mais fracas às mais fortes.', damage: '5d8', damageType: 'controle' },
  'Mãos Flamejantes': { name: 'Mãos Flamejantes', level: 1, desc: 'Cone de fogo de 4,5 m. Salvaguarda de DES ou 3d6 de dano.', damage: '3d6', damageType: 'fogo', save: 'des' },
  'Passo Nebuloso': { name: 'Passo Nebuloso', level: 2, desc: 'Teleporte de até 9 m para um ponto visível.' },
  'Bola de Fogo': { name: 'Bola de Fogo', level: 3, desc: 'Explosão de 6 m de raio. Salvaguarda de DES ou 8d6 de dano.', damage: '8d6', damageType: 'fogo', save: 'des' },
  'Curar Ferimentos': { name: 'Curar Ferimentos', level: 1, desc: 'Toque: recupera 1d8 + mod. de conjuração de PV.', heal: '1d8' },
  'Palavra Curativa': { name: 'Palavra Curativa', level: 1, desc: 'Ação bônus à distância: recupera 1d4 + mod. de PV.', heal: '1d4' },
  'Bênção': { name: 'Bênção', level: 1, desc: 'Até 3 aliados somam +1d4 em ataques e salvaguardas por 1 min.' },
  'Escudo da Fé': { name: 'Escudo da Fé', level: 1, desc: 'Alvo ganha +2 de CA por até 10 minutos.' },
  'Arma Espiritual': { name: 'Arma Espiritual', level: 2, desc: 'Arma flutuante que ataca a cada turno: 1d8 + mod. de dano.', damage: '1d8', damageType: 'energia' },
  'Espíritos Guardiões': { name: 'Espíritos Guardiões', level: 3, desc: 'Aura de 4,5 m: inimigos sofrem 3d8 radiante por turno (SAB reduz à metade).', damage: '3d8', damageType: 'radiante', save: 'sab' },
  'Marca do Caçador': { name: 'Marca do Caçador', level: 1, desc: 'Marca um alvo: seus ataques contra ele causam +1d6 de dano.' },
  'Constrição': { name: 'Constrição', level: 1, desc: 'Vinhas prendem o alvo (FOR solta): 1d6 de dano por turno.', damage: '1d6', damageType: 'concussão', save: 'for' },
  'Passos Sem Pegadas': { name: 'Passos Sem Pegadas', level: 2, desc: 'Você e aliados próximos ganham +10 em Furtividade por 1 hora.' },
  'Destruição Colérica': { name: 'Destruição Colérica', level: 1, desc: 'Ao acertar um ataque: +2d6 de dano radiante no golpe.', damage: '2d6', damageType: 'radiante' },
  'Auxílio': { name: 'Auxílio', level: 2, desc: 'Até 3 aliados ganham +5 de PV máximo por 8 horas.' },
  'Riso Histérico': { name: 'Riso Histérico', level: 1, desc: 'Alvo cai gargalhando no chão (SAB resiste).', save: 'sab' },
  'Onda Trovejante': { name: 'Onda Trovejante', level: 1, desc: 'Cubo de 4,5 m empurra inimigos: 2d8 de dano (CON reduz à metade).', damage: '2d8', damageType: 'trovejante', save: 'con' },
  'Enfeitiçar Pessoa': { name: 'Enfeitiçar Pessoa', level: 1, desc: 'Humanoide fica encantado e te vê como amigo (SAB resiste).', save: 'sab' },
  'Invisibilidade': { name: 'Invisibilidade', level: 2, desc: 'Alvo fica invisível até atacar ou conjurar.' },
};
export const spellOf = (name: string): SpellDef | null => SPELLS[name] ?? null;
