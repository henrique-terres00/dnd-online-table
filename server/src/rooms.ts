import { matchMaker } from '@colyseus/core';

const active = new Map<string, string>();
const creating = new Map<string, Promise<string>>();

export function activeRoom(campaignId: string): string | null {
  return active.get(campaignId) ?? null;
}

export async function ensureRoom(campaignId: string): Promise<string> {
  const known = active.get(campaignId);
  if (known) {
    try {
      await matchMaker.getRoomById(known);
      return known;
    } catch {
      active.delete(campaignId);
    }
  }
  const pending = creating.get(campaignId);
  if (pending) return pending;
  const p = matchMaker
    .createRoom('mesa', { campaignId })
    .then((room) => {
      active.set(campaignId, room.roomId);
      return room.roomId;
    })
    .finally(() => creating.delete(campaignId));
  creating.set(campaignId, p);
  return p;
}

export function roomDisposed(campaignId: string): void {
  active.delete(campaignId);
}
