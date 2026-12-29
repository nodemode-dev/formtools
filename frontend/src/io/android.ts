/** The Android app's side of the window (contract C5): the shell injects `window.__FORM_PLATFORM__` at document start
 *  (os android, form desktop, tablet or phone, and again when the window or its input devices change) and offers
 *  `FormtoolsAndroid` for Android's save sheet, Android's own file picker and Termux. Files other apps hand to formtools
 *  arrive through `window.__formtoolsOpen`. */

import { toast } from '../ui/toast';
import { api } from './api';

export interface FormPlatform { os: string; form: 'desktop' | 'tablet' | 'phone' }
interface Bridge {
  save(token: string, path: string, name: string, mime: string): void;
  saveData(token: string, name: string, mime: string, base64: string): void;
  pick(token: string, multiple: boolean): void;
  inbox(token: string): void;
  termuxProbe(token: string): void;
  termuxAllow(token: string): void;
  termuxStart(token: string, id: string): void;
  filesAccess(token: string): void;
  filesAllow(token: string): void;
  scan?(paths: string): void;
}
type Host = Window & { __FORM_PLATFORM__?: Partial<FormPlatform>; FormtoolsAndroid?: Bridge; __formtoolsAndroidDone?: (token: string, text: string) => void; __formtoolsOpen?: (paths: string[]) => void };

const host = window as Host;
const waiting = new Map<string, (text: string) => void>();
let serial = 0;

export function platform(): FormPlatform {
  const p = host.__FORM_PLATFORM__, form = p?.form === 'tablet' || p?.form === 'phone' ? p.form : 'desktop';
  return { os: typeof p?.os === 'string' ? p.os : 'desktop', form };
}

export const onAndroid = (): boolean => platform().os === 'android';

/** `data-os` and `data-form` on the root pick the layout (styles/android.css). The boot script in index.html sets them
 *  before the first paint; this keeps them in step when the shell reports a new form factor. */
export function applyPlatform(): void {
  const set = (): void => {
    const p = platform(), root = document.documentElement;
    if (root.dataset.os !== p.os) root.dataset.os = p.os;
    if (root.dataset.form !== p.form) root.dataset.form = p.form;
  };
  set();
  window.addEventListener('form-platform', set);
}

host.__formtoolsAndroidDone = (token, text) => { const done = waiting.get(token); waiting.delete(token); done?.(text); };

function ask(call: ((token: string) => void) | undefined, empty = ''): Promise<string> {
  if (!call) return Promise.resolve(empty);
  const token = `t${++serial}`;
  return new Promise((resolve) => { waiting.set(token, resolve); call(token); });
}

/** Android's save sheet for a file the engine wrote: the name it was saved under, or '' when the person cancelled. */
export function androidSave(path: string, name: string, mime = ''): Promise<string> {
  const b = host.FormtoolsAndroid;
  return ask(b ? (token) => b.save(token, path, name, mime) : undefined);
}

/** A file formtools wrote outside the app's own folder is in shared storage, where the person can already find it. */
const sharedCheck = async (): Promise<(path: string) => boolean> => {
  const home = await api.home().catch(() => null);
  return (path) => !!home?.android && !path.startsWith(`${home.home}/`);
};

/** Tells the media scanner about shared files, so the Gallery shows them. */
const scan = (paths: string[]): void => { if (paths.length) host.FormtoolsAndroid?.scan?.(JSON.stringify(paths)); };

/** After a write: says where a shared file is, and opens the save sheet for one inside the app. */
export async function androidKeep(path: string, name: string): Promise<void> {
  if ((await sharedCheck())(path)) { scan([path]); toast(`Saved to ${path}.`); }
  else await androidSave(path, name);
}

/** Android's settings page for "All files access"; whether it is on when the person comes back. */
export const androidFilesAllow = (): Promise<boolean> => { const b = host.FormtoolsAndroid; return ask(b ? (token) => b.filesAllow(token) : undefined).then((said) => said === 'yes'); };

/** Android: the files a batch wrote into the app's storage, each through the save sheet in turn; a cancelled sheet ends
 *  the round. The number saved. */
export async function androidSaveAll(paths: string[]): Promise<number> {
  let saved = 0;
  for (const path of paths) {
    if (!(await androidSave(path, path.split(/[\\/]/).pop() ?? 'file'))) break;
    saved++;
  }
  return saved;
}

const savedJobs = new Set<string>();

/** Android: a finished batch job's outputs through the save sheet, once per job. The sentence to show, or '' when there
 *  is nothing to save or this is not Android. */
export async function androidSaveJob(job: { id: string; state: string; result: unknown }): Promise<string> {
  if (!onAndroid() || job.state !== 'done' || savedJobs.has(job.id)) return '';
  const out = (job.result as { outputs?: unknown } | null)?.outputs;
  const paths = Array.isArray(out) ? out.filter((p): p is string => typeof p === 'string') : [];
  if (!paths.length) return '';
  savedJobs.add(job.id);
  const shared = await sharedCheck();
  const own = paths.filter((p) => !shared(p)), kept = paths.filter(shared);
  scan(kept);
  const n = await androidSaveAll(own);
  const files = (count: number): string => (count === 1 ? 'file' : 'files');
  const folders = [...new Set(kept.map((p) => p.replace(/\/[^/]+$/, '')))];
  const there = kept.length ? `${kept.length} ${files(kept.length)} saved in ${folders.length === 1 ? folders[0] : `${folders.length} folders`}.` : '';
  return [there, own.length ? `${n} of ${own.length} ${files(own.length)} saved.` : ''].filter(Boolean).join(' ');
}

/** Android's save sheet for a file the window made (a snapshot, a sums file). */
export async function androidSaveBlob(blob: Blob, name: string): Promise<string> {
  const b = host.FormtoolsAndroid;
  if (!b) return '';
  const data = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? '').replace(/^data:[^,]*,/, ''));
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });
  return data ? ask((token) => b.saveData(token, name, blob.type || '', data)) : '';
}

/** Android's own file picker: the picked files, copied into the app's Inbox, as engine paths. */
export async function androidPick(multiple: boolean): Promise<string[]> {
  const b = host.FormtoolsAndroid;
  const said = await ask(b ? (token) => b.pick(token, multiple) : undefined, '[]');
  try {
    const paths = JSON.parse(said) as unknown;
    return Array.isArray(paths) ? paths.filter((p): p is string => typeof p === 'string') : [];
  } catch { return []; }
}

/** The folder files from other apps are copied into. */
export const androidInbox = (): Promise<string> => { const b = host.FormtoolsAndroid; return ask(b ? (token) => b.inbox(token) : undefined); };

/** Termux as the shell's shared bridge reports it (contract C3): installed, whether this app may run commands there,
 *  whether Termux answered, the agents found on its PATH, and the setup steps still to do. */
export interface TermuxAgent { id: string; program: string; label: string }
export interface TermuxState { installed: boolean; permitted: boolean; answered: boolean; agents: TermuxAgent[]; steps: string[]; note: string }
const NO_TERMUX: TermuxState = { installed: false, permitted: false, answered: false, agents: [], steps: [], note: '' };

function termuxState(text: string): TermuxState {
  try {
    const s = JSON.parse(text) as Partial<TermuxState>;
    return {
      installed: s.installed === true, permitted: s.permitted === true, answered: s.answered === true,
      agents: Array.isArray(s.agents) ? s.agents.filter((a): a is TermuxAgent => !!a && typeof a.id === 'string' && typeof a.label === 'string') : [],
      steps: Array.isArray(s.steps) ? s.steps.filter((x): x is string => typeof x === 'string') : [], note: typeof s.note === 'string' ? s.note : '',
    };
  } catch { return NO_TERMUX; }
}

export const termuxCheck = (): Promise<TermuxState> => { const b = host.FormtoolsAndroid; return ask(b ? (token) => b.termuxProbe(token) : undefined).then(termuxState); };
export const termuxAllow = (): Promise<boolean> => { const b = host.FormtoolsAndroid; return ask(b ? (token) => b.termuxAllow(token) : undefined).then((said) => said === 'yes'); };
export const termuxRun = (id: string): Promise<boolean> => { const b = host.FormtoolsAndroid; return ask(b ? (token) => b.termuxStart(token, id) : undefined).then((said) => said === 'ok'); };

/** Files handed to formtools by another app, each time some arrive. */
export function listenAndroid(open: (paths: string[]) => void): void {
  if (!onAndroid()) return;
  host.__formtoolsOpen = (paths) => { if (Array.isArray(paths) && paths.length) open(paths.filter((p) => typeof p === 'string')); };
}
