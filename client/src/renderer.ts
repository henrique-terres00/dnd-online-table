import {
  TILE_INFO, PROPS, TILE, canStand, dist, findPath, idx, personalVision,
  type SceneView, type TableView, type Tile, type TokenView, VISION_LONG,
} from '@dnd/shared';
import { monsterImage, propImage, svgImage, portraitSvg } from './art';

export type GmTool =
  | 'select' | 'fog+' | 'fog-' | 'fog-room+' | 'fog-room-' | 'paint' | 'prop-place' | 'prop-remove' | 'token-place' | 'erase-token' | 'start';

export interface RenderHooks {
  onTileClick?(x: number, y: number, button: number): void;
  onTokenClick?(id: string, button: number): void;
  onTokenDrop?(id: string, x: number, y: number): void;
  onCells?(cells: { x: number; y: number }[], commit: boolean): void;
  onHoverTile?(x: number, y: number): void;
}

interface TokenAnim { x: number; y: number }
interface Ping { x: number; y: number; t0: number; color: string; author: string }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }

const PAL: Record<string, Record<string, string>> = {
  cripta: { floor: '#3b3a46', floor2: '#34333f', corridor: '#2b2a35', rock: '#101018', wallTop: '#4a4956', wallFace: '#26252f', door: '#6a4a2a', water: '#2a4a66', lava: '#c8481a', pillar: '#4a4956', stairs: '#6a6a78' },
  caverna: { floor: '#413e38', floor2: '#3a372f', corridor: '#302d27', rock: '#12100e', wallTop: '#575349', wallFace: '#272420', door: '#6a4a2a', water: '#1d4a5e', lava: '#c8481a', pillar: '#575349', stairs: '#6a6a66' },
  fortaleza: { floor: '#454140', floor2: '#3e3a39', corridor: '#343031', rock: '#141210', wallTop: '#5a544f', wallFace: '#2b2725', door: '#6a4a2a', water: '#2a4a66', lava: '#c8481a', pillar: '#5a544f', stairs: '#70706e' },
  covil: { floor: '#38322e', floor2: '#322b28', corridor: '#2a2522', rock: '#100c0a', wallTop: '#4e443c', wallFace: '#241d19', door: '#6a4a2a', water: '#2a4a66', lava: '#e85a1a', pillar: '#4e443c', stairs: '#6a625a' },
  floresta: { floor: '#2e4a2a', floor2: '#2a4527', corridor: '#5a4630', rock: '#16240f', wallTop: '#3a5a2e', wallFace: '#1f3018', door: '#6a4a2a', water: '#2a5a72', lava: '#c8481a', pillar: '#4a5a3a', stairs: '#6a6a5a' },
  taverna: { floor: '#4a3f30', floor2: '#443a2c', corridor: '#3d332a', rock: '#171310', wallTop: '#5c4f3e', wallFace: '#2a221a', door: '#6a4a2a', water: '#2a4a66', lava: '#c8481a', pillar: '#5c4f3e', stairs: '#6a6a5a' },
};

const hashCell = (x: number, y: number, seed: number) => {
  let h = (x * 374761393 + y * 668265263 + seed * 144665) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
};

export class MapRenderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  hooks: RenderHooks = {};
  scene: SceneView | null = null;
  view: TableView | null = null;
  isGm = false;
  myTokenId = '';
  tool: GmTool = 'select';
  paintTile: Tile = '1';
  paintProp = 'bau';
  paintMonster = 'goblin';
  brushSize = 2;
  hovered: { x: number; y: number } | null = null;
  pathPreview: [number, number][] = [];

  private cam = { x: 0, y: 0, zoom: 1.15 };
  private targetCam = { x: 0, y: 0, zoom: 1.15 };
  private staticLayer: HTMLCanvasElement | null = null;
  private staticKey = '';
  private fogCanvas: HTMLCanvasElement;
  private fogCtx: CanvasRenderingContext2D;
  private anim = new Map<string, TokenAnim>();
  private pings: Ping[] = [];
  private particles: Particle[] = [];
  private raf = 0;
  private dragging: { tokenId: string; sx: number; sy: number; cx: number; cy: number } | null = null;
  private painting = false;
  private paintCells: { x: number; y: number }[] = [];
  private panning: { sx: number; sy: number; cx: number; cy: number } | null = null;
  private dpr = 1;
  private myCharSprite: HTMLImageElement | null = null;
  private lastFogKey = '';
  private visArr: Uint8Array = new Uint8Array(0);
  private litArr: Uint8Array = new Uint8Array(0);

  readonly TILE_PX = 46;

  constructor(canvas: HTMLCanvasElement, hooks: RenderHooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.ctx = canvas.getContext('2d')!;
    this.fogCanvas = document.createElement('canvas');
    this.fogCtx = this.fogCanvas.getContext('2d')!;
    this.bindInput();
    this.loop();
  }

  destroy() { cancelAnimationFrame(this.raf); }

  setData(scene: SceneView | null, view: TableView | null, isGm: boolean, myTokenId: string, myChar?: { race: import('@dnd/shared').RaceId; cls: import('@dnd/shared').ClassId; appearance: import('@dnd/shared').Appearance }) {
    this.isGm = isGm;
    this.myTokenId = myTokenId;
    const newScene = !this.scene || this.scene.id !== scene?.id;
    this.scene = scene;
    this.view = view;
    if (scene) {
      // rebuildStatic já deduplica pela chave id+version+fog — chamar sempre garante
      // que pintura/edição de tiles re-renderize mesmo sem mudança de névoa.
      this.lastFogKey = scene.fog;
      this.rebuildStatic();
      this.visArr = new Uint8Array(scene.w * scene.h);
      const v = view?.vis ?? '';
      for (let i = 0; i < Math.min(v.length, this.visArr.length); i++) this.visArr[i] = v.charCodeAt(i) === 49 ? 1 : 0;
      this.litArr = this.computeLit();
      if (newScene) this.centerOnStart();
    }
    if (myChar) {
      this.myCharSprite = svgImage(`pc:${myChar.race}:${myChar.cls}:${JSON.stringify(myChar.appearance)}`, portraitSvg(myChar.race, myChar.cls, myChar.appearance));
    }
  }

  ping(p: { x: number; y: number; color: string; author: string }) {
    this.pings.push({ ...p, t0: performance.now() });
  }

  centerOnStart() {
    const s = this.scene;
    if (!s) return;
    const mine = this.sceneToken(this.myTokenId);
    if (mine) {
      this.cam.x = this.targetCam.x = (mine.x + 0.5) * this.TILE_PX;
      this.cam.y = this.targetCam.y = (mine.y + 0.5) * this.TILE_PX;
      return;
    }
    // Sem token próprio (Mestre ou espectador): enquadra o mapa inteiro.
    const r = this.canvas.getBoundingClientRect();
    const mapW = s.w * this.TILE_PX, mapH = s.h * this.TILE_PX;
    const zoom = Math.min(1.3, Math.max(0.3, Math.min(r.width / (mapW + 60), r.height / (mapH + 60))));
    this.cam.zoom = this.targetCam.zoom = zoom;
    this.cam.x = this.targetCam.x = mapW / 2;
    this.cam.y = this.targetCam.y = mapH / 2;
  }

  private sceneToken(id: string) {
    return this.view?.tokens.find((t) => t.id === id) ?? null;
  }

  private computeLit(): Uint8Array {
    const s = this.scene;
    const lit = new Uint8Array(s ? s.w * s.h : 0);
    if (!s) return lit;
    for (const p of s.props) {
      const l = PROPS[p.kind].light;
      if (!l) continue;
      const r = Math.ceil(l.r);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = p.x + dx, y = p.y + dy;
        if (x < 0 || y < 0 || x >= s.w || y >= s.h || dx * dx + dy * dy > l.r * l.r) continue;
        lit[idx(s, x, y)] = 1;
      }
    }
    return lit;
  }

  // ---------- camada estática ----------
  private rebuildStatic() {
    const s = this.scene;
    if (!s) return;
    const key = `${s.id}:${s.version}:${s.fog}`;
    if (key === this.staticKey) return;
    this.staticKey = key;
    const px = this.TILE_PX;
    const c = this.staticLayer ?? document.createElement('canvas');
    c.width = s.w * px; c.height = s.h * px;
    const g = c.getContext('2d')!;
    const pal = PAL[s.theme] ?? PAL.cripta;
    const seed = s.seed;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? '0' : s.tiles[y * s.w + x]);

    g.fillStyle = pal.rock;
    g.fillRect(0, 0, c.width, c.height);

    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const t = s.tiles[y * s.w + x] as Tile;
      if (t === '0') continue;
      const h = hashCell(x, y, seed);
      const X = x * px, Y = y * px;
      switch (t) {
        case '1': case '2': {
          g.fillStyle = h < 0.5 ? pal.floor : pal.floor2;
          if (t === '2') g.fillStyle = pal.corridor;
          g.fillRect(X, Y, px, px);
          // pedras irregulares
          g.strokeStyle = 'rgba(0,0,0,.22)';
          g.lineWidth = 1;
          g.strokeRect(X + 0.5, Y + 0.5, px - 1, px - 1);
          g.strokeStyle = 'rgba(0,0,0,.13)';
          const off = Math.floor(h * 12);
          g.beginPath();
          g.moveTo(X, Y + 14 + off);
          g.lineTo(X + px, Y + 10 + off);
          g.moveTo(X + 10 + off, Y);
          g.lineTo(X + 14 + off, Y + px);
          g.stroke();
          if (h > 0.82) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(X + 6, Y + 6, px - 12, px - 12); }
          break;
        }
        case '3': case '4': {
          g.fillStyle = pal.floor;
          g.fillRect(X, Y, px, px);
          g.fillStyle = t === '4' ? '#6a4a2a' : '#5a3f24';
          g.fillRect(X + 4, Y + 4, px - 8, px - 8);
          g.strokeStyle = '#3a2814'; g.lineWidth = 2; g.strokeRect(X + 4, Y + 4, px - 8, px - 8);
          g.fillStyle = '#c8a03a'; g.fillRect(X + px / 2 - 3, Y + px / 2 - 3, 6, 6);
          if (t === '3') { g.fillStyle = '#000'; g.fillRect(X + px / 2 - 1, Y + 8, 2, px - 16); }
          break;
        }
        case '5': case 'd': {
          g.fillStyle = t === 'd' ? '#152f42' : pal.water;
          g.fillRect(X, Y, px, px);
          g.strokeStyle = 'rgba(255,255,255,.14)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(X + 6, Y + 12 + h * 8); g.quadraticCurveTo(X + 14, Y + 8 + h * 8, X + 22, Y + 12 + h * 8);
          g.moveTo(X + 24, Y + 28 + h * 6); g.quadraticCurveTo(X + 32, Y + 24 + h * 6, X + 40, Y + 28 + h * 6);
          g.stroke();
          break;
        }
        case '6': {
          g.fillStyle = '#4a1408';
          g.fillRect(X, Y, px, px);
          g.fillStyle = pal.lava;
          g.beginPath();
          g.ellipse(X + px / 2, Y + px / 2, px * 0.42, px * 0.34, h * 3, 0, 7);
          g.fill();
          g.fillStyle = '#ffb03a';
          g.beginPath();
          g.ellipse(X + px / 2 + (h - 0.5) * 10, Y + px / 2, px * 0.2, px * 0.14, h * 3, 0, 7);
          g.fill();
          break;
        }
        case '7': {
          g.fillStyle = pal.floor2; g.fillRect(X, Y, px, px);
          g.fillStyle = pal.pillar;
          g.fillRect(X + 6, Y + 6, px - 12, px - 12);
          g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeRect(X + 6, Y + 6, px - 12, px - 12);
          g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(X + 8, Y + 8, px - 16, 6);
          break;
        }
        case '8': {
          g.fillStyle = pal.floor2; g.fillRect(X, Y, px, px);
          g.strokeStyle = pal.stairs; g.lineWidth = 4;
          for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(X + 8, Y + 8 + i * 7); g.lineTo(X + px - 8, Y + 8 + i * 7); g.stroke(); }
          break;
        }
        case '9': {
          g.fillStyle = h < 0.5 ? pal.floor : pal.floor2;
          g.fillRect(X, Y, px, px);
          g.fillStyle = 'rgba(0,0,0,.15)';
          if (h > 0.6) { g.fillRect(X + h * 30, Y + 10, 3, 6); g.fillRect(X + h * 20, Y + 28, 3, 6); }
          g.fillStyle = 'rgba(180,220,140,.16)';
          if (h > 0.7) { g.beginPath(); g.arc(X + h * 40, Y + h * 30, 1.8, 0, 7); g.fill(); }
          break;
        }
        case 'a': {
          g.fillStyle = pal.floor; g.fillRect(X, Y, px, px);
          g.fillStyle = '#4a3520'; g.fillRect(X + px / 2 - 3, Y + px - 16, 6, 12);
          g.fillStyle = '#1f3a1c';
          g.beginPath(); g.arc(X + px / 2, Y + 14, 16, 0, 7); g.fill();
          g.fillStyle = '#2c4a26';
          g.beginPath(); g.arc(X + px / 2 - 5, Y + 11, 10, 0, 7); g.fill();
          break;
        }
        case 'b': {
          g.fillStyle = '#5a4630'; g.fillRect(X, Y, px, px);
          g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1;
          for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X, Y + 8 + i * 15); g.lineTo(X + px, Y + 8 + i * 15); g.stroke(); }
          g.fillStyle = 'rgba(0,0,0,.12)'; if (h > 0.5) g.fillRect(X, Y + 22, px, 4);
          break;
        }
        case 'c': {
          g.fillStyle = '#3d332a'; g.fillRect(X, Y, px, px);
          if (at(x, y + 1) !== 'c') { g.fillStyle = pal.wallFace; g.fillRect(X, Y + px - 12, px, 12); }
          g.fillStyle = pal.wallTop; g.fillRect(X, Y, px, 8);
          break;
        }
        case 'e': {
          g.fillStyle = h < 0.5 ? '#4a3d2c' : '#443826'; g.fillRect(X, Y, px, px);
          g.fillStyle = 'rgba(0,0,0,.18)'; if (h > 0.6) { g.beginPath(); g.arc(X + h * 36, Y + 12, 3, 0, 7); g.fill(); }
          break;
        }
        case 'f': {
          g.fillStyle = h < 0.5 ? '#b89a5a' : '#ac8f52'; g.fillRect(X, Y, px, px);
          g.fillStyle = 'rgba(255,240,200,.18)';
          if (h > 0.35) { g.beginPath(); g.arc(X + h * 40, Y + 10 + h * 20, 1.6, 0, 7); g.fill(); g.beginPath(); g.arc(X + 10 + h * 24, Y + 30 + h * 8, 1.2, 0, 7); g.fill(); }
          g.strokeStyle = 'rgba(90,70,30,.25)'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(X + 4, Y + 14 + h * 8); g.quadraticCurveTo(X + 22, Y + 10 + h * 8, X + 42, Y + 14 + h * 8); g.stroke();
          break;
        }
        case 'g': {
          g.fillStyle = h < 0.5 ? '#9ec8dd' : '#93bed4'; g.fillRect(X, Y, px, px);
          g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1;
          if (h > 0.4) { g.beginPath(); g.moveTo(X + 6 + h * 10, Y + 8); g.lineTo(X + 20 + h * 16, Y + 20); g.stroke(); }
          if (h > 0.7) { g.beginPath(); g.moveTo(X + 30, Y + 30 + h * 8); g.lineTo(X + 12, Y + 34 + h * 4); g.stroke(); }
          g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(X + 4, Y + 4, px - 30, 5);
          break;
        }
        case 'h': {
          g.fillStyle = '#5a4630'; g.fillRect(X, Y, px, px);
          g.strokeStyle = 'rgba(0,0,0,.32)'; g.lineWidth = 1;
          for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X, Y + 8 + i * 15); g.lineTo(X + px, Y + 8 + i * 15); g.stroke(); }
          g.strokeStyle = '#8a7444'; g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(X + 4, Y); g.lineTo(X + 4, Y + px); g.moveTo(X + px - 4, Y); g.lineTo(X + px - 4, Y + px); g.stroke();
          g.fillStyle = 'rgba(0,0,0,.14)'; if (h > 0.5) g.fillRect(X, Y + 22, px, 4);
          break;
        }
        case 'i': {
          g.fillStyle = h < 0.5 ? '#5a4630' : '#524029'; g.fillRect(X, Y, px, px);
          g.fillStyle = 'rgba(30,20,10,.3)';
          if (h > 0.45) { g.beginPath(); g.ellipse(X + h * 36, Y + 16, 7, 4, h * 2, 0, 7); g.fill(); }
          g.fillStyle = 'rgba(160,140,90,.35)';
          if (h > 0.65) { g.beginPath(); g.arc(X + 12 + h * 20, Y + 30, 2, 0, 7); g.fill(); g.beginPath(); g.arc(X + 30, Y + 10 + h * 10, 1.5, 0, 7); g.fill(); }
          break;
        }
      }
    }

    // rochas com fachada 2.5D onde tocam piso
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      if (s.tiles[y * s.w + x] !== '0') continue;
      const X = x * px, Y = y * px;
      const south = at(x, y + 1);
      const touchesFloor = ['1', '2', '3', '4', '8', 'b', '9', 'e'].includes(south);
      if (touchesFloor) {
        g.fillStyle = pal.wallFace;
        g.fillRect(X, Y, px, px);
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.4;
        const rows = 4;
        for (let r = 0; r <= rows; r++) {
          g.beginPath(); g.moveTo(X, Y + r * (px / rows)); g.lineTo(X + px, Y + r * (px / rows)); g.stroke();
        }
        const h = hashCell(x, y, seed);
        for (let r = 0; r < rows; r++) {
          const off = (r % 2 ? 0.5 : 0) * px / 2;
          g.beginPath();
          g.moveTo(X + ((off + h * 20) % px), Y + r * (px / rows));
          g.lineTo(X + ((off + h * 20) % px), Y + (r + 1) * (px / rows));
          g.stroke();
        }
        g.fillStyle = pal.wallTop;
        g.fillRect(X, Y, px, 7);
      } else {
        const h = hashCell(x, y, seed);
        g.fillStyle = `rgba(255,255,255,${0.02 + h * 0.04})`;
        if (h > 0.7) g.fillRect(X + h * 20, Y + h * 30, 8, 8);
      }
    }
    this.staticLayer = c;
  }

  // ---------- input ----------
  private bindInput() {
    const el = this.canvas;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const z = this.targetCam.zoom * (e.deltaY < 0 ? 1.12 : 0.89);
      this.targetCam.zoom = Math.min(3, Math.max(0.45, z));
    }, { passive: false });

    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      const w = this.toWorld(e.offsetX, e.offsetY);
      const tx = Math.floor(w.x / this.TILE_PX), ty = Math.floor(w.y / this.TILE_PX);
      if (e.button === 2 || e.button === 1 || (e.button === 0 && e.altKey)) {
        this.panning = { sx: e.offsetX, sy: e.offsetY, cx: this.cam.x, cy: this.cam.y };
        return;
      }
      const s = this.scene;
      if (!s) return;
      const tok = this.tokenAt(tx, ty);
      const gmPaint = this.isGm && ['fog+', 'fog-', 'fog-room+', 'fog-room-', 'paint', 'prop-place', 'prop-remove', 'token-place', 'start'].includes(this.tool);
      if (e.button === 0 && gmPaint) {
        if (this.tool === 'fog-room+' || this.tool === 'fog-room-') {
          this.hooks.onCells?.([{ x: tx, y: ty }], true);
        } else if (this.tool === 'prop-place' || this.tool === 'token-place' || this.tool === 'prop-remove' || this.tool === 'start') {
          this.hooks.onCells?.([{ x: tx, y: ty }], true);
        } else {
          this.painting = true;
          this.paintCells = [{ x: tx, y: ty }];
          this.applyBrush(tx, ty);
        }
        return;
      }
      if (e.button === 0 && tok && this.canDrag(tok)) {
        this.dragging = { tokenId: tok.id, sx: tx, sy: ty, cx: w.x, cy: w.y };
        return;
      }
      if (e.button === 0) {
        if (tok) this.hooks.onTokenClick?.(tok.id, 0);
        else this.hooks.onTileClick?.(tx, ty, 0);
      }
    });

    el.addEventListener('pointermove', (e) => {
      const w = this.toWorld(e.offsetX, e.offsetY);
      const tx = Math.floor(w.x / this.TILE_PX), ty = Math.floor(w.y / this.TILE_PX);
      this.hovered = { x: tx, y: ty };
      this.hooks.onHoverTile?.(tx, ty);
      if (this.panning) {
        this.cam.x = this.targetCam.x = this.panning.cx - (e.offsetX - this.panning.sx) / this.cam.zoom;
        this.cam.y = this.targetCam.y = this.panning.cy - (e.offsetY - this.panning.sy) / this.cam.zoom;
        return;
      }
      if (this.painting) { this.applyBrush(tx, ty); return; }
      if (this.dragging) { this.dragging.cx = w.x; this.dragging.cy = w.y; this.computePathPreview(tx, ty); return; }
      this.computePathPreview(tx, ty, true);
    });

    const up = (e: PointerEvent) => {
      if (this.panning) { this.panning = null; return; }
      if (this.painting) {
        this.painting = false;
        if (this.paintCells.length) this.hooks.onCells?.(this.paintCells.splice(0), true);
        return;
      }
      if (this.dragging) {
        const w = this.toWorld(e.offsetX, e.offsetY);
        const tx = Math.floor(w.x / this.TILE_PX), ty = Math.floor(w.y / this.TILE_PX);
        const d = this.dragging;
        this.dragging = null;
        this.pathPreview = [];
        if (tx !== d.sx || ty !== d.sy) this.hooks.onTokenDrop?.(d.tokenId, tx, ty);
        else this.hooks.onTokenClick?.(d.tokenId, 0);
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', () => { this.hovered = null; });
  }

  private applyBrush(tx: number, ty: number) {
    const r = Math.floor(this.brushSize / 2);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const c = { x: tx + dx, y: ty + dy };
      if (!this.paintCells.some((p) => p.x === c.x && p.y === c.y)) this.paintCells.push(c);
    }
  }

  private canDrag(t: TokenView): boolean {
    if (this.isGm && this.tool === 'select') return true;
    if (t.kind === 'pc' && t.ownerId === this.view?.you.userId) {
      if (this.view?.initiative.active && this.view.settings.lockMovement) {
        const cur = this.view.initiative.entries[this.view.initiative.turn];
        return cur?.characterId === t.characterId;
      }
      return true;
    }
    return false;
  }

  private tokenAt(tx: number, ty: number): TokenView | null {
    if (!this.view) return null;
    for (let i = this.view.tokens.length - 1; i >= 0; i--) {
      const t = this.view.tokens[i];
      const r = t.size / 2 + 0.1;
      if (Math.abs(t.x - tx) < r + 0.5 && Math.abs(t.y - ty) < r + 0.5) return t;
    }
    return null;
  }

  private computePathPreview(tx: number, ty: number, passive = false) {
    const s = this.scene;
    const mine = this.myTokenId ? this.sceneToken(this.myTokenId) : null;
    this.pathPreview = [];
    if (!s || !mine || this.isGm) return;
    const src = this.dragging ? { x: this.dragging.sx, y: this.dragging.sy } : mine;
    const d = dist(src.x, src.y, tx, ty);
    if (d === 0 || d > 24) return;
    if (this.dragging && d > 40) return;
    if (!canStand(s, tx, ty)) return;
    const occupied = new Set((this.view?.tokens ?? []).filter((t) => t.id !== (this.dragging?.tokenId ?? mine.id) && !t.dead).map((t) => idx(s, t.x, t.y)));
    const p = findPath(s, src.x, src.y, tx, ty, occupied, 4000);
    if (p && p.length && (passive || this.dragging)) this.pathPreview = p.slice(0, 40);
  }

  toWorld(sx: number, sy: number) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (sx - r.width / 2) / this.cam.zoom + this.cam.x,
      y: (sy - r.height / 2) / this.cam.zoom + this.cam.y,
    };
  }

  // ---------- render ----------
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    this.resize();
    this.draw(performance.now());
  };

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(r.width * dpr) || this.canvas.height !== Math.round(r.height * dpr)) {
      this.dpr = dpr;
      this.canvas.width = Math.round(r.width * dpr);
      this.canvas.height = Math.round(r.height * dpr);
    }
  }

  private draw(now: number) {
    const g = this.ctx;
    const r = this.canvas.getBoundingClientRect();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#07070d';
    g.fillRect(0, 0, r.width, r.height);
    const s = this.scene;
    if (!s || !this.view) {
      g.fillStyle = '#6a6250';
      g.font = '20px serif';
      g.textAlign = 'center';
      g.fillText('Aguardando a cena…', r.width / 2, r.height / 2);
      return;
    }
    this.cam.x += (this.targetCam.x - this.cam.x) * 0.18;
    this.cam.y += (this.targetCam.y - this.cam.y) * 0.18;
    this.cam.zoom += (this.targetCam.zoom - this.cam.zoom) * 0.2;

    const px = this.TILE_PX;
    g.translate(r.width / 2, r.height / 2);
    g.scale(this.cam.zoom, this.cam.zoom);
    g.translate(-this.cam.x, -this.cam.y);

    if (this.staticLayer) g.drawImage(this.staticLayer, 0, 0);

    this.drawDynamics(g, s, px, now);
    this.drawTokens(g, s, px, now);
    this.drawFog(g, s, px, now);
    this.drawLights(g, s, px, now);
    this.drawFx(g, s, px, now);

    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  private drawDynamics(g: CanvasRenderingContext2D, s: SceneView, px: number, now: number) {
    const t = now / 1000;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const ch = s.tiles[y * s.w + x];
      const X = x * px, Y = y * px;
      if (ch === '5' || ch === 'd') {
        g.strokeStyle = `rgba(140,220,255,${0.1 + 0.08 * Math.sin(t * 2 + x + y)})`;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(X + 8, Y + 14 + Math.sin(t * 2 + x * 2) * 2);
        g.quadraticCurveTo(X + 16, Y + 10 + Math.sin(t * 2 + x) * 2, X + 26, Y + 14);
        g.stroke();
      } else if (ch === '6') {
        g.fillStyle = `rgba(255,${120 + Math.floor(40 * Math.sin(t * 3 + x))},40,${0.25 + 0.1 * Math.sin(t * 2.4 + y)})`;
        g.fillRect(X, Y, px, px);
      }
    }
    // props
    for (const p of s.props) {
      const img = propImage(p.kind);
      const X = p.x * px, Y = p.y * px;
      if (p.kind === 'tocha') {
        this.drawFlame(g, X + px / 2, Y + 10, px * 0.34, now + p.x * 91);
        if (img.complete) g.drawImage(img, X + px * 0.28, Y + px * 0.28, px * 0.44, px * 0.7);
      } else if (p.kind === 'braseiro' || p.kind === 'fogueira') {
        if (img.complete) g.drawImage(img, X, Y + 4, px, px);
        this.drawFlame(g, X + px / 2, Y + (p.kind === 'fogueira' ? 14 : 12), px * (p.kind === 'fogueira' ? 0.5 : 0.4), now + p.x * 57);
      } else {
        if (img.complete) g.drawImage(img, X + 2, Y + 2, px - 4, px - 4);
      }
    }
    // ponto de entrada da cena (só o Mestre vê o marcador)
    if (this.isGm && s.start) {
      const X = s.start.x * px, Y = s.start.y * px;
      g.strokeStyle = 'rgba(255,214,90,.9)';
      g.lineWidth = 2;
      g.strokeRect(X + 4, Y + 4, px - 8, px - 8);
      g.fillStyle = '#ffd65a';
      g.beginPath();
      g.moveTo(X + px / 2 - 1.5, Y + px - 8); g.lineTo(X + px / 2 - 1.5, Y + 12);
      g.lineTo(X + px / 2 + 12, Y + 17); g.lineTo(X + px / 2 - 1.5, Y + 22);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1;
      g.strokeRect(X + px / 2 - 2.5, Y + 10, 2.5, px - 18);
    }
  }

  private drawFlame(g: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
    const w = Math.sin(t / 60) * 0.15 + Math.sin(t / 23) * 0.1;
    const grad = g.createRadialGradient(x, y, 0, x, y, r * (1 + w * 0.3));
    grad.addColorStop(0, 'rgba(255,230,140,.9)');
    grad.addColorStop(0.4, 'rgba(255,150,50,.55)');
    grad.addColorStop(1, 'rgba(255,90,20,0)');
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y + w * 4, r, 0, 7); g.fill();
    g.restore();
  }

  private drawTokens(g: CanvasRenderingContext2D, s: SceneView, px: number, now: number) {
    const init = this.view!.initiative;
    const current = init.active ? init.entries[init.turn] : null;
    for (const t of this.view!.tokens) {
      let a = this.anim.get(t.id);
      if (!a) { a = { x: t.x, y: t.y }; this.anim.set(t.id, a); }
      const draggingThis = this.dragging?.tokenId === t.id;
      const tx = draggingThis ? this.dragging!.cx / px - 0.5 : t.x;
      const ty = draggingThis ? this.dragging!.cy / px - 0.5 : t.y;
      a.x += (tx - a.x) * 0.3;
      a.y += (ty - a.y) * 0.3;
      const X = (a.x + 0.5) * px, Y = (a.y + 0.5) * px;
      const R = (px / 2) * Math.max(0.5, t.size) * 0.9;

      // sombra
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.beginPath(); g.ellipse(X, Y + R * 0.8, R * 0.9, R * 0.3, 0, 0, 7); g.fill();

      const isCurrent = current && (current.tokenId === t.id || (t.characterId && current.characterId === t.characterId));
      if (isCurrent) {
        const pulse = 0.5 + 0.4 * Math.sin(now / 220);
        g.strokeStyle = `rgba(232,192,90,${pulse})`;
        g.lineWidth = 3;
        g.beginPath(); g.ellipse(X, Y + R * 0.75, R * 1.15, R * 0.42, 0, 0, 7); g.stroke();
      }
      if (this.hovered && t.id === this.tokenAt(this.hovered.x, this.hovered.y)?.id) {
        g.strokeStyle = 'rgba(255,255,255,.5)';
        g.lineWidth = 2;
        g.beginPath(); g.ellipse(X, Y + R * 0.75, R * 1.1, R * 0.4, 0, 0, 7); g.stroke();
      }

      // sprite
      let img: HTMLImageElement | null = null;
      if (t.kind === 'pc' && t.characterId) {
        const c = this.view!.characters[t.characterId];
        img = c ? svgImage(`pc:${c.race}:${c.cls}:${JSON.stringify(c.appearance)}`, portraitSvg(c.race, c.cls, c.appearance)) : this.myCharSprite;
      } else {
        img = monsterImage(t.sprite || 'goblin');
      }
      g.save();
      if (t.dead) {
        g.globalAlpha = 0.45;
        g.filter = 'grayscale(.9)';
      }
      if (t.hidden && this.isGm) g.globalAlpha = 0.5;
      if (img?.complete && img.naturalWidth) {
        g.drawImage(img, X - R, Y - R * 1.15, R * 2, R * 2.3);
      } else {
        g.fillStyle = t.kind === 'pc' ? '#8a7a5a' : '#7a3a3a';
        g.beginPath(); g.arc(X, Y, R * 0.85, 0, 7); g.fill();
      }
      g.restore();

      // anel do dono (pc)
      if (t.kind === 'pc') {
        const owner = this.view!.players.find((p) => p.userId === t.ownerId);
        g.strokeStyle = owner?.color ?? '#e8b04b';
        g.lineWidth = 2.5;
        g.beginPath(); g.ellipse(X, Y + R * 0.75, R * 0.95, R * 0.36, 0, 0, 7); g.stroke();
      }

      // nome + barra
      const fs = Math.max(9, 11 / Math.max(0.8, this.cam.zoom));
      g.font = `${fs}px 'IM Fell English', serif`;
      g.textAlign = 'center';
      g.fillStyle = 'rgba(0,0,0,.7)';
      g.fillText(t.name, X + 1, Y - R - 12 + 1);
      g.fillStyle = t.dead ? '#8a8a8a' : t.kind === 'pc' ? '#e8d8b0' : '#d8b0a0';
      g.fillText(t.name, X, Y - R - 12);
      if (!t.dead && t.maxHp > 0 && (this.isGm || t.kind === 'pc' || this.view!.settings.showMonsterHp)) {
        const w = R * 1.8, hp = Math.max(0, Math.min(1, t.hp / t.maxHp));
        g.fillStyle = 'rgba(0,0,0,.6)';
        g.fillRect(X - w / 2, Y + R * 0.9, w, 5);
        g.fillStyle = hp > 0.5 ? '#4a9a4a' : hp > 0.25 ? '#c8a03a' : '#c03a2a';
        g.fillRect(X - w / 2, Y + R * 0.9, w * hp, 5);
      } else if (!t.dead && t.kind !== 'pc' && t.hpStatus && t.hpStatus !== 'Ileso') {
        g.font = `${fs - 2}px 'IM Fell English', serif`;
        g.fillStyle = '#e8a0a0';
        g.fillText(t.hpStatus, X, Y + R * 1.15);
      }
      if (t.hidden) {
        g.font = `${fs}px serif`;
        g.fillStyle = '#9a8aff';
        g.fillText('👁 escondido', X, Y + R * 1.3);
      }
    }

    // preview de caminho
    if (this.pathPreview.length) {
      g.fillStyle = 'rgba(232,216,176,.9)';
      for (const [x, y] of this.pathPreview) {
        g.beginPath(); g.arc((x + 0.5) * px, (y + 0.5) * px, 4, 0, 7); g.fill();
      }
    }
    // hover
    if (this.hovered) {
      const { x, y } = this.hovered;
      if (x >= 0 && y >= 0 && x < s.w && y < s.h) {
        g.strokeStyle = 'rgba(255,240,200,.55)';
        g.lineWidth = 1.5;
        g.strokeRect(x * px + 1, y * px + 1, px - 2, px - 2);
      }
    }
  }

  private drawFog(g: CanvasRenderingContext2D, s: SceneView, px: number, now: number) {
    const fc = this.fogCanvas;
    if (fc.width !== s.w) { fc.width = s.w; fc.height = s.h; }
    const f = this.fogCtx;
    const img = f.createImageData(s.w, s.h);
    const d = img.data;
    const flick = 0.03 * Math.sin(now / 300);
    if (this.isGm) {
      for (let i = 0; i < s.fog.length; i++) {
        d[i * 4 + 3] = s.fog[i] === '1' ? 0 : 140;
      }
    } else {
      for (let i = 0; i < s.fog.length; i++) {
        if (s.fog[i] !== '1') { d[i * 4 + 3] = 255; continue; }
        if (this.visArr[i]) { d[i * 4 + 3] = Math.floor(26 + flick * 300); continue; }
        d[i * 4 + 3] = 165;
      }
    }
    f.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(fc, 0, 0, s.w * px, s.h * px);
  }

  private drawLights(g: CanvasRenderingContext2D, s: SceneView, px: number, now: number) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    const t = now / 1000;
    for (const p of s.props) {
      const l = PROPS[p.kind].light;
      if (!l) continue;
      const flick = 0.85 + 0.15 * Math.sin(t * 7 + p.x * 3 + p.y);
      const X = (p.x + 0.5) * px, Y = (p.y + 0.5) * px;
      const r = l.r * px * flick;
      const grad = g.createRadialGradient(X, Y, r * 0.08, X, Y, r);
      const col = l.color;
      grad.addColorStop(0, hexA(col, 0.32));
      grad.addColorStop(0.5, hexA(col, 0.12));
      grad.addColorStop(1, hexA(col, 0));
      g.fillStyle = grad;
      g.fillRect(X - r, Y - r, r * 2, r * 2);
    }
    // tochas dos personagens: brilho quente ao redor dos PCs
    for (const tok of this.view!.tokens) {
      if (tok.kind !== 'pc' || tok.dead) continue;
      const a = this.anim.get(tok.id);
      const X = ((a?.x ?? tok.x) + 0.5) * px, Y = ((a?.y ?? tok.y) + 0.5) * px;
      const c = tok.characterId ? this.view!.characters[tok.characterId] : null;
      const r = (c ? personalVision(!!c && (c.race === 'elfo' || c.race === 'anao' || c.race === 'meioorc' || c.race === 'tiefling' || c.race === 'gnomo'), s.ambient) : 7) * px * 0.75;
      const grad = g.createRadialGradient(X, Y, r * 0.1, X, Y, r);
      grad.addColorStop(0, 'rgba(255,190,110,.16)');
      grad.addColorStop(0.6, 'rgba(255,170,90,.07)');
      grad.addColorStop(1, 'rgba(255,160,80,0)');
      g.fillStyle = grad;
      g.fillRect(X - r, Y - r, r * 2, r * 2);
    }
    g.restore();
  }

  private drawFx(g: CanvasRenderingContext2D, s: SceneView, px: number, now: number) {
    // brasas das fogueiras
    if (Math.random() < 0.35) {
      const fires = s.props.filter((p) => PROPS[p.kind].light);
      if (fires.length) {
        const p = fires[Math.floor(Math.random() * fires.length)];
        this.particles.push({
          x: (p.x + 0.5) * px + (Math.random() - 0.5) * 10,
          y: (p.y + 0.3) * px,
          vx: (Math.random() - 0.5) * 8, vy: -18 - Math.random() * 22,
          life: 0, max: 1.4 + Math.random(), size: 1 + Math.random() * 2, color: '#ffb35c',
        });
      }
      if (this.particles.length < 90 && Math.random() < 0.5) {
        this.particles.push({
          x: this.cam.x + (Math.random() - 0.5) * 700, y: this.cam.y + (Math.random() - 0.5) * 500,
          vx: (Math.random() - 0.5) * 6, vy: 4 + Math.random() * 6,
          life: 0, max: 4 + Math.random() * 4, size: 0.8 + Math.random() * 1.6, color: '#8a8a9a',
        });
      }
    }
    const dt = 1 / 60;
    this.particles = this.particles.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life > p.max) return false;
      const a = (1 - p.life / p.max) * 0.5;
      g.fillStyle = p.color + Math.floor(a * 255).toString(16).padStart(2, '0');
      g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill();
      return true;
    });
    // pings
    this.pings = this.pings.filter((p) => now - p.t0 < 2600);
    for (const p of this.pings) {
      const t = (now - p.t0) / 2600;
      for (let k = 0; k < 2; k++) {
        const tt = Math.min(1, t * 2 - k * 0.35);
        if (tt <= 0) continue;
        g.strokeStyle = hexA(p.color, (1 - tt) * 0.9);
        g.lineWidth = 3;
        g.beginPath(); g.arc((p.x + 0.5) * px, (p.y + 0.5) * px, tt * px * 1.6, 0, 7); g.stroke();
      }
      g.fillStyle = hexA(p.color, Math.max(0, 1 - t));
      g.font = `bold ${12 / Math.max(0.8, this.cam.zoom)}px sans-serif`;
      g.textAlign = 'center';
      g.fillText(p.author, (p.x + 0.5) * px, (p.y + 0.5) * px - px * 0.9 - t * 14);
    }
  }
}

const hexA = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
};
