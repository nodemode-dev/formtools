import { el, isMac, q, setClass, setDisabled, setText } from './dom';
import { icon } from './icons';
import type { Commands } from './commands';

export type MenuItem = string | '-' | SubMenu;
export interface SubMenu { label: string; items: MenuItem[] }
export interface MenuDef { label: string; items: MenuItem[] }

interface Row { id: string; node: HTMLButtonElement }

const MENU_SHARE = 0.75, MENU_PAD = 4;
const menuCap = (top: number): number => Math.max(0, Math.min(Math.floor(window.innerHeight * MENU_SHARE), Math.floor(window.innerHeight - top - MENU_PAD)));

class Popup {
  readonly panel = el<HTMLDivElement>('<div class="cv-menu" role="menu" hidden><div class="cv-menu-list" role="none"></div><div class="cv-menu-more" aria-hidden="true"><svg viewBox="0 0 12 8"><path d="M1.5 1.5 6 6l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>');
  private readonly list = q<HTMLDivElement>(this.panel, '.cv-menu-list');
  private rows: Row[] = [];
  private subs: Array<{ node: HTMLButtonElement; pop: Popup }> = [];
  private openSub: { node: HTMLButtonElement; pop: Popup } | null = null;
  private floor: number | null = null;
  private subTop = 0;

  constructor(private readonly commands: Commands, items: MenuItem[], private readonly done: () => void, overlay?: HTMLElement) {
    this.list.addEventListener('scroll', () => { if (this.list.scrollTop !== this.subTop) this.closeSub(); this.showMore(); }, { passive: true });
    for (const item of items) {
      if (item === '-') { this.list.appendChild(el('<div class="cv-menu-sep"></div>')); continue; }
      if (typeof item === 'object') {
        const node = el<HTMLButtonElement>(`<button class="cv-menu-item cv-menu-sub" role="menuitem" aria-haspopup="menu" aria-expanded="false" type="button"><span class="cv-menu-check"></span><span class="cv-menu-label"></span><span class="cv-menu-keys">${icon('chevronRight', 12)}</span></button>`);
        setText(q(node, '.cv-menu-label'), item.label);
        const sub = { node, pop: new Popup(commands, item.items, done, overlay) };
        overlay?.appendChild(sub.pop.panel);
        node.addEventListener('pointerenter', () => this.showSub(sub, false));
        node.addEventListener('click', (e) => this.showSub(sub, e.detail === 0));
        this.subs.push(sub);
        this.list.appendChild(node);
        continue;
      }
      const cmd = commands.get(item);
      if (!cmd) continue;
      const node = el<HTMLButtonElement>('<button class="cv-menu-item" role="menuitem" type="button"><span class="cv-menu-check"></span><span class="cv-menu-label"></span><span class="cv-menu-keys"></span></button>');
      setText(q(node, '.cv-menu-label'), cmd.label);
      setText(q(node, '.cv-menu-keys'), commands.keyLabel(cmd));
      node.addEventListener('pointerenter', () => this.closeSub());
      node.addEventListener('click', () => { this.done(); commands.run(item); });
      this.rows.push({ id: item, node });
      this.list.appendChild(node);
    }
  }

  sync(): void {
    for (const r of this.rows) {
      const cmd = this.commands.get(r.id);
      if (!cmd) continue;
      setDisabled(r.node, !this.commands.enabled(cmd));
      setClass(r.node, 'is-checked', !!cmd.checked?.());
    }
  }

  deepest(): Popup { return this.openSub ? this.openSub.pop.deepest() : this; }

  openSubAt(node: HTMLElement): Popup | null {
    const sub = this.subs.find((s) => s.node === node);
    if (!sub) return null;
    this.showSub(sub, true);
    return sub.pop;
  }

  leave(): boolean {
    const sub = this.openSub;
    if (!sub) return false;
    if (!sub.pop.leave()) { this.closeSub(); sub.node.focus(); }
    return true;
  }

  items(): HTMLButtonElement[] {
    return [...this.rows.map((r) => r.node), ...this.subs.map((s) => s.node)].filter((n) => !n.disabled).sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  }

  contains(t: Node): boolean { return this.panel.contains(t) || !!this.openSub?.pop.contains(t); }

  closeSub(): void {
    const sub = this.openSub;
    if (!sub) return;
    this.openSub = null;
    sub.pop.closeSub();
    sub.pop.panel.hidden = true;
    setClass(sub.node, 'is-open', false);
    sub.node.setAttribute('aria-expanded', 'false');
  }

  openUnder(x: number, y: number): void {
    this.floor = y;
    this.panel.style.visibility = 'hidden';
    this.panel.hidden = false;
    this.panel.style.maxHeight = `${menuCap(y)}px`;
    this.list.scrollTop = 0;
    this.panel.style.left = `${Math.round(Math.max(MENU_PAD, Math.min(x, window.innerWidth - this.panel.offsetWidth - MENU_PAD)))}px`;
    this.panel.style.top = `${Math.round(y)}px`;
    this.showMore(true);
    this.panel.style.visibility = '';
  }

  private showMore(instant = false): void {
    const l = this.list;
    const more = this.floor !== null && !this.panel.hidden && l.scrollHeight - l.clientHeight - l.scrollTop > 1;
    if (instant) setClass(this.panel, 'no-fade', true);
    setClass(this.panel, 'has-more', more);
    if (instant) { void getComputedStyle(this.panel.lastElementChild ?? this.panel).opacity; setClass(this.panel, 'no-fade', false); }
  }

  private showSub(sub: { node: HTMLButtonElement; pop: Popup }, focusFirst: boolean): void {
    if (this.openSub !== sub) {
      this.closeSub();
      sub.pop.sync();
      const r = sub.node.getBoundingClientRect();
      const panel = sub.pop.panel;
      const floor = this.floor ?? MENU_PAD;
      sub.pop.floor = floor;
      panel.style.visibility = 'hidden';
      panel.hidden = false;
      panel.style.maxHeight = `${menuCap(floor)}px`;
      sub.pop.list.scrollTop = 0;
      const w = panel.offsetWidth, h = panel.offsetHeight;
      const x = r.right + w + 4 <= window.innerWidth ? r.right + 2 : Math.max(4, r.left - w - 2);
      panel.style.left = `${Math.round(x)}px`;
      panel.style.top = `${Math.round(Math.max(floor, Math.min(r.top - 6, window.innerHeight - h - MENU_PAD)))}px`;
      sub.pop.showMore(true);
      panel.style.visibility = '';
      setClass(sub.node, 'is-open', true);
      sub.node.setAttribute('aria-expanded', 'true');
      this.subTop = this.list.scrollTop;
      this.openSub = sub;
    }
    if (focusFirst) sub.pop.items()[0]?.focus();
  }
}

let underButton: { anchor: HTMLElement; close: () => void } | null = null;

/** The menu under a button, for rows that are not commands. It goes away on a choice, a second press on the button, a
 *  press or focus outside, Escape or a resize. */
export function openMenu(anchor: HTMLElement, rows: Array<{ label: string; run: () => void }>): void {
  if (underButton) { const same = underButton.anchor === anchor; underButton.close(); if (same) return; }
  const commands = { get: (id: string) => ({ label: rows[Number(id)].label }), keyLabel: () => '', enabled: () => true, run: (id: string) => rows[Number(id)].run() } as unknown as Commands;
  const gone = new AbortController();
  const close = (): void => { gone.abort(); pop.panel.remove(); underButton = null; anchor.setAttribute('aria-expanded', 'false'); };
  underButton = { anchor, close };
  anchor.setAttribute('aria-expanded', 'true');
  const pop = new Popup(commands, rows.map((_, i) => String(i)), close);
  (document.getElementById('overlay-root') ?? document.body).appendChild(pop.panel);
  const r = anchor.getBoundingClientRect();
  pop.openUnder(r.left, r.bottom + 4);
  const opts = { capture: true, signal: gone.signal };
  const outside = (e: Event): void => { const t = e.target as Node; if (!pop.contains(t) && !anchor.contains(t)) close(); };
  document.addEventListener('pointerdown', outside, opts);
  document.addEventListener('focusin', outside, opts);
  window.addEventListener('keydown', (e) => {
    const items = pop.items(), at = items.indexOf(document.activeElement as HTMLButtonElement), n = items.length;
    const to = e.key === 'ArrowDown' ? at + 1 : e.key === 'ArrowUp' ? (at < 0 ? n : at) - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (to === null && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    if (to !== null) items[(to + n) % n]?.focus(); else { close(); anchor.focus(); }
  }, opts);
  window.addEventListener('resize', close, opts);
  pop.items()[0]?.focus({ preventScroll: true });
}

export class MenuBar {
  readonly root = el<HTMLDivElement>('<nav class="cv-menubar" role="menubar" aria-label="Menu"></nav>');
  private readonly buttons: HTMLButtonElement[] = [];
  private readonly popups: Popup[] = [];
  private open = -1;

  constructor(commands: Commands, defs: MenuDef[], overlay: HTMLElement) {
    defs.forEach((def, i) => {
      const btn = el<HTMLButtonElement>('<button class="cv-menu-btn" type="button" role="menuitem" aria-haspopup="menu"></button>');
      setText(btn, def.label);
      const pop = new Popup(commands, def.items, () => this.close(), overlay);
      overlay.appendChild(pop.panel);
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        if (this.open === i) this.close(); else this.show(i);
      });
      btn.addEventListener('pointerenter', () => { if (this.open >= 0 && this.open !== i) this.show(i); });
      this.buttons.push(btn);
      this.popups.push(pop);
      this.root.appendChild(btn);
    });
    document.addEventListener('pointerdown', (e) => {
      if (this.open < 0) return;
      const t = e.target as Node;
      if (this.root.contains(t) || this.popups[this.open].contains(t)) return;
      this.close();
    }, true);
    window.addEventListener('keydown', (e) => this.key(e), true);
    window.addEventListener('keyup', (e) => this.altUp(e), true);
    document.addEventListener('pointerdown', () => { this.altLone = false; }, true);
    window.addEventListener('blur', () => { this.close(); this.altLone = false; setClass(document.documentElement, 'is-menu-mnemonics', false); });
    window.addEventListener('resize', () => this.close());
  }

  get isOpen(): boolean { return this.open >= 0; }

  private returnTo: HTMLElement | null = null;
  private barBack: HTMLElement | null = null;
  private altLone = false;
  private typed = '';
  private typedAt = 0;

  private busy(): boolean { return this.root.getClientRects().length === 0 || !!document.querySelector('#overlay-root .cv-scrim:not([hidden])'); }

  private initial(letter: string): number {
    return this.buttons.findIndex((b) => (b.textContent ?? '').trim().charAt(0).toLowerCase() === letter.toLowerCase());
  }

  private altUp(e: KeyboardEvent): void {
    if (e.key !== 'Alt') return;
    setClass(document.documentElement, 'is-menu-mnemonics', false);
    if (!this.altLone) return;
    this.altLone = false;
    if (this.open >= 0 || this.busy()) return;
    e.preventDefault();
    const from = document.activeElement;
    if (from instanceof HTMLElement && !this.root.contains(from)) this.barBack = from;
    this.buttons[0]?.focus();
  }

  private leaveBar(): void {
    const back = this.barBack;
    this.barBack = null;
    if (back?.isConnected && back !== document.body) back.focus(); else (document.activeElement as HTMLElement | null)?.blur();
  }

  private key(e: KeyboardEvent): void {
    const stop = (): void => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Alt') {
      if (!e.repeat && !isMac && this.open < 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !this.busy()) { this.altLone = true; setClass(document.documentElement, 'is-menu-mnemonics', true); }
      return;
    }
    this.altLone = false;
    if (this.open < 0) this.barKey(e, stop); else this.menuKey(e, stop);
  }

  private barKey(e: KeyboardEvent, stop: () => void): void {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    const at = this.buttons.indexOf(document.activeElement as HTMLButtonElement), n = this.buttons.length;
    if (at >= 0 && !e.altKey) {
      const to = e.key === 'ArrowRight' ? at + 1 : e.key === 'ArrowLeft' ? at - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
      if (to !== null) { stop(); this.buttons[(to + n) % n].focus(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') { stop(); this.show(at, true); return; }
      if (e.key === 'Escape') { stop(); this.leaveBar(); return; }
      if (e.key.length === 1) {
        const hit = this.initial(e.key);
        if (hit >= 0) { stop(); this.show(hit, true); }
        return;
      }
    }
    if (e.key === 'F10' && !e.altKey && !this.busy()) { stop(); this.show(0, true); return; }
    if (!e.altKey || isMac || !/^Key[A-Z]$/.test(e.code) || this.busy()) return;
    const hit = this.initial(e.code.slice(3));
    if (hit >= 0) { stop(); this.show(hit, true); }
  }

  private menuKey(e: KeyboardEvent, stop: () => void): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const root = this.popups[this.open], items = root.deepest().items(), n = this.buttons.length;
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number): void => { if (items.length) items[(i + items.length) % items.length].focus(); };
    if (e.key === 'ArrowDown') { stop(); go(at + 1); }
    else if (e.key === 'ArrowUp') { stop(); go(at < 0 ? -1 : at - 1); }
    else if (e.key === 'Home') { stop(); go(0); }
    else if (e.key === 'End') { stop(); go(-1); }
    else if (e.key === 'ArrowRight') { stop(); if (at < 0 || !root.deepest().openSubAt(items[at])) this.show((this.open + 1) % n, true); }
    else if (e.key === 'ArrowLeft') { stop(); if (!root.leave()) this.show((this.open + n - 1) % n, true); }
    else if ((e.key === 'Enter' || e.key === ' ') && at >= 0) { stop(); if (!root.deepest().openSubAt(items[at])) items[at].click(); }
    else if (e.key === 'Escape') { stop(); if (!root.leave()) this.close(); }
    else if (e.key === 'Tab') { stop(); this.close(); }
    else if (e.key.length === 1 && /\S/.test(e.key) && !e.shiftKey) {
      stop();
      const now = performance.now(), word = now - this.typedAt < 700 ? this.typed + e.key.toLowerCase() : e.key.toLowerCase();
      this.typed = word;
      this.typedAt = now;
      const from = word.length === 1 ? at + 1 : Math.max(0, at);
      for (let k = 0; k < items.length; k++) {
        const row = items[(from + k) % items.length];
        if ((row.querySelector('.cv-menu-label')?.textContent ?? '').trim().toLowerCase().startsWith(word)) { row.focus(); break; }
      }
    }
  }

  private show(i: number, keyboard = false): void {
    const from = document.activeElement;
    if (keyboard && !this.returnTo && from instanceof HTMLElement && !from.closest('.cv-menu')) this.returnTo = this.root.contains(from) ? this.barBack ?? from : from;
    if (this.open >= 0) { this.popups[this.open].closeSub(); this.popups[this.open].panel.hidden = true; setClass(this.buttons[this.open], 'is-open', false); }
    const pop = this.popups[i], btn = this.buttons[i];
    pop.sync();
    const r = btn.getBoundingClientRect();
    pop.openUnder(r.left, r.bottom + 4);
    setClass(btn, 'is-open', true);
    this.open = i;
    if (keyboard) pop.items()[0]?.focus();
  }

  close(): void {
    if (this.open < 0) return;
    const inside = !!document.activeElement?.closest('.cv-menu'), back = this.returnTo;
    this.returnTo = null;
    this.barBack = null;
    if (inside && back?.isConnected) back.focus();
    this.popups[this.open].closeSub();
    this.popups[this.open].panel.hidden = true;
    setClass(this.buttons[this.open], 'is-open', false);
    this.open = -1;
  }
}
