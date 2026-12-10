export type Ability = 'for' | 'des' | 'con' | 'int' | 'sab' | 'car';
export const ABILITIES: Ability[] = ['for', 'des', 'con', 'int', 'sab', 'car'];
export const ABILITY_NAMES: Record<Ability, string> = {
  for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma',
};
export const ABILITY_SHORT: Record<Ability, string> = {
  for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR',
};

export type SkillId =
  | 'acrobacia' | 'adestrar' | 'arcanismo' | 'atletismo' | 'atuacao' | 'enganacao' | 'furtividade' | 'historia'
  | 'intimidacao' | 'intuicao' | 'investigacao' | 'medicina' | 'natureza' | 'percepcao' | 'persuasao'
  | 'prestidigitacao' | 'religiao' | 'sobrevivencia';

export const SKILLS: Record<SkillId, { name: string; ability: Ability }> = {
  acrobacia: { name: 'Acrobacia', ability: 'des' },
  adestrar: { name: 'Adestrar Animais', ability: 'sab' },
  arcanismo: { name: 'Arcanismo', ability: 'int' },
  atletismo: { name: 'Atletismo', ability: 'for' },
  atuacao: { name: 'Atuação', ability: 'car' },
  enganacao: { name: 'Enganação', ability: 'car' },
  furtividade: { name: 'Furtividade', ability: 'des' },
  historia: { name: 'História', ability: 'int' },
  intimidacao: { name: 'Intimidação', ability: 'car' },
  intuicao: { name: 'Intuição', ability: 'sab' },
  investigacao: { name: 'Investigação', ability: 'int' },
  medicina: { name: 'Medicina', ability: 'sab' },
  natureza: { name: 'Natureza', ability: 'int' },
  percepcao: { name: 'Percepção', ability: 'sab' },
  persuasao: { name: 'Persuasão', ability: 'car' },
  prestidigitacao: { name: 'Prestidigitação', ability: 'des' },
  religiao: { name: 'Religião', ability: 'int' },
  sobrevivencia: { name: 'Sobrevivência', ability: 'sab' },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

export type RaceId = 'humano' | 'elfo' | 'anao' | 'halfling' | 'meioorc' | 'draconato' | 'tiefling' | 'gnomo';
export interface Race {
  id: RaceId;
  name: string;
  desc: string;
  bonus: Partial<Record<Ability, number>>;
  speed: number;
  darkvision: boolean;
  traits: string[];
  skills?: SkillId[];
  skinTones: string[];
  names: string[];
}

export const RACES: Record<RaceId, Race> = {
  humano: {
    id: 'humano', name: 'Humano', desc: 'Versáteis e ambiciosos, os humanos se espalham por todos os cantos do mundo.',
    bonus: { for: 1, des: 1, con: 1, int: 1, sab: 1, car: 1 }, speed: 9, darkvision: false,
    traits: ['Versatilidade: +1 em todos os atributos'],
    skinTones: ['#f1c9a5', '#e0ac7e', '#c68642', '#8d5524', '#5c3a1e'],
    names: ['Aldric', 'Brienne', 'Cedric', 'Helena', 'Rowan', 'Marcus', 'Isolde', 'Tomas', 'Lyra', 'Gareth'],
  },
  elfo: {
    id: 'elfo', name: 'Elfo', desc: 'Graciosos e longevos, guardiões de magias antigas e florestas eternas.',
    bonus: { des: 2, int: 1 }, speed: 9, darkvision: true,
    traits: ['Visão no Escuro (18 m)', 'Sentidos Aguçados: proficiência em Percepção', 'Ancestralidade Feérica'],
    skills: ['percepcao'],
    skinTones: ['#f5dcc4', '#e8c39e', '#c9a27e', '#a7c4b5', '#8a7fa8'],
    names: ['Aelar', 'Thalia', 'Elrohir', 'Sylvara', 'Faelyn', 'Ilyndra', 'Erevan', 'Naivara', 'Varis', 'Lia'],
  },
  anao: {
    id: 'anao', name: 'Anão', desc: 'Robustos filhos da montanha, mestres da forja e do machado.',
    bonus: { con: 2, sab: 1 }, speed: 7.5, darkvision: true,
    traits: ['Visão no Escuro (18 m)', 'Resiliência Anã', 'Robustez Anã: +1 PV por nível'],
    skinTones: ['#e8b996', '#d49a6a', '#b57a4f', '#8a5a3b', '#6b4a3a'],
    names: ['Thorin', 'Dagna', 'Bruenor', 'Helga', 'Gimrek', 'Vistra', 'Baern', 'Eldeth', 'Rurik', 'Torbera'],
  },
  halfling: {
    id: 'halfling', name: 'Halfling', desc: 'Pequenos, corajosos e incrivelmente sortudos.',
    bonus: { des: 2, car: 1 }, speed: 7.5, darkvision: false,
    traits: ['Sortudo: rerrola 1 natural no d20', 'Bravura', 'Agilidade Halfling'],
    skinTones: ['#f3cfaf', '#e2b48c', '#c99467', '#9c6b43', '#6e4a2e'],
    names: ['Milo', 'Rosie', 'Perrin', 'Lidda', 'Cade', 'Merla', 'Eldon', 'Verna', 'Finnan', 'Kithri'],
  },
  meioorc: {
    id: 'meioorc', name: 'Meio-Orc', desc: 'Força bruta temperada por determinação implacável.',
    bonus: { for: 2, con: 1 }, speed: 9, darkvision: true,
    traits: ['Visão no Escuro (18 m)', 'Resistência Implacável: cai a 1 PV em vez de 0 (1/descanso longo)', 'Ataques Selvagens', 'Ameaçador: proficiência em Intimidação'],
    skills: ['intimidacao'],
    skinTones: ['#9aae7a', '#7f9a62', '#6b8455', '#8c9a8a', '#a49478'],
    names: ['Grommash', 'Shura', 'Dench', 'Yevelda', 'Krusk', 'Ovak', 'Holg', 'Baggi', 'Thokk', 'Emen'],
  },
  draconato: {
    id: 'draconato', name: 'Draconato', desc: 'Descendentes orgulhosos dos dragões, com fogo no sangue.',
    bonus: { for: 2, car: 1 }, speed: 9, darkvision: false,
    traits: ['Arma de Sopro (2d6, CD 8+CON+prof)', 'Resistência a Dano (fogo)', 'Ancestral Dracônico'],
    skinTones: ['#b8442f', '#c8883a', '#3a6fb8', '#3f8a4a', '#d4b03a'],
    names: ['Arjhan', 'Sora', 'Balasar', 'Kava', 'Donaar', 'Biri', 'Kriv', 'Mishann', 'Medrash', 'Daar'],
  },
  tiefling: {
    id: 'tiefling', name: 'Tiefling', desc: 'Marcados por uma herança infernal, carregam olhares de desconfiança.',
    bonus: { car: 2, int: 1 }, speed: 9, darkvision: true,
    traits: ['Visão no Escuro (18 m)', 'Resistência Infernal (fogo)', 'Legado Infernal: Taumaturgia'],
    skinTones: ['#b84a4a', '#8e3a5e', '#6a4a8e', '#c26b5a', '#4a5a8e'],
    names: ['Akmenos', 'Nemeia', 'Damakos', 'Orianna', 'Mordai', 'Kallista', 'Skamos', 'Rieta', 'Leucis', 'Bryseis'],
  },
  gnomo: {
    id: 'gnomo', name: 'Gnomo', desc: 'Inventores curiosos com uma faísca de magia natural.',
    bonus: { int: 2, des: 1 }, speed: 7.5, darkvision: true,
    traits: ['Visão no Escuro (18 m)', 'Esperteza Gnômica: vantagem em salvaguardas de INT/SAB/CAR'],
    skinTones: ['#f3d2b5', '#e5b993', '#cf9b70', '#a87650', '#7a5640'],
    names: ['Boddynock', 'Nissa', 'Fonkin', 'Bimpnottin', 'Zook', 'Carlin', 'Orryn', 'Ellyjobell', 'Wrenn', 'Roondar'],
  },
};
export const RACE_IDS = Object.keys(RACES) as RaceId[];

export type ClassId = 'guerreiro' | 'mago' | 'ladino' | 'clerigo' | 'barbaro' | 'patrulheiro' | 'paladino' | 'bardo';

export interface WeaponDef {
  name: string;
  dice: string;
  ability: Ability;
  range: number;
  damageType: string;
  spell?: boolean;
}

export interface ClassFeature { name: string; desc: string; level: number; uses?: number; recharge?: 'curto' | 'longo' }

export interface ClassDef {
  id: ClassId;
  name: string;
  desc: string;
  hitDie: number;
  primary: Ability[];
  saves: Ability[];
  skillChoices: SkillId[];
  skillCount: number;
  armor: { name: string; base: number; dexCap: number | null; shield: boolean; extra?: Ability };
  weapons: WeaponDef[];
  features: ClassFeature[];
  spellcasting?: Ability;
  spells?: string[];
  cantrips?: number;
  color: string;
  emblem: 'espada' | 'estrela' | 'adaga' | 'sol' | 'machado' | 'arco' | 'escudo' | 'lira';
  suggested: Record<Ability, number>;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  guerreiro: {
    id: 'guerreiro', name: 'Guerreiro', desc: 'Mestre das armas e armaduras, linha de frente de qualquer grupo.',
    hitDie: 10, primary: ['for', 'con'], saves: ['for', 'con'],
    skillChoices: ['acrobacia', 'adestrar', 'atletismo', 'historia', 'intuicao', 'intimidacao', 'percepcao', 'sobrevivencia'], skillCount: 2,
    armor: { name: 'Cota de Malha + Escudo', base: 16, dexCap: 0, shield: true },
    weapons: [
      { name: 'Espada Longa', dice: '1d8', ability: 'for', range: 1, damageType: 'cortante' },
      { name: 'Besta Leve', dice: '1d8', ability: 'des', range: 16, damageType: 'perfurante' },
    ],
    features: [
      { name: 'Retomar o Fôlego', desc: 'Ação bônus: recupera 1d10 + nível PV.', level: 1, uses: 1, recharge: 'curto' },
      { name: 'Estilo de Luta: Defesa', desc: '+1 na CA usando armadura.', level: 1 },
      { name: 'Surto de Ação', desc: 'Realiza uma ação adicional no turno.', level: 2, uses: 1, recharge: 'curto' },
      { name: 'Ataque Extra', desc: 'Ataca duas vezes com a ação Atacar.', level: 5 },
    ],
    color: '#8d99a8', emblem: 'espada',
    suggested: { for: 15, des: 12, con: 14, int: 8, sab: 13, car: 10 },
  },
  mago: {
    id: 'mago', name: 'Mago', desc: 'Estudioso das artes arcanas, dobra a realidade com fórmulas e palavras de poder.',
    hitDie: 6, primary: ['int'], saves: ['int', 'sab'],
    skillChoices: ['arcanismo', 'historia', 'intuicao', 'investigacao', 'medicina', 'religiao'], skillCount: 2,
    armor: { name: 'Armadura Arcana', base: 13, dexCap: null, shield: false },
    weapons: [
      { name: 'Raio de Fogo', dice: '1d10', ability: 'int', range: 24, damageType: 'fogo', spell: true },
      { name: 'Cajado', dice: '1d6', ability: 'for', range: 1, damageType: 'concussão' },
    ],
    features: [
      { name: 'Conjuração Arcana', desc: 'Prepara magias do grimório usando Inteligência.', level: 1 },
      { name: 'Recuperação Arcana', desc: 'Recupera espaços de magia em um descanso curto.', level: 1, uses: 1, recharge: 'longo' },
    ],
    spellcasting: 'int',
    spells: ['Mísseis Mágicos', 'Escudo Arcano', 'Sono', 'Mãos Flamejantes', 'Passo Nebuloso', 'Bola de Fogo'],
    cantrips: 3,
    color: '#5b4bb8', emblem: 'estrela',
    suggested: { for: 8, des: 14, con: 13, int: 15, sab: 12, car: 10 },
  },
  ladino: {
    id: 'ladino', name: 'Ladino', desc: 'Furtivo e preciso, ataca das sombras e abre qualquer fechadura.',
    hitDie: 8, primary: ['des'], saves: ['des', 'int'],
    skillChoices: ['acrobacia', 'atletismo', 'atuacao', 'enganacao', 'furtividade', 'intimidacao', 'intuicao', 'investigacao', 'percepcao', 'persuasao', 'prestidigitacao'], skillCount: 4,
    armor: { name: 'Armadura de Couro', base: 11, dexCap: null, shield: false },
    weapons: [
      { name: 'Rapieira', dice: '1d8', ability: 'des', range: 1, damageType: 'perfurante' },
      { name: 'Arco Curto', dice: '1d6', ability: 'des', range: 16, damageType: 'perfurante' },
    ],
    features: [
      { name: 'Ataque Furtivo', desc: 'Dano extra (1d6 a cada 2 níveis) com vantagem ou aliado adjacente ao alvo.', level: 1 },
      { name: 'Especialização', desc: 'Dobra a proficiência em duas perícias.', level: 1 },
      { name: 'Ação Ardilosa', desc: 'Disparar, Desengajar ou Esconder como ação bônus.', level: 2 },
      { name: 'Esquiva Sobrenatural', desc: 'Reação: reduz à metade o dano de um ataque.', level: 5 },
    ],
    color: '#3d4a3a', emblem: 'adaga',
    suggested: { for: 8, des: 15, con: 13, int: 12, sab: 10, car: 14 },
  },
  clerigo: {
    id: 'clerigo', name: 'Clérigo', desc: 'Canal do poder divino, cura aliados e castiga os profanos.',
    hitDie: 8, primary: ['sab'], saves: ['sab', 'car'],
    skillChoices: ['historia', 'intuicao', 'medicina', 'persuasao', 'religiao'], skillCount: 2,
    armor: { name: 'Brunea + Escudo', base: 14, dexCap: 2, shield: true },
    weapons: [
      { name: 'Maça', dice: '1d6', ability: 'for', range: 1, damageType: 'concussão' },
      { name: 'Chama Sagrada', dice: '1d8', ability: 'sab', range: 12, damageType: 'radiante', spell: true },
    ],
    features: [
      { name: 'Conjuração Divina', desc: 'Prepara magias usando Sabedoria.', level: 1 },
      { name: 'Canalizar Divindade: Expulsar Mortos-Vivos', desc: 'Mortos-vivos a 9 m fazem salvaguarda de SAB ou fogem.', level: 2, uses: 1, recharge: 'curto' },
    ],
    spellcasting: 'sab',
    spells: ['Curar Ferimentos', 'Palavra Curativa', 'Bênção', 'Escudo da Fé', 'Arma Espiritual', 'Espíritos Guardiões'],
    cantrips: 3,
    color: '#c9a640', emblem: 'sol',
    suggested: { for: 13, des: 10, con: 14, int: 8, sab: 15, car: 12 },
  },
  barbaro: {
    id: 'barbaro', name: 'Bárbaro', desc: 'Guerreiro feroz movido por uma fúria primordial.',
    hitDie: 12, primary: ['for', 'con'], saves: ['for', 'con'],
    skillChoices: ['adestrar', 'atletismo', 'intimidacao', 'natureza', 'percepcao', 'sobrevivencia'], skillCount: 2,
    armor: { name: 'Defesa sem Armadura', base: 10, dexCap: null, shield: false, extra: 'con' },
    weapons: [
      { name: 'Machado Grande', dice: '1d12', ability: 'for', range: 1, damageType: 'cortante' },
      { name: 'Machadinha (arremesso)', dice: '1d6', ability: 'for', range: 4, damageType: 'cortante' },
    ],
    features: [
      { name: 'Fúria', desc: 'Ação bônus: +2 de dano, vantagem em FOR e resistência a dano físico.', level: 1, uses: 2, recharge: 'longo' },
      { name: 'Ataque Descuidado', desc: 'Vantagem nos ataques, mas inimigos também têm vantagem contra você.', level: 2 },
      { name: 'Ataque Extra', desc: 'Ataca duas vezes com a ação Atacar.', level: 5 },
    ],
    color: '#9b3b2a', emblem: 'machado',
    suggested: { for: 15, des: 13, con: 14, int: 8, sab: 12, car: 10 },
  },
  patrulheiro: {
    id: 'patrulheiro', name: 'Patrulheiro', desc: 'Caçador dos ermos, letal com o arco e conhecedor da natureza.',
    hitDie: 10, primary: ['des', 'sab'], saves: ['for', 'des'],
    skillChoices: ['adestrar', 'atletismo', 'intuicao', 'investigacao', 'natureza', 'percepcao', 'furtividade', 'sobrevivencia'], skillCount: 3,
    armor: { name: 'Couro Batido', base: 12, dexCap: null, shield: false },
    weapons: [
      { name: 'Arco Longo', dice: '1d8', ability: 'des', range: 30, damageType: 'perfurante' },
      { name: 'Espadas Curtas', dice: '1d6', ability: 'des', range: 1, damageType: 'perfurante' },
    ],
    features: [
      { name: 'Inimigo Favorito', desc: 'Vantagem para rastrear e lembrar informações sobre um tipo de inimigo.', level: 1 },
      { name: 'Marca do Caçador', desc: 'Ação bônus: +1d6 de dano no alvo marcado.', level: 2, uses: 2, recharge: 'longo' },
      { name: 'Ataque Extra', desc: 'Ataca duas vezes com a ação Atacar.', level: 5 },
    ],
    spellcasting: 'sab',
    spells: ['Marca do Caçador', 'Curar Ferimentos', 'Constrição', 'Passos Sem Pegadas'],
    color: '#3f7a3a', emblem: 'arco',
    suggested: { for: 12, des: 15, con: 13, int: 8, sab: 14, car: 10 },
  },
  paladino: {
    id: 'paladino', name: 'Paladino', desc: 'Guerreiro sagrado unido por um juramento inquebrável.',
    hitDie: 10, primary: ['for', 'car'], saves: ['sab', 'car'],
    skillChoices: ['atletismo', 'intuicao', 'intimidacao', 'medicina', 'persuasao', 'religiao'], skillCount: 2,
    armor: { name: 'Cota de Malha + Escudo', base: 16, dexCap: 0, shield: true },
    weapons: [
      { name: 'Espada Longa', dice: '1d8', ability: 'for', range: 1, damageType: 'cortante' },
      { name: 'Azagaia', dice: '1d6', ability: 'for', range: 6, damageType: 'perfurante' },
    ],
    features: [
      { name: 'Sentido Divino', desc: 'Detecta celestiais, corruptores e mortos-vivos.', level: 1, uses: 3, recharge: 'longo' },
      { name: 'Cura pelas Mãos', desc: 'Reserva de 5 × nível PV para curar com o toque.', level: 1 },
      { name: 'Golpe Divino', desc: 'Gasta espaço de magia: +2d8 radiante no acerto.', level: 2 },
      { name: 'Ataque Extra', desc: 'Ataca duas vezes com a ação Atacar.', level: 5 },
    ],
    spellcasting: 'car',
    spells: ['Bênção', 'Escudo da Fé', 'Destruição Colérica', 'Auxílio'],
    color: '#d8c27a', emblem: 'escudo',
    suggested: { for: 15, des: 10, con: 13, int: 8, sab: 12, car: 14 },
  },
  bardo: {
    id: 'bardo', name: 'Bardo', desc: 'Artista inspirador cuja música tece magia.',
    hitDie: 8, primary: ['car'], saves: ['des', 'car'],
    skillChoices: SKILL_IDS, skillCount: 3,
    armor: { name: 'Armadura de Couro', base: 11, dexCap: null, shield: false },
    weapons: [
      { name: 'Rapieira', dice: '1d8', ability: 'des', range: 1, damageType: 'perfurante' },
      { name: 'Zombaria Viciosa', dice: '1d4', ability: 'car', range: 12, damageType: 'psíquico', spell: true },
    ],
    features: [
      { name: 'Inspiração de Bardo', desc: 'Ação bônus: aliado ganha 1d6 para somar a um teste.', level: 1, uses: 3, recharge: 'longo' },
      { name: 'Canção de Descanso', desc: 'Aliados recuperam +1d6 PV no descanso curto.', level: 2 },
    ],
    spellcasting: 'car',
    spells: ['Palavra Curativa', 'Riso Histérico', 'Onda Trovejante', 'Enfeitiçar Pessoa', 'Invisibilidade'],
    cantrips: 2,
    color: '#a14a8a', emblem: 'lira',
    suggested: { for: 8, des: 14, con: 13, int: 10, sab: 12, car: 15 },
  },
};
export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

export type BackgroundId = 'acolito' | 'criminoso' | 'soldado' | 'sabio' | 'forasteiro' | 'nobre' | 'artista' | 'heroi';
export const BACKGROUNDS: Record<BackgroundId, { name: string; skills: SkillId[]; desc: string }> = {
  acolito: { name: 'Acólito', skills: ['intuicao', 'religiao'], desc: 'Serviu em um templo, intermediando o sagrado e o mortal.' },
  criminoso: { name: 'Criminoso', skills: ['enganacao', 'furtividade'], desc: 'Viveu à margem da lei, com contatos no submundo.' },
  soldado: { name: 'Soldado', skills: ['atletismo', 'intimidacao'], desc: 'Lutou em guerras e conhece a disciplina militar.' },
  sabio: { name: 'Sábio', skills: ['arcanismo', 'historia'], desc: 'Passou anos debruçado sobre tomos e manuscritos.' },
  forasteiro: { name: 'Forasteiro', skills: ['atletismo', 'sobrevivencia'], desc: 'Cresceu nos ermos, longe da civilização.' },
  nobre: { name: 'Nobre', skills: ['historia', 'persuasao'], desc: 'Nascido em berço de ouro, entende de poder e etiqueta.' },
  artista: { name: 'Artista', skills: ['acrobacia', 'atuacao'], desc: 'Vive para o palco e o aplauso da multidão.' },
  heroi: { name: 'Herói do Povo', skills: ['adestrar', 'sobrevivencia'], desc: 'De origem humilde, destinado a algo maior.' },
};
export const BACKGROUND_IDS = Object.keys(BACKGROUNDS) as BackgroundId[];

export const ALIGNMENTS = [
  'Leal e Bom', 'Neutro e Bom', 'Caótico e Bom',
  'Leal e Neutro', 'Neutro', 'Caótico e Neutro',
  'Leal e Mau', 'Neutro e Mau', 'Caótico e Mau',
];

export const XP_TABLE = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
export const MAX_LEVEL = 20;
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const mod = (score: number): number => Math.floor((score - 10) / 2);
export const fmtMod = (n: number): string => (n >= 0 ? `+${n}` : `${n}`);
export const profBonus = (level: number): number => 2 + Math.floor((Math.max(1, level) - 1) / 4);
export const levelForXp = (xp: number): number => {
  let lvl = 1;
  for (let i = 0; i < XP_TABLE.length; i++) if (xp >= XP_TABLE[i]) lvl = i + 1;
  return Math.min(lvl, MAX_LEVEL);
};

const SPELL_SLOTS_FULL: number[][] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
export function spellSlotsFor(cls: ClassId, level: number): number[] {
  const def = CLASSES[cls];
  if (!def.spellcasting) return [];
  const lvl = Math.min(Math.max(level, 1), 20);
  if (cls === 'patrulheiro' || cls === 'paladino') {
    if (lvl < 2) return [];
    return SPELL_SLOTS_FULL[Math.ceil(lvl / 2) - 1].slice(0, 5);
  }
  return SPELL_SLOTS_FULL[lvl - 1];
}
