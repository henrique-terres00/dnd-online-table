import { Client, Room } from '@colyseus/sdk';
import { getToken } from './api';
import type { LogEntry, RollEvent, SceneView, TableView } from '@dnd/shared';

export type ConnStatus = 'desconectado' | 'conectando' | 'conectado' | 'reconectando';

export interface NetEvents {
  onRoll?: (r: RollEvent) => void;
  onBanner?: (b: { title: string; subtitle: string; sprite: string }) => void;
  onNarrate?: (n: { text: string; title?: string }) => void;
  onPing?: (p: { x: number; y: number; color: string; author: string }) => void;
  onSfx?: (k: string) => void;
  onToast?: (t: { text: string; tone: string }) => void;
  onStatus?: (s: ConnStatus) => void;
}

/** Conexão com a mesa. `version` sobe a cada atualização para o React rerenderizar. */
export class NetSession {
  room: Room | null = null;
  view: TableView | null = null;
  scene: SceneView | null = null;
  log: LogEntry[] = [];
  status: ConnStatus = 'desconectado';
  version = 0;
  private listeners = new Set<() => void>();
  private handlers: NetEvents = {};

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  };
  private bump() { this.version++; this.listeners.forEach((f) => f()); }
  setHandlers(h: NetEvents) { this.handlers = h; }
  private setStatus(s: ConnStatus) { this.status = s; this.handlers.onStatus?.(s); this.bump(); }

  async connect(roomId: string, campaignId: string) {
    this.disconnect();
    this.setStatus('conectando');
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const endpoint = (import.meta.env.VITE_SERVER_URL as string | undefined) ?? (import.meta.env.DEV ? 'ws://localhost:2580' : `${proto}://${location.host}`);
    const client = new Client(endpoint);
    client.auth.token = getToken() ?? '';
    try {
      this.room = await client.joinById(roomId, { campaignId });
    } catch (e) {
      this.setStatus('desconectado');
      throw e;
    }
    const room = this.room;
    room.onMessage('view', (v: TableView) => { this.view = v; this.bump(); });
    room.onMessage('scene', (s: SceneView) => { this.scene = s; this.bump(); });
    room.onMessage('log', (l: LogEntry[]) => { this.log = l; this.bump(); });
    room.onMessage('logAppend', (e: LogEntry) => { this.log.push(e); if (this.log.length > 400) this.log.splice(0, 100); this.bump(); });
    room.onMessage('roll', (r: RollEvent) => this.handlers.onRoll?.(r));
    room.onMessage('banner', (b) => this.handlers.onBanner?.(b));
    room.onMessage('narrate', (n) => this.handlers.onNarrate?.(n));
    room.onMessage('ping', (p) => this.handlers.onPing?.(p));
    room.onMessage('sfx', (s: { kind: string }) => this.handlers.onSfx?.(s.kind));
    room.onMessage('toast', (t) => this.handlers.onToast?.(t));
    room.onDrop(() => this.setStatus('reconectando'));
    room.onReconnect(() => this.setStatus('conectado'));
    room.onLeave(() => this.setStatus('desconectado'));
    room.onReconnect(() => room.send('sync', {}));
    room.send('sync', {});
    this.setStatus('conectado');
  }

  send<T extends keyof import('@dnd/shared').ClientMessages>(type: T, payload: import('@dnd/shared').ClientMessages[T]) {
    this.room?.send(type, payload);
  }
  sendRaw(type: string, payload?: unknown) {
    (this.room as Room | null)?.send(type, payload);
  }

  disconnect() {
    this.room?.leave(true).catch(() => undefined);
    this.room = null;
    this.view = null;
    this.scene = null;
    this.status = 'desconectado';
  }

  get snapshot() { return this.version; }
}
