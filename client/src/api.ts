const TOKEN_KEY = 'md_token';
const USER_KEY = 'md_user';

export interface User { id: string; username: string }
export interface CampaignSummary {
  id: string; owner_id: string; name: string; invite_code: string;
  isGm: boolean; members: number; character_id: string | null; char_name: string | null;
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getStoredUser = (): User | null => {
  try { return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null'); } catch { return null; }
};
export function setSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

// Em dev (Vite), fala direto com o servidor em :2580 — proxy de WS no dev
// server derruba o Vite inteiro quando uma conexão fecha abruptamente.
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? (import.meta.env.DEV ? 'http://localhost:2580' : '');

async function call<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = getToken();
  const res = await fetch(API_BASE + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error ?? `Erro ${res.status}`);
  return data as T;
}

export const api = {
  register: (username: string, password: string) => call<{ token: string; user: User }>('/api/register', 'POST', { username, password }),
  login: (username: string, password: string) => call<{ token: string; user: User }>('/api/login', 'POST', { username, password }),
  logout: () => call('/api/logout', 'POST'),
  me: () => call<{ user: User }>('/api/me'),
  characters: () => call<{ characters: import('@dnd/shared').CharacterSheet[] }>('/api/characters'),
  createCharacter: (sheet: unknown) => call<{ character: import('@dnd/shared').CharacterSheet }>('/api/characters', 'POST', sheet),
  updateCharacter: (id: string, sheet: unknown) => call<{ character: import('@dnd/shared').CharacterSheet }>(`/api/characters/${id}`, 'PUT', sheet),
  deleteCharacter: (id: string) => call(`/api/characters/${id}`, 'DELETE'),
  campaigns: () => call<{ campaigns: CampaignSummary[] }>('/api/campaigns'),
  createCampaign: (name: string) => call<{ campaign: CampaignSummary }>('/api/campaigns', 'POST', { name }),
  joinCampaign: (code: string) => call<{ campaign: CampaignSummary }>('/api/campaigns/join', 'POST', { code }),
  setCharacter: (campaignId: string, characterId: string | null) => call(`/api/campaigns/${campaignId}/character`, 'POST', { characterId }),
  leaveCampaign: (id: string) => call(`/api/campaigns/${id}/leave`, 'POST'),
  deleteCampaign: (id: string) => call(`/api/campaigns/${id}`, 'DELETE'),
  room: (campaignId: string) => call<{ roomId: string; isGm: boolean; name: string }>(`/api/campaigns/${campaignId}/room`, 'POST'),
};
