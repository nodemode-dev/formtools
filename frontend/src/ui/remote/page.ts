import './icons';
import type { Job } from '../../io/api';
import { onAndroid } from '../../io/android';
import { host, inDesktop } from '../../io/host';
import { remoteApi, RemoteStream, type RemoteProgram, type RemoteRight, type RemoteSession, type RemoteState, type RemoteTransfer } from '../../io/remote-api';
import { fmtBytes } from '../../io/util-api';
import { el, patchList, q, setClass, setDisabled, setHidden, setText, setTitle, setValue } from '../dom';
import { icon } from '../icons';
import type { Jobs } from '../jobs';
import { toast } from '../toast';
import { AskDialog } from './ask';
import { RemoteBar, sayLive, whoText } from './bar';
import { RemoteScreen, type RemoteDisplay } from './screen';

export type RemoteTab = 'share' | 'view';

const ANDROID = 'Not available in formtools for Android: Remote Help. Use formtools on a computer for it.';

const RIGHTS = [
  ['view', 'See the screen'],
  ['control', 'Use the mouse and keyboard'],
  ['files', 'Send you files'],
] as const;

const NETWORK = `
          <p>Remote Help is done by <b>formremote</b>, a separate open-source program that formtools installs when you ask and starts when you press a button. formtools' own engine still answers only this computer and uploads nothing itself.</p>
          <ul>
            <li><b>Install</b> downloads it once from the Form family's releases on GitHub. It is kept only if it matches the hash recorded in formtools.</li>
            <li><b>While you share</b>, it listens on this computer's own addresses in your network, from Start Sharing until one person has connected or you press Stop. At any other time nothing listens.</li>
            <li><b>Once somebody is connected</b>, it sends pictures of this screen straight to that computer, encrypted, and takes their mouse, keyboard and files only if you allow each one. It keeps a notice on this screen as long as they are connected.</li>
            <li><b>While you help</b>, it connects only to the address you type. The picture reaches this window over a connection inside this computer.</li>
            <li>There is no server in between and no account, so it works between computers on the same network, not across the internet.</li>
          </ul>`;

const PROGRAM = `
        <section class="ft-panel ft-rm-program">
          <header class="ft-panel-head">${icon('download', 16)}<span class="ft-panel-title">The formremote program</span><span class="ft-panel-count ft-rm-prog-state"></span>
            <button class="ft-btn" type="button" data-r="install">Install</button></header>
          <p class="ft-note ft-rm-prog-note"></p>
          <details class="ft-rm-net"><summary>What it does on the network</summary>${NETWORK}
          </details>
        </section>`;

export class RemotePage {
  readonly root = el<HTMLElement>(`<section class="ft-remotep ft-page" aria-label="Remote Help" data-page="remote" hidden>
      <div class="ft-vbar ft-tools-bar">
        <button class="cv-tt-btn" type="button" data-r="back" title="Back (Escape)" aria-label="Back">${icon('chevronLeft', 16)}</button>
        <nav class="ft-seg ft-tools-tabs"><button type="button" class="ft-seg-btn" data-tab="share">${icon('ftShareScreen', 14)} Share This Screen</button><button type="button" class="ft-seg-btn" data-tab="view">${icon('ftHelpSomeone', 14)} Help Someone</button></nav>
      </div>
      <div class="ft-remote-body">
        <div class="ft-remote-off" hidden><section class="ft-panel"><header class="ft-panel-head">${icon('ftRemote', 16)}<span class="ft-panel-title">Remote Help</span></header><p class="ft-note">${ANDROID}</p></section></div>
        <div class="ft-remote-view" data-remote="share" hidden><div class="ft-remote-col">
          <section class="ft-panel ft-rm-warn" data-share="before">
            <header class="ft-panel-head">${icon('warning', 16)}<span class="ft-panel-title">Only share with someone you know and reached yourself</span></header>
            <p>Did somebody call, write or show you a message asking for this? Then stop here: it is a scam, however helpful they sound.</p>
            <p>Nobody from a bank, the police, a well-known company or a support line needs to see your screen.</p>
            <label class="ft-rm-know"><input type="checkbox" class="ft-check"> <span>I know this person, and I contacted them myself</span></label>
            <p class="ft-note ft-rm-cannot" hidden></p>
            <div class="ft-rm-actions"><button class="ft-btn is-primary" type="button" data-r="share" disabled>Start Sharing</button><span class="ft-rm-out" role="status"></span></div>
          </section>
          <section class="ft-panel ft-rm-live" data-share="live" hidden>
            <header class="ft-panel-head">${icon('ftShareScreen', 16)}<span class="ft-panel-title ft-rm-live-title"></span><button class="ft-btn ft-rm-stop" type="button" data-r="stop">${icon('ftStopSquare', 14)} Stop</button></header>
            <div class="ft-rm-codes">
              <p class="ft-note">Tell the person helping you both of these, by phone or in the room. The code works once.</p>
              <dl class="ft-rm-pair"><dt>Address</dt><dd class="ft-mono ft-rm-addr"></dd><dt>Code</dt><dd class="ft-mono ft-rm-code"></dd></dl>
            </div>
            <div class="ft-rm-who" hidden>
              <p class="ft-rm-peer"></p>
              <ul class="ft-rm-rights">${RIGHTS.map(([id, label]) => `<li data-right="${id}"><span>${label}</span><span class="ft-rm-right-state"></span><button class="ft-btn" type="button" data-take="${id}">Take Back</button></li>`).join('')}</ul>
              <p class="ft-note">Each one is asked for separately and ends when you press Stop. Stop is also at the bottom of every page, and pressing Esc three times ends it too.</p>
            </div>
          </section>
          <section class="ft-panel ft-rm-files" data-files="share" hidden><header class="ft-panel-head"><span class="ft-panel-title">Files</span></header><div class="ft-rm-list"></div></section>
          ${PROGRAM}
        </div></div>
        <div class="ft-remote-view" data-remote="view" hidden>
          <div class="ft-remote-col" data-view="before">
            <section class="ft-panel">
              <header class="ft-panel-head">${icon('ftHelpSomeone', 16)}<span class="ft-panel-title">Help someone you know</span></header>
              <p class="ft-note">Ask them to open formtools, choose Desktop, Share This Screen, and read you the address and the code.</p>
              <form class="ft-rm-form">
                <label><span>Address</span><input type="text" class="ft-input ft-mono" name="address" autocomplete="off" spellcheck="false" placeholder="192.168.1.20:47821" maxlength="100"></label>
                <label><span>Code</span><input type="text" class="ft-input ft-mono" name="code" autocomplete="off" inputmode="numeric" placeholder="nine digits" spellcheck="false" maxlength="60"></label>
                <button class="ft-btn is-primary" type="submit" data-r="connect" disabled>Connect</button>
              </form>
              <span class="ft-rm-out" role="status"></span>
            </section>
            ${PROGRAM}
          </div>
          <div class="ft-rm-session" data-view="live" hidden>
            <div class="ft-rm-bar">
              <span class="ft-rm-mode" role="status"></span>
              <span class="ft-seg"><button type="button" class="ft-seg-btn is-on" data-fit="fit" aria-pressed="true">${icon('ftFit', 14)} Fit</button><button type="button" class="ft-seg-btn" data-fit="full" aria-pressed="false">${icon('ftActual', 14)} Full Size</button></span>
              <select class="cv-hf-sort ft-rm-display" aria-label="Screen to show" data-native hidden></select>
              <button class="ft-btn" type="button" data-r="ask-view" hidden>Ask to See the Screen</button>
              <button class="ft-btn" type="button" data-r="ask-control">Ask for Control</button>
              <button class="ft-btn" type="button" data-r="ask-files">Ask to Send Files</button>
              <span class="ft-rm-send" hidden><input type="text" class="ft-input ft-rm-path" spellcheck="false" placeholder="Full path of a file" aria-label="File to send"><button class="ft-btn" type="button" data-r="pick">Choose...</button><button class="ft-btn" type="button" data-r="send">Send File</button></span>
              <button class="ft-btn ft-rm-stop" type="button" data-r="stop">${icon('ftStopSquare', 14)} Stop</button>
            </div>
            <div class="ft-rm-stage"></div>
            <div class="ft-rm-foot"><span class="ft-rm-hint"></span><div class="ft-rm-list ft-rm-list-line"></div></div>
          </div>
        </div>
      </div>
    </section>`);
  readonly ask: AskDialog;
  readonly bar: RemoteBar;
  current: RemoteTab = 'share';
  private state: RemoteState | null = null;
  private readonly screen: RemoteScreen;
  private readonly stream: RemoteStream;
  private readonly know = q<HTMLInputElement>(this.root, '.ft-rm-know input');
  private readonly form = q<HTMLFormElement>(this.root, '.ft-rm-form');
  private readonly display = q<HTMLSelectElement>(this.root, '.ft-rm-display');
  private busy = false;
  private lost = false;
  private refused = '';
  private job: string | null = null;

  constructor(private readonly deps: { jobs: Jobs; back: () => void; open: (tab: RemoteTab) => void; changed: () => void }) {
    this.ask = new AskDialog((id, allow) => this.now(() => remoteApi.answer(id, allow)));
    this.bar = new RemoteBar(() => deps.open(this.state?.session?.role ?? 'share'), () => this.stop());
    this.stream = new RemoteStream(
      (s) => { this.lost = false; this.render(s); },
      () => { if (this.live && !this.lost) { this.lost = true; toast('The formtools engine is not answering. Remote Help ends with it.', 'error'); } },
    );
    this.screen = new RemoteScreen();
    this.screen.onRefused = (text) => { this.refused = text; this.stop(); };
    this.screen.onDisplays = (list, shown) => this.displays(list, shown);
    this.display.addEventListener('change', () => this.screen.pick(Number(this.display.value)));
    q(this.root, '.ft-rm-stage').append(this.screen.root);
    if (onAndroid()) { setHidden(q(this.root, '.ft-tools-tabs'), true); setHidden(q(this.root, '.ft-remote-off'), false); }
    this.root.addEventListener('click', (e) => this.click(e));
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLCanvasElement)) { e.preventDefault(); deps.back(); }
    });
    this.know.addEventListener('change', () => this.sync());
    this.form.addEventListener('input', () => this.sync());
    this.form.addEventListener('submit', (e) => { e.preventDefault(); this.connect(); });
  }

  get live(): boolean { const s = this.state?.session; return !!s && s.phase !== 'ended'; }

  start(): void {
    if (onAndroid()) return;
    this.stream.open();
  }

  show(tab: RemoteTab): void {
    this.current = this.live ? this.state!.session!.role : tab;
    if (onAndroid()) return;
    this.paintTabs();
    if (!this.state) void remoteApi.status().then((s) => this.render(s)).catch((e) => this.say(e instanceof Error ? e.message : 'Remote Help is not available.', true));
  }

  sayBar(): void { const s = this.state?.session ?? null; this.bar.update(s, s?.role === 'view' && !this.root.hidden); }

  stop(): void { this.now(() => remoteApi.stop()); }

  private now(work: () => Promise<RemoteState>): void {
    void work().then((s) => this.render(s)).catch((e) => toast(e instanceof Error ? e.message : 'That did not work.', 'error'));
  }

  private paintTabs(): void {
    for (const tab of ['share', 'view'] as const) {
      const b = q<HTMLButtonElement>(this.root, `[data-tab="${tab}"]`);
      setClass(b, 'is-on', tab === this.current);
      setDisabled(b, this.live && tab !== this.current);
      setHidden(q(this.root, `[data-remote="${tab}"]`), tab !== this.current);
    }
  }

  private click(e: MouseEvent): void {
    const t = e.target instanceof Element ? e.target : null;
    const tab = t?.closest<HTMLElement>('[data-tab]')?.dataset.tab as RemoteTab | undefined;
    if (tab) { this.current = tab; this.paintTabs(); return; }
    const fit = t?.closest<HTMLElement>('[data-fit]')?.dataset.fit;
    if (fit) {
      for (const b of this.root.querySelectorAll<HTMLElement>('[data-fit]')) { const on = b.dataset.fit === fit; setClass(b, 'is-on', on); b.setAttribute('aria-pressed', String(on)); }
      this.screen.setFit(fit === 'fit');
      return;
    }
    const take = t?.closest<HTMLElement>('[data-take]')?.dataset.take as RemoteRight | undefined;
    if (take) { void this.run(() => remoteApi.take(take)); return; }
    const act = t?.closest<HTMLElement>('[data-r]')?.dataset.r;
    if (act === 'back') this.deps.back();
    else if (act === 'install') void this.install();
    else if (act === 'share') { if (this.know.checked) void this.run(() => remoteApi.share()); }
    else if (act === 'stop') this.stop();
    else if (act === 'ask-view') void this.run(() => remoteApi.ask('view'));
    else if (act === 'ask-control') void this.run(() => remoteApi.ask('control'));
    else if (act === 'ask-files') void this.run(() => remoteApi.ask('files'));
    else if (act === 'pick') void host.pickFiles().then((p) => { if (p?.length) setValue(q<HTMLInputElement>(this.root, '.ft-rm-path'), p[0]); });
    else if (act === 'send') this.sendFile();
  }

  private connect(): void {
    const address = (this.form.elements.namedItem('address') as HTMLInputElement).value.trim();
    const code = this.form.elements.namedItem('code') as HTMLInputElement;
    if (!address || !code.value.trim() || !this.ready) return;
    void this.run(async () => { const s = await remoteApi.view(address, code.value); code.value = ''; return s; });
  }

  private sendFile(): void {
    const path = q<HTMLInputElement>(this.root, '.ft-rm-path');
    if (!path.value.trim()) { toast(inDesktop() ? 'Choose a file first.' : 'Type the full path of a file first.'); return; }
    void this.run(async () => { const s = await remoteApi.file(path.value.trim()); path.value = ''; return s; });
  }

  private async install(): Promise<void> {
    try {
      const job: Job = await remoteApi.install();
      this.job = job.id;
      this.sync();
      this.deps.jobs.track(job, (j) => {
        if (j.state === 'running') { this.progress(j); return; }
        this.job = null;
        void remoteApi.status().then((s) => this.render(s)).catch(() => undefined);
      });
    } catch (e) { toast(e instanceof Error ? e.message : 'The program was not installed.', 'error'); }
  }

  private progress(j: Job): void {
    const text = j.total ? `${j.current} (${Math.round((j.done / j.total) * 100)}%)` : j.current;
    for (const n of this.root.querySelectorAll('.ft-rm-prog-state')) setText(n, text);
  }

  private async run(work: () => Promise<RemoteState>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.sync();
    try { this.render(await work()); this.say(''); } catch (e) {
      const text = e instanceof Error ? e.message : 'That did not work.';
      if (this.live) toast(text, 'error'); else this.say(text, true);
    } finally { this.busy = false; this.sync(); }
  }

  private say(text: string, bad = false): void {
    for (const n of this.root.querySelectorAll<HTMLElement>('.ft-rm-out')) { setText(n, text); setClass(n, 'is-bad', bad); }
  }

  private get ready(): boolean { return !!this.state?.program.installed && !this.live && !this.busy && !this.job; }

  private sync(): void {
    setDisabled(q<HTMLButtonElement>(this.root, '[data-r="share"]'), !this.ready || !this.know.checked || !!this.state?.program.cannot.share);
    const address = this.form.elements.namedItem('address') as HTMLInputElement;
    const code = this.form.elements.namedItem('code') as HTMLInputElement;
    setDisabled(q<HTMLButtonElement>(this.root, '[data-r="connect"]'), !this.ready || !address.value.trim() || !code.value.trim());
    const p = this.state?.program;
    for (const b of this.root.querySelectorAll<HTMLButtonElement>('[data-r="install"]')) setDisabled(b, !p?.available || p.fetching || !!this.job || this.live);
  }

  private render(state: RemoteState): void {
    if (this.state && state.at < this.state.at) return;
    const before = this.state?.session ?? null;
    const was = this.live;
    this.state = state;
    const s = state.session;
    if (this.live !== was) {
      if (this.live) { this.current = s!.role; this.say(''); }
      else if (s) {
        const [text, failed] = this.refused ? [this.refused, true] : [s.message, s.failed];
        this.refused = '';
        this.know.checked = false;
        this.say(text, failed);
        if (before) toast(text, failed ? 'error' : 'info', 5000);
      }
      this.deps.changed();
    }
    if (s && this.live && s.notices > (before?.started === s.started ? before.notices : 0)) toast(s.notice, 'info', 5000);
    this.program(state.program);
    this.paintTabs();
    this.sayBar();
    this.ask.update(this.live && s ? s.asks : []);
    this.share(this.live && s?.role === 'share' ? s : null);
    this.view(this.live && s?.role === 'view' ? s : null);
    this.sync();
  }

  private program(p: RemoteProgram): void {
    for (const box of this.root.querySelectorAll<HTMLElement>('.ft-rm-program')) {
      if (!this.job) setText(q(box, '.ft-rm-prog-state'), p.installed ? (p.source === 'env' ? 'Set by FORMTOOLS_FORMREMOTE' : `Installed, version ${p.version}`) : p.fetching ? 'Installing' : 'Not installed');
      setText(q(box, '.ft-rm-prog-note'), p.error ?? (p.installed ? 'It runs only while you share or help, and it closes with formtools.' : 'Remote Help needs this separate program. Nothing is downloaded until you press Install.'));
      setHidden(q(box, '[data-r="install"]'), p.installed && !p.error);
      setTitle(q(box, '[data-r="install"]'), p.available ? `Downloads ${p.from}` : '');
    }
    const cannot = q(this.root, '.ft-rm-cannot');
    setText(cannot, p.cannot.share || (p.cannot.control ? `They will be able to see this screen, not to use it. ${p.cannot.control}` : ''));
    setHidden(cannot, !cannot.textContent);
  }

  private share(s: RemoteSession | null): void {
    setHidden(q(this.root, '[data-share="before"]'), !!s);
    setHidden(q(this.root, '[data-share="live"]'), !s);
    setHidden(q(this.root, '[data-files="share"]'), !s?.transfers.length);
    if (!s) return;
    const on = s.phase === 'connected';
    setText(q(this.root, '.ft-rm-live-title'), sayLive(s));
    setHidden(q(this.root, '.ft-rm-codes'), on || s.phase === 'stopping');
    setHidden(q(this.root, '.ft-rm-who'), !on);
    setText(q(this.root, '.ft-rm-addr'), s.addresses.join(' or ') || 'Finding the address');
    setText(q(this.root, '.ft-rm-code'), s.code || 'Making a code');
    setText(q(this.root, '.ft-rm-peer'), [s.peer?.name, s.peer?.address].filter(Boolean).join(' at '));
    for (const [id] of RIGHTS) {
      const row = q(this.root, `[data-right="${id}"]`);
      const has = s.rights.includes(id);
      setClass(row, 'is-on', has);
      setText(q(row, '.ft-rm-right-state'), has ? 'Allowed' : 'Not allowed');
      q(row, '.ft-btn').style.visibility = has ? 'visible' : 'hidden';
    }
    this.files(q(this.root, '[data-files="share"] .ft-rm-list'), s.transfers);
  }

  private view(s: RemoteSession | null): void {
    setHidden(q(this.root, '[data-view="before"]'), !!s);
    setHidden(q(this.root, '[data-view="live"]'), !s);
    const control = !!s && s.phase === 'connected' && s.rights.includes('control');
    this.screen.setControl(control);
    this.screen.connect(s?.window ?? '');
    if (!s) return;
    const on = s.phase === 'connected';
    const files = on && s.rights.includes('files');
    setText(q(this.root, '.ft-rm-mode'), !on ? sayLive(s) : `${whoText(s)}: ${control ? 'You have control' : 'View only'}`);
    setHidden(q(this.root, '[data-r="ask-view"]'), !on || s.rights.includes('view') || s.asked.includes('view'));
    setHidden(q(this.root, '[data-r="ask-control"]'), control);
    setHidden(q(this.root, '[data-r="ask-files"]'), files);
    setHidden(q(this.root, '.ft-rm-send'), !files);
    setHidden(q(this.root, '[data-r="pick"]'), !inDesktop());
    for (const [act, right, label] of [['ask-view', 'view', 'Ask to See the Screen'], ['ask-control', 'control', 'Ask for Control'], ['ask-files', 'files', 'Ask to Send Files']] as const) {
      const b = q<HTMLButtonElement>(this.root, `[data-r="${act}"]`);
      const asked = s.asked.includes(right);
      setText(b, asked ? 'Waiting for Their Answer' : label);
      setDisabled(b, !on || s.asked.length > 0 || (right !== 'view' && !s.rights.includes('view')));
    }
    this.screen.setMessage(!on ? 'Connecting.' : s.rights.includes('view') ? 'Waiting for the first picture.' : s.asked.includes('view') ? 'Waiting for them to let you see the screen.' : 'They did not let you see the screen.');
    setText(q(this.root, '.ft-rm-hint'), control ? 'Click the picture to use their mouse and keyboard. Shift+Esc gives yours back.' : 'View only. Nothing you click or type is sent.');
    this.files(q(this.root, '.ft-rm-list-line'), s.transfers);
  }

  private displays(list: RemoteDisplay[], shown: number): void {
    setHidden(this.display, list.length < 2);
    const key = JSON.stringify(list.map((d) => [d.index, d.name, d.width, d.height]));
    if (this.display.dataset.key !== key) {
      this.display.dataset.key = key;
      this.display.replaceChildren(...list.map((d) => new Option(`${d.name || `Screen ${d.index + 1}`} (${d.width} x ${d.height})`, String(d.index))));
    }
    setValue(this.display, String(shown));
  }

  private files(list: HTMLElement, rows: RemoteTransfer[]): void {
    const update = (n: HTMLElement, t: RemoteTransfer): void => {
      setText(q(n, '.ft-rm-file-name'), t.name);
      const word = t.state === 'running' ? (t.sending ? 'Sending' : 'Receiving') : { sent: 'Sent', saved: `Saved as ${t.path}`, stopped: t.reason || 'Stopped' }[t.state];
      setText(q(n, '.ft-rm-file-state'), `${word}${t.state === 'running' && t.total ? ` ${Math.round((t.done / t.total) * 100)}% of ${fmtBytes(t.total)}` : ''}`);
      setTitle(n, t.path);
    };
    patchList(list, rows, {
      key: (t) => String(t.key),
      create: (t) => { const n = el<HTMLElement>('<div class="ft-rm-file"><span class="ft-rm-file-name"></span><span class="ft-rm-file-state"></span></div>'); update(n, t); return n; },
      update,
    });
  }
}
