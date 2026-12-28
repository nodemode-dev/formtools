import type { RemoteRight } from '../../io/remote-api';
import { el, q, setClass, setText } from '../dom';

const BUTTONS = ['left', 'middle', 'right', 'back', 'forward'] as const;
const NOTCH = 100;
const TILE = 1;
const SHAPE = 2;
const SIDE = 8192;
const PIXELS = 8192 * 4320;
const fits = (width: number, height: number): boolean => [width, height].every((n) => Number.isInteger(n) && n > 0 && n <= SIDE) && width * height <= PIXELS;
const KEYS = /^(Key[A-Z]|Digit\d|F([1-9]|1\d|2[0-4])|Arrow(Up|Down|Left|Right)|(Control|Shift|Alt|Meta)(Left|Right)|Numpad(\d|Divide|Multiply|Subtract|Add|Enter|Decimal|Equal|Comma)|Enter|Escape|Backspace|Tab|Space|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash|CapsLock|PrintScreen|ScrollLock|Pause|Insert|Home|End|PageUp|PageDown|Delete|NumLock|IntlBackslash|IntlRo|IntlYen|KanaMode|Convert|NonConvert|Lang[12]|ContextMenu|AudioVolume(Mute|Up|Down))$/;

export interface RemoteDisplay { index: number; name: string; width: number; height: number; primary: boolean }

type Said =
  | { type: 'right'; right: RemoteRight; given: boolean }
  | { type: 'displays'; displays: RemoteDisplay[] }
  | { type: 'start'; seq: number; display: number; width: number; height: number }
  | { type: 'end'; seq: number }
  | { type: 'cursor'; x: number; y: number; visible: boolean }
  | { type: 'ended' };

export class RemoteScreen {
  readonly root = el<HTMLElement>(`<div class="ft-rscreen is-fit">
      <div class="ft-rscreen-box"><canvas class="ft-rscreen-canvas" tabindex="0" role="application" aria-label="The other computer's screen" width="16" height="9"></canvas><canvas class="ft-rscreen-pointer" aria-hidden="true" width="1" height="1"></canvas></div>
      <p class="ft-rscreen-msg"></p>
    </div>`);
  onRefused: (text: string) => void = () => undefined;
  onDisplays: (list: RemoteDisplay[], shown: number) => void = () => undefined;
  private readonly box = q(this.root, '.ft-rscreen-box');
  private readonly canvas = q<HTMLCanvasElement>(this.root, '.ft-rscreen-canvas');
  private readonly ctx = this.canvas.getContext('2d');
  private readonly pointer = q<HTMLCanvasElement>(this.root, '.ft-rscreen-pointer');
  private hot = { x: 0, y: 0 };
  private readonly held = new Set<string>();
  private control = false;
  private at: { x: number; y: number } | null = null;
  private due = 0;
  private painted = false;
  private url = '';
  private refused = '';
  private ws: WebSocket | null = null;
  private work: Promise<void> = Promise.resolve();
  private displays: RemoteDisplay[] = [];
  private shown = 0;

  constructor() {
    const c = this.canvas;
    c.addEventListener('focus', () => setClass(this.root, 'is-focused', true));
    c.addEventListener('blur', () => { setClass(this.root, 'is-focused', false); this.release(); });
    window.addEventListener('blur', () => this.release());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.release(); });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointermove', (e) => { if (this.active) this.move(e); });
    c.addEventListener('pointerdown', (e) => {
      const was = this.active;
      e.preventDefault();
      c.focus({ preventScroll: true });
      if (!was) return;
      c.setPointerCapture(e.pointerId);
      this.move(e, true);
      this.press(`b:${BUTTONS[e.button] ?? 'left'}`, true);
    });
    c.addEventListener('pointerup', (e) => {
      const id = `b:${BUTTONS[e.button] ?? 'left'}`;
      if (!this.held.has(id)) return;
      this.move(e, true);
      this.press(id, false);
    });
    c.addEventListener('pointercancel', () => this.release());
    c.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      const unit = e.deltaMode === 0 ? NOTCH : e.deltaMode === 1 ? 3 : 1;
      this.send({ type: 'wheel', dx: e.deltaX / unit, dy: e.deltaY / unit });
    }, { passive: false });
    c.addEventListener('keydown', (e) => {
      if (e.shiftKey && e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); this.release(); c.blur(); return; }
      if (!this.active) return;
      e.preventDefault();
      e.stopPropagation();
      if (!KEYS.test(e.code)) return;
      this.press(`k:${e.code}`, true);
    });
    c.addEventListener('keyup', (e) => {
      if (!this.held.has(`k:${e.code}`)) return;
      e.preventDefault();
      e.stopPropagation();
      this.press(`k:${e.code}`, false);
      if (e.key === 'Meta') this.release();
    });
  }

  private get active(): boolean { return this.control && document.activeElement === this.canvas && document.hasFocus(); }

  connect(url: string): void {
    if (url === this.url || (url && url === this.refused)) return;
    this.url = url;
    const old = this.ws;
    this.ws = null;
    old?.close();
    if (url) this.open(); else this.clear();
  }

  setFit(fit: boolean): void { setClass(this.root, 'is-fit', fit); }

  setControl(on: boolean): void {
    if (this.control === on) return;
    if (!on) this.release();
    this.control = on;
    setClass(this.root, 'is-control', on);
  }

  setMessage(text: string): void { setText(q(this.root, '.ft-rscreen-msg'), this.painted ? '' : text); }

  pick(display: number): void { this.send({ type: 'pick', display }); }

  clear(): void {
    this.displays = [];
    this.onDisplays([], 0);
    this.pointer.hidden = true;
    if (!this.painted) return;
    this.painted = false;
    this.canvas.width = 16;
    this.canvas.height = 9;
    setClass(this.root, 'has-picture', false);
  }

  private open(): void {
    const url = this.url;
    const ws = new WebSocket(url);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    this.work = Promise.resolve();
    ws.onmessage = (ev) => {
      const data: unknown = ev.data;
      this.work = this.work.then(async () => {
        if (this.ws !== ws) return;
        if (data instanceof ArrayBuffer) await this.picture(data);
        else this.said(JSON.parse(String(data)) as Said);
      }).catch((e) => console.error('formtools: a part of the other screen could not be drawn', e));
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      window.setTimeout(() => { if (this.url === url && !this.ws) this.open(); }, 1000);
    };
  }

  private said(m: Said): void {
    if (m.type === 'start') {
      if (!fits(m.width, m.height)) { this.refuse(m.width, m.height); return; }
      if (this.canvas.width !== m.width || this.canvas.height !== m.height) {
        this.canvas.width = m.width;
        this.canvas.height = m.height;
        this.box.style.setProperty('--rw', String(m.width));
        this.box.style.setProperty('--rh', String(m.height));
      }
      if (this.shown !== m.display) { this.shown = m.display; this.onDisplays(this.displays, this.shown); }
    } else if (m.type === 'end') {
      if (!this.painted) { this.painted = true; setClass(this.root, 'has-picture', true); setText(q(this.root, '.ft-rscreen-msg'), ''); }
      this.send({ type: 'seen', seq: m.seq });
    } else if (m.type === 'displays') {
      this.displays = m.displays;
      this.onDisplays(m.displays, this.shown);
    } else if (m.type === 'cursor') {
      this.pointer.hidden = !m.visible;
      this.pointer.style.setProperty('--px', String(m.x - this.hot.x));
      this.pointer.style.setProperty('--py', String(m.y - this.hot.y));
    } else if (m.type === 'right' && m.right === 'view' && !m.given) this.clear();
  }

  private refuse(width: number, height: number): void {
    this.refused = this.url;
    this.connect('');
    this.onRefused(`Remote Help was stopped: the other computer announced a screen of ${Number(width)} x ${Number(height)} pixels. formtools shows at most ${SIDE} on a side and ${Math.floor(PIXELS / 1e6)} million in all.`);
  }

  private async picture(data: ArrayBuffer): Promise<void> {
    const view = new DataView(data);
    const kind = view.getUint8(0);
    if (kind === TILE) {
      const [x, y] = [view.getUint16(5), view.getUint16(7)];
      if (x + view.getUint16(9) > this.canvas.width || y + view.getUint16(11) > this.canvas.height) return;
      const bitmap = await createImageBitmap(new Blob([data.slice(14)], { type: view.getUint8(13) === 0 ? 'image/png' : 'image/jpeg' }));
      this.ctx?.drawImage(bitmap, x, y);
      bitmap.close();
    } else if (kind === SHAPE) {
      const bitmap = await createImageBitmap(new Blob([data.slice(9)], { type: 'image/png' }));
      this.hot = { x: view.getUint16(5), y: view.getUint16(7) };
      this.pointer.width = bitmap.width;
      this.pointer.height = bitmap.height;
      this.pointer.style.setProperty('--pw', String(bitmap.width));
      this.pointer.style.setProperty('--ph', String(bitmap.height));
      this.pointer.getContext('2d')?.drawImage(bitmap, 0, 0);
      bitmap.close();
    }
  }

  private send(message: Record<string, unknown>): void { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message)); }

  private move(e: PointerEvent, now = false): void {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.at = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    if (now) { this.flush(); return; }
    if (!this.due) this.due = requestAnimationFrame(() => this.flush());
  }

  private flush(): void {
    if (this.due) cancelAnimationFrame(this.due);
    this.due = 0;
    if (this.at && this.active) this.send({ type: 'pointer', ...this.at });
    this.at = null;
  }

  private press(id: string, down: boolean): void {
    if (down) this.held.add(id); else this.held.delete(id);
    const name = id.slice(2);
    this.send(id.startsWith('k:') ? { type: 'key', key: name, down } : { type: 'button', button: name, down });
  }

  private release(): void {
    if (!this.control) return;
    this.at = null;
    this.held.clear();
    this.send({ type: 'release' });
  }
}
