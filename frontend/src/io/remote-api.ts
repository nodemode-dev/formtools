import { ApiError, socketTo, type Job } from './api';
import { keyed } from './window-key';

export type RemoteRight = 'view' | 'control' | 'files';
export interface RemoteProgram { installed: boolean; path: string | null; source: 'env' | 'fetched' | null; version: string; available: boolean; fetching: boolean; error: string | null; from: string; cannot: Partial<Record<'share' | 'control' | 'files' | 'view', string>> }
export interface RemoteFile { name: string; size: string; program: boolean; folder: string }
export interface RemoteAsk { id: string; right: RemoteRight; name: string; address: string; file: RemoteFile | null; seconds: number }
export interface RemoteTransfer { key: number; name: string; state: 'running' | 'sent' | 'saved' | 'stopped'; sending: boolean; done: number; total: number; path: string; reason: string }
export interface RemoteSession {
  role: 'share' | 'view';
  phase: 'starting' | 'waiting' | 'connected' | 'stopping' | 'ended';
  addresses: string[];
  code: string;
  window: string;
  peer: { name: string; address: string } | null;
  rights: RemoteRight[];
  asks: RemoteAsk[];
  asked: RemoteRight[];
  transfers: RemoteTransfer[];
  message: string;
  notice: string;
  notices: number;
  failed: boolean;
  started: number;
}
export interface RemoteState { at: number; program: RemoteProgram; session: RemoteSession | null }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/remote${path}`, keyed(init));
  const body = await res.json().catch(() => null) as (T & { ok?: boolean; error?: string }) | null;
  if (!res.ok || body === null || body.ok === false) throw new ApiError(body?.error ?? `The engine answered ${res.status}.`, res.status);
  return body;
}

const post = <T>(path: string, body: unknown = {}): Promise<T> => request<T>(path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const remoteApi = {
  status: () => request<RemoteState>('/status'),
  install: () => post<Job>('/install'),
  share: () => post<RemoteState>('/share'),
  view: (address: string, code: string) => post<RemoteState>('/view', { address, code }),
  answer: (id: string, allow: boolean) => post<RemoteState>('/answer', { id, allow }),
  ask: (right: RemoteRight) => post<RemoteState>('/ask', { right }),
  take: (right: RemoteRight) => post<RemoteState>('/take', { right }),
  file: (path: string) => post<RemoteState>('/file', { path }),
  stop: () => post<RemoteState>('/stop'),
};

export class RemoteStream {
  private ws: WebSocket | null = null;
  private delay = 500;

  constructor(private readonly onState: (s: RemoteState) => void, private readonly onLost: () => void) {}

  open(): void {
    if (this.ws) return;
    const ws = socketTo('/remote/stream');
    this.ws = ws;
    ws.onmessage = (ev) => {
      this.delay = 500;
      try { this.onState(JSON.parse(String(ev.data)) as RemoteState); } catch (e) { console.error('formtools: a Remote Help message could not be shown', e); }
    };
    ws.onclose = () => {
      this.ws = null;
      this.onLost();
      window.setTimeout(() => this.open(), this.delay);
      this.delay = Math.min(this.delay * 2, 10000);
    };
  }
}
