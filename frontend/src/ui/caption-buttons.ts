import { q, setClass, setHidden, setTitle } from './dom';
import { icon } from './icons';

/** Windows and Linux in the desktop app draw their own title bar (contract C4): the shell builds the window without the
 *  system's frame and says so in `__FORMTOOLS_TITLEBAR` before the page runs, and the title bar carries Minimize,
 *  Maximize or Restore and Close at its right end, a drag on its empty parts, a double click that maximizes and resize
 *  edges on every side. On Linux, Use the Desktop's Title Bar is kept by the shell and read when the window is built;
 *  the menus then sit in their own row under the desktop's title bar. macOS keeps its own frame and traffic lights (its
 *  menus are the system's). Close goes through the window's close request. */
type TitleBarHost = Window & { __FORMTOOLS_TITLEBAR?: string };
export const titleBarMode = (): string => (window as TitleBarHost).__FORMTOOLS_TITLEBAR ?? '';
export const wantsCustomTitleBar = (): boolean => '__TAURI_INTERNALS__' in window && !/Mac/.test(navigator.platform) && titleBarMode() !== 'desktop';
export const linuxDesktop = (): boolean => '__TAURI_INTERNALS__' in window && /Linux/.test(navigator.platform) && !/Android/.test(navigator.userAgent);

/** Linux: the desktop's title bar on or off. The shell keeps the choice for every later start and puts the frame on or
 *  takes it off now; the page follows from what the shell answers. */
export async function setDesktopTitleBar(on: boolean): Promise<boolean> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const out = await invoke<{ desktop: boolean }>('titlebar_set', { desktop: on });
    (window as TitleBarHost).__FORMTOOLS_TITLEBAR = out.desktop ? 'desktop' : 'own';
    return out.desktop;
  } catch {
    return titleBarMode() === 'desktop';
  }
}

/** macOS in the desktop app: the window's title bar is an overlay (src-tauri/src/main.rs), so the page's own title bar
 *  row is the window's title row: the traffic lights sit at its left, and its empty parts drag the window and zoom it
 *  on a double click through Tauri's drag regions. */
export const wantsOverlayTitleBar = (): boolean => '__TAURI_INTERNALS__' in window && /Mac/.test(navigator.platform);

type Win = ReturnType<typeof import('@tauri-apps/api/window').getCurrentWindow>;

export class CaptionButtons {
  private readonly box = document.createElement('div');
  private readonly edges = document.createElement('div');
  private win: Promise<Win> | null = null;
  private on = false;
  private maximized = false;

  constructor(private readonly header: HTMLElement) {
    this.box.className = 'cv-caption';
    this.box.hidden = true;
    this.edges.className = 'cv-resize-edges';
    this.edges.hidden = true;
    for (const dir of ['North', 'South', 'East', 'West', 'NorthEast', 'NorthWest', 'SouthEast', 'SouthWest'] as const) {
      const edge = document.createElement('div');
      edge.className = `cv-resize-edge is-${dir.toLowerCase()}`;
      edge.addEventListener('pointerdown', (e) => { if (e.button === 0 && !this.maximized) { e.preventDefault(); void this.use((w) => w.startResizeDragging(dir)); } });
      this.edges.appendChild(edge);
    }
    document.body.appendChild(this.edges);
    this.box.innerHTML =
      `<button class="cv-caption-btn" type="button" data-cap="min" title="Minimize" aria-label="Minimize">${icon('capMin', 16)}</button>` +
      `<button class="cv-caption-btn" type="button" data-cap="max" title="Maximize" aria-label="Maximize">${icon('capMax', 16)}</button>` +
      `<button class="cv-caption-btn is-close" type="button" data-cap="close" title="Close" aria-label="Close">${icon('close', 16)}</button>`;
    header.append(this.box);
    if (wantsOverlayTitleBar()) {
      document.documentElement.classList.add('has-overlay-titlebar');
      for (const n of [header, ...header.querySelectorAll('.cv-tb-doc, .cv-tb-app, .cv-zoom, .cv-title-tools')]) n.setAttribute('data-tauri-drag-region', '');
    }
    this.box.addEventListener('click', (e) => {
      const b = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-cap]') : null;
      if (b) void this.act(b.dataset.cap ?? '');
    });
    header.addEventListener('pointerdown', (e) => { if (this.on && e.button === 0 && this.empty(e) && e.detail === 1) void this.use((w) => w.startDragging()); });
    header.addEventListener('dblclick', (e) => { if (this.on && this.empty(e)) void this.act('max'); });
    window.addEventListener('resize', () => { if (this.on) void this.look(); });
    this.sync();
  }

  get active(): boolean { return this.on; }

  /** Called once at start and when Linux's Use the Desktop's Title Bar changes; the shell has already set the frame. */
  sync(): void {
    const want = wantsCustomTitleBar();
    setClass(document.documentElement, 'has-desktop-titlebar', titleBarMode() === 'desktop' && linuxDesktop());
    if (want === this.on) return;
    this.on = want;
    setHidden(this.box, !want);
    setHidden(this.edges, !want);
    setClass(document.documentElement, 'has-caption-buttons', want);
    if (want) void this.look();
  }

  private empty(e: Event): boolean {
    const t = e.target;
    return t === this.header || (t instanceof HTMLElement && (t.classList.contains('cv-menubar') || t.classList.contains('cv-zoom')));
  }

  private async use<T>(run: (w: Win) => Promise<T>): Promise<T | undefined> {
    try {
      this.win ??= import('@tauri-apps/api/window').then((m) => m.getCurrentWindow());
      return await run(await this.win);
    } catch { return undefined; }
  }

  private async act(what: string): Promise<void> {
    if (what === 'min') await this.use((w) => w.minimize());
    else if (what === 'max') { await this.use((w) => w.toggleMaximize()); await this.look(); }
    else if (what === 'close') await this.use((w) => w.close());
  }

  /** The Maximize button shows Restore while the window is maximized. */
  private async look(): Promise<void> {
    const now = !!(await this.use((w) => w.isMaximized()));
    if (now === this.maximized && this.box.dataset.shown) return;
    this.maximized = now;
    this.box.dataset.shown = '1';
    const b = q<HTMLElement>(this.box, '[data-cap="max"]');
    b.innerHTML = icon(now ? 'capRestore' : 'capMax', 16);
    setTitle(b, now ? 'Restore' : 'Maximize');
    b.setAttribute('aria-label', now ? 'Restore' : 'Maximize');
  }
}
