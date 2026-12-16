/** The Android app's side of the window (contract C5): the shell injects `window.__FORM_PLATFORM__` at document start
 *  (os android, form desktop, tablet or phone, and again when the window or its input devices change) and offers
 *  `FormtoolsAndroid` for Android's save sheet, Android's own file picker and Termux. Files other apps hand to formtools
 *  arrive through `window.__formtoolsOpen`. */

export interface FormPlatform { os: string; form: 'desktop' | 'tablet' | 'phone' }
interface Bridge {
  save(token: string, path: string, name: string, mime: string): void;
  saveData(token: string, name: string, mime: string, base64: string): void;
  pick(token: string, multiple: boolean): void;
  inbox(token: string): void;
  termuxProbe(token: string): void;
  termuxAllow(token: string): void;
  termuxStart(token: string, id: string): void;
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
  const n = await androidSaveAll(paths);
  return `${n} of ${paths.length} files saved.`;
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
