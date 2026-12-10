// Tiles: um caractere por célula
export const TILE = {
  ROCK: '0', FLOOR: '1', CORRIDOR: '2', DOOR: '3', DOOR_OPEN: '4', WATER: '5', LAVA: '6', PILLAR: '7',
  STAIRS: '8', GRASS: '9', TREE: 'a', WOOD: 'b', WALL: 'c', DEEP: 'd', DIRT: 'e',
  SAND: 'f', ICE: 'g', BRIDGE: 'h', MUD: 'i',
} as const;
export type Tile = (typeof TILE)[keyof typeof TILE];

export const TILE_INFO: Record<Tile, { name: string; move: boolean; sight: boolean }> = {
  '0': { name: 'Rocha', move: false, sight: false },
  '1': { name: 'Piso', move: true, sight: true },
  '2': { name: 'Corredor', move: true, sight: true },
  '3': { name: 'Porta', move: true, sight: false },
  '4': { name: 'Porta aberta', move: true, sight: true },
  '5': { name: 'Água rasa', move: true, sight: true },
  '6': { name: 'Lava', move: false, sight: true },
  '7': { name: 'Pilar', move: false, sight: false },
  '8': { name: 'Escadas', move: true, sight: true },
  '9': { name: 'Grama', move: true, sight: true },
  a: { name: 'Árvore', move: false, sight: false },
  b: { name: 'Assoalho', move: true, sight: true },
  c: { name: 'Parede', move: false, sight: false },
  d: { name: 'Água funda', move: false, sight: true },
  e: { name: 'Terra', move: true, sight: true },
  f: { name: 'Areia', move: true, sight: true },
  g: { name: 'Gelo', move: true, sight: true },
  h: { name: 'Ponte', move: true, sight: true },
  i: { name: 'Lama', move: true, sight: true },
};
export const PAINTABLE_TILES: Tile[] = ['1', '2', 'c', '0', '3', '5', 'd', '6', '7', '8', '9', 'a', 'b', 'e', 'f', 'g', 'h', 'i'];
export const isTile = (v: unknown): v is Tile => typeof v === 'string' && v.length === 1 && v in TILE_INFO;

export type PropKind =
  | 'bau' | 'barril' | 'mesa' | 'estante' | 'altar' | 'fonte' | 'estatua' | 'braseiro' | 'tocha' | 'ossos'
  | 'entulho' | 'sangue' | 'fogueira' | 'cama' | 'caixote' | 'trono' | 'teia' | 'cogumelo' | 'pedra' | 'arbusto' | 'luz' | 'balcao'
  | 'arvore' | 'pinheiro' | 'arvore-morta' | 'tronco' | 'cogumelo-g' | 'jardim'
  | 'ossada' | 'cranio' | 'tumulo' | 'caixao' | 'gaiola' | 'correntes' | 'poco' | 'alavanca' | 'armadilha'
  | 'estandarte' | 'lareira' | 'bigorna' | 'carroca' | 'pilha-ouro' | 'atril' | 'barraca' | 'sino'
  | 'circulo' | 'portal' | 'cristal';

export const PROPS: Record<PropKind, { name: string; block: boolean; light?: { r: number; color: string } }> = {
  bau: { name: 'Baú', block: true },
  barril: { name: 'Barril', block: true },
  mesa: { name: 'Mesa', block: true },
  estante: { name: 'Estante', block: true },
  altar: { name: 'Altar', block: true, light: { r: 3, color: '#a070ff' } },
  fonte: { name: 'Fonte', block: true, light: { r: 2.5, color: '#60b0ff' } },
  estatua: { name: 'Estátua', block: true },
  braseiro: { name: 'Braseiro', block: true, light: { r: 6, color: '#ff9a3c' } },
  tocha: { name: 'Tocha', block: false, light: { r: 4.5, color: '#ffb35c' } },
  ossos: { name: 'Ossos', block: false },
  entulho: { name: 'Entulho', block: false },
  sangue: { name: 'Sangue', block: false },
  fogueira: { name: 'Fogueira', block: true, light: { r: 7, color: '#ff8a2a' } },
  cama: { name: 'Cama', block: true },
  caixote: { name: 'Caixote', block: true },
  trono: { name: 'Trono', block: true },
  teia: { name: 'Teia', block: false },
  cogumelo: { name: 'Cogumelos', block: false, light: { r: 2, color: '#5affd0' } },
  pedra: { name: 'Pedra', block: true },
  arbusto: { name: 'Arbusto', block: false },
  luz: { name: 'Luz mágica', block: false, light: { r: 6, color: '#fff2c0' } },
  balcao: { name: 'Balcão', block: true },
  // natureza
  arvore: { name: 'Árvore frondosa', block: true },
  pinheiro: { name: 'Pinheiro', block: true },
  'arvore-morta': { name: 'Árvore morta', block: true },
  tronco: { name: 'Tronco caído', block: true },
  'cogumelo-g': { name: 'Cogumelo gigante', block: true, light: { r: 3, color: '#5affd0' } },
  jardim: { name: 'Canteiro de flores', block: false },
  // ossadas e cripta
  ossada: { name: 'Ossada gigante', block: true },
  cranio: { name: 'Crânio colossal', block: true },
  tumulo: { name: 'Túmulo', block: true },
  caixao: { name: 'Sarcófago', block: true },
  gaiola: { name: 'Jaula', block: true },
  correntes: { name: 'Correntes', block: false },
  poco: { name: 'Poço antigo', block: true },
  alavanca: { name: 'Alavanca', block: false },
  armadilha: { name: 'Estacas afiadas', block: false },
  // castelo e acampamento
  estandarte: { name: 'Estandarte', block: false },
  lareira: { name: 'Lareira', block: true, light: { r: 5, color: '#ff9a3c' } },
  bigorna: { name: 'Bigorna', block: true },
  carroca: { name: 'Carroça', block: true },
  'pilha-ouro': { name: 'Pilha de tesouro', block: false },
  atril: { name: 'Atril de tomo', block: true },
  barraca: { name: 'Barraca', block: true },
  sino: { name: 'Sino de bronze', block: true },
  // arcano
  circulo: { name: 'Círculo de invocação', block: false, light: { r: 4, color: '#a070ff' } },
  portal: { name: 'Portal arcano', block: false, light: { r: 5, color: '#7a5ae8' } },
  cristal: { name: 'Cristal arcano', block: true, light: { r: 5, color: '#70d0ff' } },
};
export const PROP_KINDS = Object.keys(PROPS) as PropKind[];

export interface Prop { id: string; kind: PropKind; x: number; y: number }

export type TokenKind = 'pc' | 'monster' | 'npc';
export interface Token {
  id: string;
  kind: TokenKind;
  name: string;
  x: number;
  y: number;
  size: number;
  sprite: string;
  characterId?: string;
  ownerId?: string;
  monsterId?: string;
  hp: number;
  maxHp: number;
  ac: number;
  hidden: boolean;
  dead: boolean;
  conditions: string[];
}

export type ThemeId = 'cripta' | 'caverna' | 'fortaleza' | 'covil' | 'floresta' | 'taverna' | 'vazio';
export const THEMES: Record<ThemeId, { name: string; ambient: number; desc: string }> = {
  cripta: { name: 'Cripta Esquecida', ambient: 0, desc: 'Salões de pedra fria e túmulos violados.' },
  caverna: { name: 'Cavernas Gotejantes', ambient: 0, desc: 'Túneis naturais, lagos subterrâneos e fungos luminosos.' },
  fortaleza: { name: 'Fortaleza em Ruínas', ambient: 0.1, desc: 'Muralhas tomadas por orcs e goblins.' },
  covil: { name: 'Covil do Dragão', ambient: 0.05, desc: 'Basalto negro, rios de lava e tesouros ardentes.' },
  floresta: { name: 'Floresta Sombria', ambient: 0.55, desc: 'Árvores ancestrais, trilhas e clareiras.' },
  taverna: { name: 'Taverna do Javali Dourado', ambient: 0.6, desc: 'Um refúgio quente com cerveja e boatos.' },
  vazio: { name: 'Sala em Branco', ambient: 0.45, desc: 'Um salão vazio — desenhe o mapa com o pincel do Mestre.' },
};
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export interface Scene {
  id: string;
  name: string;
  theme: ThemeId;
  w: number;
  h: number;
  tiles: string;
  fog: string;
  props: Prop[];
  tokens: Token[];
  start: { x: number; y: number };
  dynamicVision: boolean;
  ambient: number;
  seed: number;
}

export const MAX_W = 80;
export const MAX_H = 60;

// ---------- utilidades ----------
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const idx = (s: { w: number }, x: number, y: number): number => y * s.w + x;
export const inBounds = (s: { w: number; h: number }, x: number, y: number): boolean => x >= 0 && y >= 0 && x < s.w && y < s.h;
export const tileAt = (s: Pick<Scene, 'w' | 'h' | 'tiles'>, x: number, y: number): Tile =>
  (inBounds(s, x, y) ? (s.tiles[idx(s, x, y)] as Tile) : TILE.ROCK);
export function setChar(str: string, i: number, c: string): string {
  return str.slice(0, i) + c + str.slice(i + 1);
}
export const dist = (ax: number, ay: number, bx: number, by: number): number => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

export function propBlocksAt(s: Pick<Scene, 'props'>, x: number, y: number): boolean {
  return s.props.some((p) => p.x === x && p.y === y && PROPS[p.kind].block);
}
export const blocksSight = (s: Pick<Scene, 'w' | 'h' | 'tiles'>, x: number, y: number): boolean => !TILE_INFO[tileAt(s, x, y)].sight;

export function lineCells(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const cells: [number, number][] = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (let n = 0; n < 400; n++) {
    cells.push([x, y]);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return cells;
}

export function hasLineOfSight(s: Pick<Scene, 'w' | 'h' | 'tiles'>, x0: number, y0: number, x1: number, y1: number): boolean {
  const cells = lineCells(x0, y0, x1, y1);
  for (let i = 1; i < cells.length - 1; i++) if (blocksSight(s, cells[i][0], cells[i][1])) return false;
  return true;
}

/** Campo de visão por raycasting; retorna máscara (1 = visível). */
export function computeFov(s: Pick<Scene, 'w' | 'h' | 'tiles'>, ox: number, oy: number, radius: number, out?: Uint8Array): Uint8Array {
  const vis = out ?? new Uint8Array(s.w * s.h);
  const r = Math.ceil(radius);
  const r2 = radius * radius + radius;
  if (inBounds(s, ox, oy)) vis[idx(s, ox, oy)] = 1;
  const targets: [number, number][] = [];
  for (let i = -r; i <= r; i++) {
    targets.push([ox + i, oy - r], [ox + i, oy + r], [ox - r, oy + i], [ox + r, oy + i]);
  }
  for (const [tx, ty] of targets) {
    const cells = lineCells(ox, oy, tx, ty);
    for (let i = 1; i < cells.length; i++) {
      const [x, y] = cells[i];
      if (!inBounds(s, x, y)) break;
      const dx = x - ox, dy = y - oy;
      if (dx * dx + dy * dy > r2) break;
      vis[idx(s, x, y)] = 1;
      if (blocksSight(s, x, y)) break;
    }
  }
  return vis;
}

export function canStand(s: Pick<Scene, 'w' | 'h' | 'tiles' | 'props'>, x: number, y: number): boolean {
  return inBounds(s, x, y) && TILE_INFO[tileAt(s, x, y)].move && !propBlocksAt(s, x, y);
}

/** BFS 8-direções sem cortar quinas. Retorna caminho (sem a origem) ou null. */
export function findPath(
  s: Pick<Scene, 'w' | 'h' | 'tiles' | 'props'>, sx: number, sy: number, tx: number, ty: number,
  occupied: Set<number> = new Set(), maxNodes = 6000,
): [number, number][] | null {
  if (!canStand(s, tx, ty)) return null;
  if (sx === tx && sy === ty) return [];
  const prev = new Int32Array(s.w * s.h).fill(-1);
  const start = idx(s, sx, sy);
  const goal = idx(s, tx, ty);
  prev[start] = start;
  const queue = [start];
  let head = 0;
  while (head < queue.length && head < maxNodes) {
    const cur = queue[head++];
    if (cur === goal) break;
    const cx = cur % s.w, cy = (cur - cx) / s.w;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (!canStand(s, nx, ny)) continue;
      if (dx && dy && (!canStand(s, cx + dx, cy) || !canStand(s, cx, cy + dy))) continue;
      const ni = idx(s, nx, ny);
      if (prev[ni] !== -1) continue;
      if (occupied.has(ni) && ni !== goal) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (prev[goal] === -1) return null;
  const path: [number, number][] = [];
  for (let c = goal; c !== start; c = prev[c]) path.push([c % s.w, Math.floor(c / s.w)]);
  return path.reverse();
}

/** Região contígua (sala) a partir de um ponto, para revelar névoa. */
export function floodRegion(s: Pick<Scene, 'w' | 'h' | 'tiles'>, x: number, y: number, maxRadius = 14): number[] {
  if (!inBounds(s, x, y)) return [];
  const startT = tileAt(s, x, y);
  const corridor = startT === TILE.CORRIDOR;
  const seen = new Set<number>([idx(s, x, y)]);
  const out: number[] = [];
  const q: [number, number][] = [[x, y]];
  while (q.length) {
    const [cx, cy] = q.shift() as [number, number];
    out.push(idx(s, cx, cy));
    const t = tileAt(s, cx, cy);
    const isEdge = !TILE_INFO[t].sight || t === TILE.DOOR || t === TILE.DOOR_OPEN || (!corridor && t === TILE.CORRIDOR) || (corridor && t !== TILE.CORRIDOR);
    if (isEdge && !(cx === x && cy === y)) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = cx + dx, ny = cy + dy;
      if (!inBounds(s, nx, ny) || dist(nx, ny, x, y) > maxRadius) continue;
      const ni = idx(s, nx, ny);
      if (seen.has(ni)) continue;
      seen.add(ni);
      q.push([nx, ny]);
    }
  }
  return out;
}

// ---------- geradores ----------
interface Room { x: number; y: number; w: number; h: number }
interface GenOut { tiles: string[]; props: Prop[]; start: { x: number; y: number }; rooms: Room[] }

function grid(w: number, h: number, c: string): string[] {
  return new Array<string>(w * h).fill(c);
}

function makeProps() {
  let n = 0;
  const props: Prop[] = [];
  const add = (kind: PropKind, x: number, y: number) => { props.push({ id: `p${n++}`, kind, x, y }); };
  return { props, add };
}

function genDungeon(w: number, h: number, rnd: () => number, theme: ThemeId): GenOut {
  const t = grid(w, h, TILE.ROCK);
  const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const rooms: Room[] = [];
  for (let i = 0; i < 400 && rooms.length < Math.floor((w * h) / 110); i++) {
    const rw = ri(5, 11), rh = ri(4, 8);
    const r = { x: ri(2, w - rw - 3), y: ri(2, h - rh - 3), w: rw, h: rh };
    if (rooms.some((o) => r.x < o.x + o.w + 3 && r.x + r.w + 3 > o.x && r.y < o.y + o.h + 3 && r.y + r.h + 3 > o.y)) continue;
    rooms.push(r);
  }
  rooms.sort((a, b) => a.x - b.x);
  const floorT = theme === 'fortaleza' ? TILE.FLOOR : TILE.FLOOR;
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) t[y * w + x] = floorT;
  const center = (r: Room) => ({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) });
  const carve = (x: number, y: number) => { if (t[y * w + x] === TILE.ROCK) t[y * w + x] = TILE.CORRIDOR; };
  const connect = (a: Room, b: Room) => {
    const ca = center(a), cb = center(b);
    if (rnd() < 0.5) {
      for (let x = Math.min(ca.x, cb.x); x <= Math.max(ca.x, cb.x); x++) carve(x, ca.y);
      for (let y = Math.min(ca.y, cb.y); y <= Math.max(ca.y, cb.y); y++) carve(cb.x, y);
    } else {
      for (let y = Math.min(ca.y, cb.y); y <= Math.max(ca.y, cb.y); y++) carve(ca.x, y);
      for (let x = Math.min(ca.x, cb.x); x <= Math.max(ca.x, cb.x); x++) carve(x, cb.y);
    }
  };
  const connected = [0];
  while (connected.length < rooms.length) {
    let best: [number, number, number] = [0, 0, Infinity];
    for (const i of connected) for (let j = 0; j < rooms.length; j++) {
      if (connected.includes(j)) continue;
      const a = center(rooms[i]), b = center(rooms[j]);
      const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      if (d < best[2]) best = [i, j, d];
    }
    connect(rooms[best[0]], rooms[best[1]]);
    connected.push(best[1]);
  }
  for (let k = 0; k < Math.max(1, rooms.length / 4); k++) connect(rooms[ri(0, rooms.length - 1)], rooms[ri(0, rooms.length - 1)]);

  // portas nas entradas das salas
  const at = (x: number, y: number) => t[y * w + x];
  for (const r of rooms) {
    const edges: [number, number][] = [];
    for (let x = r.x; x < r.x + r.w; x++) edges.push([x, r.y - 1], [x, r.y + r.h]);
    for (let y = r.y; y < r.y + r.h; y++) edges.push([r.x - 1, y], [r.x + r.w, y]);
    for (const [x, y] of edges) {
      if (at(x, y) !== TILE.CORRIDOR) continue;
      const horizWalls = at(x - 1, y) === TILE.ROCK && at(x + 1, y) === TILE.ROCK;
      const vertWalls = at(x, y - 1) === TILE.ROCK && at(x, y + 1) === TILE.ROCK;
      if ((horizWalls || vertWalls) && rnd() < 0.6) t[y * w + x] = TILE.DOOR;
    }
  }

  const { props, add } = makeProps();
  const free = (x: number, y: number) => at(x, y) === TILE.FLOOR && !props.some((p) => p.x === x && p.y === y);
  rooms.forEach((r, i) => {
    // pilares em salas grandes
    if (r.w >= 8 && r.h >= 6 && rnd() < 0.6) {
      for (const [px, py] of [[r.x + 1, r.y + 1], [r.x + r.w - 2, r.y + 1], [r.x + 1, r.y + r.h - 2], [r.x + r.w - 2, r.y + r.h - 2]]) t[py * w + px] = TILE.PILLAR;
    }
    // tochas nas paredes (dentro da sala, colado à parede de cima)
    if (rnd() < 0.8) add('tocha', r.x + Math.floor(r.w / 2), r.y);
    if (theme === 'covil' && r.w >= 7 && r.h >= 6) {
      const lx = rnd() < 0.5 ? r.x + 1 : r.x + r.w - 3;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (at(lx + dx, r.y + r.h - 3 + dy) === TILE.FLOOR) t[(r.y + r.h - 3 + dy) * w + lx + dx] = TILE.LAVA;
    }
    if (theme === 'caverna' && rnd() < 0.4) {
      const cx = r.x + ri(1, r.w - 2), cy = r.y + ri(1, r.h - 2);
      for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (at(x, y) === TILE.FLOOR) t[y * w + x] = TILE.WATER;
    }
    if (i === 0) return;
    const roll = rnd();
    const c = center(r);
    if (roll < 0.15 && free(c.x, c.y)) { add(theme === 'cripta' ? 'altar' : 'trono', c.x, r.y + 1); add('braseiro', c.x - 2, r.y + 1); add('braseiro', c.x + 2, r.y + 1); }
    else if (roll < 0.25 && free(c.x, c.y)) add('fonte', c.x, c.y);
    else if (roll < 0.35) { for (let x = r.x; x < r.x + r.w; x += 2) if (free(x, r.y)) add('estante', x, r.y); }
    else if (roll < 0.45 && free(c.x, c.y)) add('estatua', c.x, c.y);
    if (rnd() < 0.45) { const x = r.x + ri(0, r.w - 1), y = r.y + r.h - 1; if (free(x, y)) add('bau', x, y); }
    const deco: PropKind[] = theme === 'fortaleza' ? ['barril', 'caixote', 'entulho', 'sangue'] : theme === 'caverna' ? ['cogumelo', 'pedra', 'teia', 'ossos'] : theme === 'covil' ? ['ossos', 'entulho', 'sangue'] : ['ossos', 'teia', 'entulho', 'sangue'];
    for (let k = 0; k < ri(1, 3); k++) {
      const x = r.x + ri(0, r.w - 1), y = r.y + ri(0, r.h - 1);
      if (free(x, y)) add(deco[ri(0, deco.length - 1)], x, y);
    }
  });
  const last = rooms[rooms.length - 1];
  const lc = center(last);
  t[lc.y * w + lc.x] = TILE.STAIRS;
  const sc = center(rooms[0]);
  return { tiles: t, props, start: sc, rooms };
}

function genCave(w: number, h: number, rnd: () => number): GenOut {
  let t = grid(w, h, TILE.ROCK);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) t[y * w + x] = rnd() < 0.47 ? TILE.ROCK : TILE.FLOOR;
  for (let it = 0; it < 5; it++) {
    const n = t.slice();
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      let walls = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (t[(y + dy) * w + x + dx] === TILE.ROCK) walls++;
      n[y * w + x] = walls >= 5 ? TILE.ROCK : TILE.FLOOR;
    }
    t = n;
  }
  // maior região
  const region = new Int32Array(w * h).fill(-1);
  let bestId = -1, bestSize = 0, id = 0;
  for (let i = 0; i < w * h; i++) {
    if (t[i] !== TILE.FLOOR || region[i] !== -1) continue;
    const q = [i]; region[i] = id; let size = 0;
    while (q.length) {
      const c = q.pop() as number; size++;
      const cx = c % w, cy = (c - cx) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = (cy + dy) * w + cx + dx;
        if (t[ni] === TILE.FLOOR && region[ni] === -1) { region[ni] = id; q.push(ni); }
      }
    }
    if (size > bestSize) { bestSize = size; bestId = id; }
    id++;
  }
  for (let i = 0; i < w * h; i++) if (t[i] === TILE.FLOOR && region[i] !== bestId) t[i] = TILE.ROCK;
  const { props, add } = makeProps();
  const floors: number[] = [];
  for (let i = 0; i < w * h; i++) if (t[i] === TILE.FLOOR) floors.push(i);
  const pick = () => floors[Math.floor(rnd() * floors.length)];
  for (let k = 0; k < 4; k++) {
    const c = pick(); const cx = c % w, cy = (c - cx) / w;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const i = (cy + dy) * w + cx + dx;
      if (t[i] === TILE.FLOOR && dx * dx + dy * dy <= 5) t[i] = dx * dx + dy * dy <= 1 ? TILE.DEEP : TILE.WATER;
    }
  }
  for (let k = 0; k < floors.length / 25; k++) {
    const c = pick(); const kinds: PropKind[] = ['cogumelo', 'cogumelo', 'pedra', 'ossos', 'teia'];
    if (t[c] === TILE.FLOOR) add(kinds[Math.floor(rnd() * kinds.length)], c % w, Math.floor(c / w));
  }
  const startI = floors.find((i) => t[i] === TILE.FLOOR) ?? floors[0];
  const endI = [...floors].reverse().find((i) => t[i] === TILE.FLOOR) ?? floors[floors.length - 1];
  t[endI] = TILE.STAIRS;
  const sx = startI % w, sy = Math.floor(startI / w);
  for (let k = 0; k < 3; k++) { const c = pick(); if (t[c] === TILE.FLOOR) add('bau', c % w, Math.floor(c / w)); }
  return { tiles: t, props, start: { x: sx, y: sy }, rooms: [] };
}

function genForest(w: number, h: number, rnd: () => number): GenOut {
  const t = grid(w, h, TILE.GRASS);
  const { props, add } = makeProps();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const edge = x < 2 || y < 2 || x > w - 3 || y > h - 3;
    if (edge || rnd() < 0.16) t[y * w + x] = TILE.TREE;
  }
  // trilha sinuosa
  let py = Math.floor(h / 2);
  for (let x = 0; x < w; x++) {
    if (rnd() < 0.3) py = Math.max(4, Math.min(h - 5, py + (rnd() < 0.5 ? -1 : 1)));
    for (let dy = -1; dy <= 1; dy++) t[(py + dy) * w + x] = TILE.DIRT;
  }
  // clareira com fogueira
  const cx = Math.floor(w * (0.3 + rnd() * 0.4)), cy = Math.floor(h * (0.25 + rnd() * 0.5));
  for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 5; x <= cx + 5; x++) if (x > 1 && y > 1 && x < w - 2 && y < h - 2 && (x - cx) ** 2 / 25 + (y - cy) ** 2 / 16 <= 1) t[y * w + x] = TILE.GRASS;
  add('fogueira', cx, cy);
  // lago
  const lx = Math.floor(w * 0.75), ly = Math.floor(h * 0.3);
  for (let y = ly - 3; y <= ly + 3; y++) for (let x = lx - 4; x <= lx + 4; x++) {
    const d = (x - lx) ** 2 / 16 + (y - ly) ** 2 / 9;
    if (x > 1 && y > 1 && x < w - 2 && y < h - 2 && d <= 1) t[y * w + x] = d < 0.5 ? TILE.DEEP : TILE.WATER;
  }
  for (let k = 0; k < (w * h) / 40; k++) {
    const x = 2 + Math.floor(rnd() * (w - 4)), y = 2 + Math.floor(rnd() * (h - 4));
    if (t[y * w + x] === TILE.GRASS) add(rnd() < 0.7 ? 'arbusto' : 'pedra', x, y);
  }
  return { tiles: t, props, start: { x: 1, y: Math.floor(h / 2) }, rooms: [] };
}

function genTavern(w: number, h: number, rnd: () => number): GenOut {
  const t = grid(w, h, TILE.GRASS);
  const { props, add } = makeProps();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rnd() < 0.05) t[y * w + x] = TILE.TREE;
  const bw = Math.min(w - 8, 30), bh = Math.min(h - 8, 18);
  const bx = Math.floor((w - bw) / 2), by = Math.floor((h - bh) / 2);
  for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) {
    const wall = x === bx || y === by || x === bx + bw - 1 || y === by + bh - 1;
    t[y * w + x] = wall ? TILE.WALL : TILE.WOOD;
  }
  // divisória: salão | quartos
  const split = bx + Math.floor(bw * 0.68);
  for (let y = by; y < by + bh; y++) t[y * w + split] = TILE.WALL;
  const midRooms = by + Math.floor(bh / 2);
  for (let x = split; x < bx + bw; x++) t[midRooms * w + x] = TILE.WALL;
  t[(by + Math.floor(bh / 4)) * w + split] = TILE.DOOR;
  t[(by + Math.floor((3 * bh) / 4)) * w + split] = TILE.DOOR;
  // porta da frente + caminho
  const doorX = bx + Math.floor(bw / 3);
  t[(by + bh - 1) * w + doorX] = TILE.DOOR;
  for (let y = by + bh; y < h; y++) for (let dx = -1; dx <= 1; dx++) t[y * w + doorX + dx] = TILE.DIRT;
  // balcão e barris
  for (let x = bx + 2; x < bx + 9 && x < split - 1; x++) add('balcao', x, by + 3);
  for (let x = bx + 2; x < bx + 8; x += 2) add('barril', x, by + 1);
  add('fogueira', split - 2, by + 1);
  add('tocha', doorX - 2, by + bh - 2);
  // mesas
  for (let y = by + 6; y < by + bh - 3; y += 3) for (let x = bx + 3; x < split - 2; x += 4) add('mesa', x, y);
  // quartos
  add('cama', bx + bw - 3, by + 2); add('cama', bx + bw - 3, midRooms + 2);
  add('bau', split + 2, by + 2); add('tocha', split + 2, midRooms + 1);
  add('luz', bx + Math.floor((split - bx) / 2), by + Math.floor(bh / 2));
  return { tiles: t, props, start: { x: doorX, y: h - 2 }, rooms: [] };
}

function genBlank(w: number, h: number): GenOut {
  const t = grid(w, h, TILE.ROCK);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) t[y * w + x] = TILE.FLOOR;
  return { tiles: t, props: [], start: { x: Math.floor(w / 2), y: Math.floor(h / 2) }, rooms: [] };
}

export function generateScene(opts: { id: string; name: string; theme: ThemeId; w: number; h: number; seed: number }): Scene {
  const w = Math.max(20, Math.min(MAX_W, Math.round(opts.w)));
  const h = Math.max(16, Math.min(MAX_H, Math.round(opts.h)));
  const rnd = mulberry32(opts.seed);
  const out = opts.theme === 'caverna' ? genCave(w, h, rnd)
    : opts.theme === 'floresta' ? genForest(w, h, rnd)
      : opts.theme === 'taverna' ? genTavern(w, h, rnd)
        : opts.theme === 'vazio' ? genBlank(w, h)
          : genDungeon(w, h, rnd, opts.theme);
  return {
    id: opts.id, name: opts.name, theme: opts.theme, w, h,
    tiles: out.tiles.join(''),
    fog: '0'.repeat(w * h),
    props: out.props,
    tokens: [],
    start: out.start,
    dynamicVision: true,
    ambient: THEMES[opts.theme].ambient,
    seed: opts.seed,
  };
}

export function freeSpotNear(s: Scene, x: number, y: number): { x: number; y: number } {
  const occupied = new Set(s.tokens.filter((t) => !t.dead).map((t) => idx(s, t.x, t.y)));
  for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const nx = x + dx, ny = y + dy;
    if (dist(nx, ny, x, y) !== r) continue;
    if (canStand(s, nx, ny) && !occupied.has(idx(s, nx, ny))) return { x: nx, y: ny };
  }
  return { x, y };
}
