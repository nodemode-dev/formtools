import { ApiError } from './api';
import { keyed } from './window-key';

export interface Provider { id: string; kind: 'preset' | 'custom'; name: string; base_url: string; model: string; key_ref: string }
export interface Preset { id: string; name: string; base_url: string; local: boolean }
export interface KeyView { id: string; present: boolean; last4: string | null; kept: 'keychain' | 'file' | null; error: string | null }
export interface ProviderState { providers: { active: string; list: Provider[] }; assistant: { enabled: boolean }; keys: KeyView[]; store: string; presets: Preset[] }
export interface AssistantReply { text: string; steps: Array<{ tool: string; command: string; ok: boolean }>; provider: string; model: string }

const listeners = new Set<(s: ProviderState) => void>();
let last: ProviderState | null = null;

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const init: RequestInit = body === undefined ? { method } : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  const res = await fetch(path, keyed(init));
  const out = await res.json().catch(() => null) as (T & { ok?: boolean; error?: string }) | null;
  if (!res.ok || out === null || out.ok === false) throw new ApiError(out?.error ?? `The engine answered ${res.status}.`, res.status);
  return out;
}

const told = (s: ProviderState): ProviderState => {
  last = s;
  for (const fn of listeners) fn(s);
  return s;
};

export const onProviders = (fn: (s: ProviderState) => void): void => { listeners.add(fn); if (last) fn(last); };
export const loadProviders = async (): Promise<ProviderState> => told(await call<ProviderState>('GET', '/api/providers'));
export const saveProviders = async (patch: { providers?: ProviderState['providers']; assistant?: { enabled: boolean } }): Promise<ProviderState> => told(await call<ProviderState>('PUT', '/api/providers', patch));
export const setProviderKey = async (id: string, key: string): Promise<ProviderState> => told(await call<ProviderState>('POST', '/api/providers/key', { id, key }));
export const providerModels = async (id: string): Promise<string[]> => (await call<{ models: Array<{ id: string }> }>('GET', `/api/providers/models?id=${encodeURIComponent(id)}`)).models.map((m) => m.id);
export const askAssistant = (question: string): Promise<AssistantReply> => call<AssistantReply>('POST', '/api/assistant', { question });
