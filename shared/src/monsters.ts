import type { Ability } from './rules';

export interface MonsterAttack { name: string; toHit: number; damage: string; damageType: string; range: number; save?: { ability: Ability; dc: number } }
export interface MonsterDef {
  id: string;
  name: string;
  type: string;
  cr: string;
  xp: number;
  ac: number;
  hp: string;
  speed: number;
  abilities: Record<Ability, number>;
  attacks: MonsterAttack[];
  traits: string[];
  sprite: string;
  size: number;
  desc: string;
}

const ab = (f: number, d: number, c: number, i: number, s: number, ch: number): Record<Ability, number> => ({ for: f, des: d, con: c, int: i, sab: s, car: ch });

export const MONSTERS: MonsterDef[] = [
  { id: 'rato', name: 'Rato Gigante', type: 'Fera', cr: '1/8', xp: 25, ac: 12, hp: '2d6', speed: 9, abilities: ab(7, 15, 11, 2, 10, 4),
    attacks: [{ name: 'Mordida', toHit: 4, damage: '1d4+2', damageType: 'perfurante', range: 1 }], traits: ['Faro Aguçado', 'Táticas de Matilha'], sprite: 'rato', size: 1, desc: 'Um roedor do tamanho de um cão, de olhos vermelhos e dentes amarelados.' },
  { id: 'lobo', name: 'Lobo', type: 'Fera', cr: '1/4', xp: 50, ac: 13, hp: '2d8+2', speed: 12, abilities: ab(12, 15, 12, 3, 12, 6),
    attacks: [{ name: 'Mordida', toHit: 4, damage: '2d4+2', damageType: 'perfurante', range: 1, save: { ability: 'for', dc: 11 } }], traits: ['Táticas de Matilha', 'Audição e Faro Aguçados'], sprite: 'lobo', size: 1, desc: 'Olhos amarelos brilham na escuridão. O uivo ecoa pelas pedras.' },
  { id: 'kobold', name: 'Kobold', type: 'Humanoide', cr: '1/8', xp: 25, ac: 12, hp: '2d6-2', speed: 9, abilities: ab(7, 15, 9, 8, 7, 8),
    attacks: [{ name: 'Adaga', toHit: 4, damage: '1d4+2', damageType: 'perfurante', range: 1 }, { name: 'Funda', toHit: 4, damage: '1d4+2', damageType: 'concussão', range: 12 }], traits: ['Táticas de Matilha', 'Sensibilidade à Luz Solar'], sprite: 'kobold', size: 0.9, desc: 'Pequeno réptil covarde que adora armadilhas e venera dragões.' },
  { id: 'goblin', name: 'Goblin', type: 'Humanoide', cr: '1/4', xp: 50, ac: 15, hp: '2d6', speed: 9, abilities: ab(8, 14, 10, 10, 8, 8),
    attacks: [{ name: 'Cimitarra', toHit: 4, damage: '1d6+2', damageType: 'cortante', range: 1 }, { name: 'Arco Curto', toHit: 4, damage: '1d6+2', damageType: 'perfurante', range: 16 }], traits: ['Fuga Ágil: Desengajar ou Esconder como ação bônus'], sprite: 'goblin', size: 0.9, desc: 'Criatura maliciosa de pele verde e orelhas pontudas, sempre em bando.' },
  { id: 'goblin_arqueiro', name: 'Goblin Arqueiro', type: 'Humanoide', cr: '1/4', xp: 50, ac: 13, hp: '2d6', speed: 9, abilities: ab(8, 16, 10, 10, 8, 8),
    attacks: [{ name: 'Arco Curto', toHit: 5, damage: '1d6+3', damageType: 'perfurante', range: 16 }, { name: 'Adaga', toHit: 5, damage: '1d4+3', damageType: 'perfurante', range: 1 }], traits: ['Fuga Ágil'], sprite: 'goblin_arqueiro', size: 0.9, desc: 'Esconde-se nas sombras e dispara flechas envenenadas de risadas.' },
  { id: 'esqueleto', name: 'Esqueleto', type: 'Morto-vivo', cr: '1/4', xp: 50, ac: 13, hp: '2d8+4', speed: 9, abilities: ab(10, 14, 15, 6, 8, 5),
    attacks: [{ name: 'Espada Curta', toHit: 4, damage: '1d6+2', damageType: 'perfurante', range: 1 }, { name: 'Arco Curto', toHit: 4, damage: '1d6+2', damageType: 'perfurante', range: 16 }], traits: ['Vulnerável a concussão', 'Imune a veneno'], sprite: 'esqueleto', size: 1, desc: 'Ossos animados por magia profana, que chacoalham a cada passo.' },
  { id: 'zumbi', name: 'Zumbi', type: 'Morto-vivo', cr: '1/4', xp: 50, ac: 8, hp: '3d8+9', speed: 6, abilities: ab(13, 6, 16, 3, 6, 5),
    attacks: [{ name: 'Pancada', toHit: 3, damage: '1d6+1', damageType: 'concussão', range: 1 }], traits: ['Fortitude Morta-viva: CON CD 5+dano para ficar com 1 PV'], sprite: 'zumbi', size: 1, desc: 'Carne pútrida e olhar vazio. O cheiro chega antes dele.' },
  { id: 'bandido', name: 'Bandido', type: 'Humanoide', cr: '1/8', xp: 25, ac: 12, hp: '2d8+2', speed: 9, abilities: ab(11, 12, 12, 10, 10, 10),
    attacks: [{ name: 'Cimitarra', toHit: 3, damage: '1d6+1', damageType: 'cortante', range: 1 }, { name: 'Besta Leve', toHit: 3, damage: '1d8+1', damageType: 'perfurante', range: 16 }], traits: [], sprite: 'bandido', size: 1, desc: 'Um salteador mascarado que vive de emboscadas nas estradas.' },
  { id: 'cultista', name: 'Cultista', type: 'Humanoide', cr: '1/8', xp: 25, ac: 12, hp: '2d8', speed: 9, abilities: ab(11, 12, 10, 10, 11, 10),
    attacks: [{ name: 'Cimitarra', toHit: 3, damage: '1d6+1', damageType: 'cortante', range: 1 }], traits: ['Devoção Sombria: vantagem contra enfeitiçado e amedrontado'], sprite: 'cultista', size: 1, desc: 'Encapuzado, murmura preces a um deus esquecido.' },
  { id: 'orc', name: 'Orc', type: 'Humanoide', cr: '1/2', xp: 100, ac: 13, hp: '2d8+6', speed: 9, abilities: ab(16, 12, 16, 7, 11, 10),
    attacks: [{ name: 'Machado Grande', toHit: 5, damage: '1d12+3', damageType: 'cortante', range: 1 }, { name: 'Azagaia', toHit: 5, damage: '1d6+3', damageType: 'perfurante', range: 6 }], traits: ['Agressivo: ação bônus para se mover em direção a um inimigo'], sprite: 'orc', size: 1.1, desc: 'Brutamontes de presas afiadas que vive para a guerra.' },
  { id: 'gnoll', name: 'Gnoll', type: 'Humanoide', cr: '1/2', xp: 100, ac: 15, hp: '5d8', speed: 9, abilities: ab(14, 12, 11, 6, 10, 7),
    attacks: [{ name: 'Lança', toHit: 4, damage: '1d8+2', damageType: 'perfurante', range: 1 }, { name: 'Arco Longo', toHit: 3, damage: '1d8+1', damageType: 'perfurante', range: 30 }], traits: ['Fúria Selvagem'], sprite: 'gnoll', size: 1.1, desc: 'Hiena humanoide que gargalha enquanto devora suas presas.' },
  { id: 'aranha', name: 'Aranha Gigante', type: 'Fera', cr: '1', xp: 200, ac: 14, hp: '4d10+4', speed: 9, abilities: ab(14, 16, 12, 2, 11, 4),
    attacks: [{ name: 'Mordida Venenosa', toHit: 5, damage: '1d8+3', damageType: 'perfurante', range: 1, save: { ability: 'con', dc: 11 } }, { name: 'Teia', toHit: 5, damage: '0', damageType: 'contido', range: 6 }], traits: ['Escalar Aranha', 'Sentido da Teia'], sprite: 'aranha', size: 1.25, desc: 'Oito olhos brilham entre as teias. Presas pingam veneno.' },
  { id: 'bugbear', name: 'Bugbear', type: 'Humanoide', cr: '1', xp: 200, ac: 16, hp: '5d8+5', speed: 9, abilities: ab(15, 14, 13, 8, 11, 9),
    attacks: [{ name: 'Maça Estrela', toHit: 4, damage: '2d8+2', damageType: 'perfurante', range: 1 }], traits: ['Ataque Surpresa: +2d6 contra criatura surpresa'], sprite: 'bugbear', size: 1.2, desc: 'Peludo e silencioso, surge das sombras com uma maça cravejada.' },
  { id: 'ogro', name: 'Ogro', type: 'Gigante', cr: '2', xp: 450, ac: 11, hp: '7d10+21', speed: 12, abilities: ab(19, 8, 16, 5, 7, 7),
    attacks: [{ name: 'Clava Grande', toHit: 6, damage: '2d8+4', damageType: 'concussão', range: 1 }, { name: 'Azagaia', toHit: 6, damage: '2d6+4', damageType: 'perfurante', range: 6 }], traits: [], sprite: 'ogro', size: 1.6, desc: 'Um gigante faminto e estúpido, com uma clava feita de tronco.' },
  { id: 'necromante', name: 'Necromante', type: 'Humanoide', cr: '3', xp: 700, ac: 12, hp: '9d8', speed: 9, abilities: ab(9, 14, 11, 17, 12, 11),
    attacks: [{ name: 'Toque Necrótico', toHit: 5, damage: '2d8', damageType: 'necrótico', range: 1 }, { name: 'Raio Enfraquecedor', toHit: 5, damage: '2d8+3', damageType: 'necrótico', range: 24 }], traits: ['Animar Mortos', 'Colheita Sombria'], sprite: 'necromante', size: 1, desc: 'Mago corrompido que comanda os mortos com um cajado de ossos.' },
  { id: 'minotauro', name: 'Minotauro', type: 'Monstruosidade', cr: '3', xp: 700, ac: 14, hp: '9d10+27', speed: 12, abilities: ab(18, 11, 16, 6, 16, 9),
    attacks: [{ name: 'Machado Grande', toHit: 6, damage: '2d12+4', damageType: 'cortante', range: 1 }, { name: 'Chifrada', toHit: 6, damage: '2d8+4', damageType: 'perfurante', range: 1 }], traits: ['Investida', 'Memória Labiríntica'], sprite: 'minotauro', size: 1.5, desc: 'Meio homem, meio touro, senhor absoluto do labirinto.' },
  { id: 'troll', name: 'Troll', type: 'Gigante', cr: '5', xp: 1800, ac: 15, hp: '8d10+40', speed: 9, abilities: ab(18, 13, 20, 7, 9, 7),
    attacks: [{ name: 'Mordida', toHit: 7, damage: '1d6+4', damageType: 'perfurante', range: 1 }, { name: 'Garras', toHit: 7, damage: '2d6+4', damageType: 'cortante', range: 1 }], traits: ['Regeneração: 10 PV por turno (exceto fogo/ácido)', 'Faro Aguçado'], sprite: 'troll', size: 1.6, desc: 'Esguio, verde e regenerativo. Só o fogo o detém.' },
  { id: 'dragao', name: 'Dragão Vermelho Jovem', type: 'Dragão', cr: '10', xp: 5900, ac: 18, hp: '17d10+85', speed: 12, abilities: ab(23, 10, 21, 14, 11, 19),
    attacks: [
      { name: 'Mordida', toHit: 10, damage: '2d10+6', damageType: 'perfurante', range: 2 },
      { name: 'Garras', toHit: 10, damage: '2d6+6', damageType: 'cortante', range: 1 },
      { name: 'Sopro de Fogo', toHit: 0, damage: '16d6', damageType: 'fogo', range: 6, save: { ability: 'des', dc: 17 } },
    ], traits: ['Imune a fogo', 'Visão Cega 9 m', 'Presença Aterradora'], sprite: 'dragao', size: 2.2, desc: 'Escamas como brasas, olhos de ouro derretido. O ar queima ao redor.' },
  { id: 'mimico', name: 'Mímico', type: 'Monstruosidade', cr: '2', xp: 450, ac: 12, hp: '9d8+18', speed: 3, abilities: ab(17, 12, 15, 5, 13, 8),
    attacks: [{ name: 'Mordida', toHit: 5, damage: '1d8+3', damageType: 'perfurante', range: 1 }, { name: 'Pseudópode', toHit: 5, damage: '1d8+3', damageType: 'concussão', range: 1 }], traits: ['Metamorfo', 'Adesivo', 'Aparência Falsa'], sprite: 'mimico', size: 1, desc: 'Aquele baú parecia valioso demais...' },
  { id: 'aldeao', name: 'Aldeão', type: 'Humanoide (NPC)', cr: '0', xp: 10, ac: 10, hp: '1d8', speed: 9, abilities: ab(10, 10, 10, 10, 10, 10),
    attacks: [{ name: 'Porrete', toHit: 2, damage: '1d4', damageType: 'concussão', range: 1 }], traits: [], sprite: 'aldeao', size: 1, desc: 'Gente simples, assustada com os perigos da região.' },
  { id: 'guarda', name: 'Guarda', type: 'Humanoide (NPC)', cr: '1/8', xp: 25, ac: 16, hp: '2d8+2', speed: 9, abilities: ab(13, 12, 12, 10, 11, 10),
    attacks: [{ name: 'Lança', toHit: 3, damage: '1d6+1', damageType: 'perfurante', range: 1 }], traits: [], sprite: 'guarda', size: 1, desc: 'Soldado da cidade, de armadura e lança.' },
  { id: 'mercador', name: 'Mercador', type: 'Humanoide (NPC)', cr: '0', xp: 10, ac: 10, hp: '2d8', speed: 9, abilities: ab(9, 10, 10, 12, 12, 14),
    attacks: [{ name: 'Adaga', toHit: 2, damage: '1d4', damageType: 'perfurante', range: 1 }], traits: [], sprite: 'mercador', size: 1, desc: 'Vende de tudo um pouco — por um preço justo, ele jura.' },
];

export const MONSTER_BY_ID: Record<string, MonsterDef> = Object.fromEntries(MONSTERS.map((m) => [m.id, m]));
