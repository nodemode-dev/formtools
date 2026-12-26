import type { RemoteAsk } from '../../io/remote-api';
import { el, q, setHidden, setText } from '../dom';

const TITLES = {
  view: (who: string): string => `Let ${who} see this screen?`,
  control: (who: string): string => `Let ${who} use this mouse and keyboard?`,
  files: (who: string): string => `Let ${who} send files to this computer?`,
};

const TEXTS = {
  view: 'They will see everything on this screen, messages and notifications included, until you stop. They cannot click or type.',
  control: 'They will be able to click and type as if they sat here, in every program and with your files. Watch what they do. Stop ends it at once.',
  files: 'They will be able to offer you files. You are asked again about each one, and none is opened by itself.',
};

const keyOf = (ask: RemoteAsk): string => JSON.stringify([ask.id, ask.right, ask.file]);

export class AskDialog {
  readonly root = el<HTMLElement>(`<div class="cv-scrim ft-ask-scrim" hidden>
      <div class="cv-dialog ft-ask" role="alertdialog" aria-modal="true" aria-labelledby="ft-ask-title" aria-describedby="ft-ask-text">
        <header class="ft-dlg-head"><span class="ft-dlg-title" id="ft-ask-title"></span></header>
        <div class="ft-ask-body">
          <p class="ft-ask-who"></p>
          <p class="ft-ask-text" id="ft-ask-text"></p>
          <p class="ft-note">If you did not contact this person yourself, choose Deny. <span class="ft-ask-left"></span></p>
        </div>
        <footer class="ft-dlg-foot"><button class="ft-btn" type="button" data-ask="deny">Deny</button><button class="ft-btn" type="button" data-ask="allow">Allow Once</button></footer>
      </div></div>`);
  private asks: RemoteAsk[] = [];
  private shown: string | null = null;
  private from: Element | null = null;
  private ready = 0;
  private ends = 0;
  private clock = 0;

  constructor(private readonly answer: (id: string, allow: boolean) => void) {
    this.root.addEventListener('click', (e) => {
      const act = (e.target instanceof Element ? e.target.closest<HTMLElement>('[data-ask]') : null)?.dataset.ask;
      if (act) this.pick(act === 'allow');
    });
    this.root.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); this.pick(false); return; }
      if (e.key !== 'Tab') return;
      e.preventDefault();
      const deny = q<HTMLButtonElement>(this.root, '[data-ask="deny"]');
      (document.activeElement === deny ? q<HTMLButtonElement>(this.root, '[data-ask="allow"]') : deny).focus();
    });
  }

  get isOpen(): boolean { return !this.root.hidden; }

  update(asks: RemoteAsk[]): void {
    this.asks = asks;
    const first = asks[0];
    if (!first) {
      if (this.shown === null) return;
      this.shown = null;
      window.clearInterval(this.clock);
      this.clock = 0;
      setHidden(this.root, true);
      if (this.from instanceof HTMLElement) this.from.focus({ preventScroll: true });
      this.from = null;
      return;
    }
    this.ends = performance.now() + first.seconds * 1000;
    this.count();
    if (!this.clock) this.clock = window.setInterval(() => this.count(), 1000);
    const key = keyOf(first);
    if (this.shown === key) return;
    if (this.shown === null) this.from = document.activeElement;
    this.shown = key;
    this.ready = performance.now() + 600;
    const who = first.name || 'the other computer';
    setText(q(this.root, '.ft-dlg-title'), first.file ? `Save the file ${first.file.name}?` : TITLES[first.right](who));
    setText(q(this.root, '.ft-ask-who'), [first.name, first.address].filter(Boolean).join(' at '));
    setText(q(this.root, '.ft-ask-text'), first.file ? `${first.file.size ? `It is ${first.file.size}. ` : ''}It goes into ${first.file.folder} and is not opened.${first.file.program ? ' It is a program: do not open it unless you know exactly what it does.' : ''}` : TEXTS[first.right]);
    setHidden(this.root, false);
    q<HTMLButtonElement>(this.root, '[data-ask="deny"]').focus();
  }

  private count(): void {
    const left = Math.max(0, Math.ceil((this.ends - performance.now()) / 1000));
    setText(q(this.root, '.ft-ask-left'), `Without an answer it counts as Deny in ${left} ${left === 1 ? 'second' : 'seconds'}.`);
  }

  private pick(allow: boolean): void {
    const first = this.asks[0];
    if (!first || keyOf(first) !== this.shown) return;
    if (allow && performance.now() < this.ready) return;
    this.answer(first.id, allow);
  }
}
