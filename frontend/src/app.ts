import './ui/ft-icons';
import './extensions/tools';
import { api, type Entry } from './io/api';
import { host, inDesktop } from './io/host';
import { el, q, revealApp, setClass, setText } from './ui/dom';
import { icon } from './ui/icons';
import { brandMark } from './ui/brand';
import { Commands } from './ui/commands';
import { MenuBar, type MenuDef } from './ui/menu';
import { NativeMenus, wantsNativeMenus } from './ui/native-menu';
import { CaptionButtons, linuxDesktop, setDesktopTitleBar, titleBarMode, wantsCustomTitleBar } from './ui/caption-buttons';
import { HomeScreen } from './ui/home';
import { Browser } from './ui/browser';
import { Viewer } from './ui/viewer';
import { StatusBar } from './ui/status';
import { SettingsDialog } from './ui/settings';
import { Palette } from './ui/palette';
import { Jobs } from './ui/jobs';
import { SaveDialog } from './ui/save-dialog';
import { ToolsPage, type ToolId } from './ui/tools/page';
import { UtilitiesPage, type UtilId } from './ui/utilities/page';
import './ui/desk/icons';
import { DeskPage } from './ui/desk/page';
import { DeskPrefs } from './ui/desk/prefs';
import { RemotePage, type RemoteTab } from './ui/remote/page';
import { ContextMenuPanel } from './ui/osmenu';
import { AppMenuRow } from './ui/desktop-entry';
import { ProvidersPage } from './ui/providers-page';
import { androidInbox, androidKeep, androidPick, androidSave, listenAndroid, onAndroid } from './io/android';
import { scaleChord, syncScale, zoomIn, zoomOut, zoomReset } from './ui/ui-scale';
import { desk, type DeskCaps } from './io/desk';
import { addRecent, loadPrefs } from './ui/prefs';
import { applyTheme, readChoice, setTheme, THEMES } from './ui/themes';
import { toast } from './ui/toast';
import { connectBridge } from './automation/bridge';
import { Dock } from './dock/dock';
import { formtoolsDock, outsideAgents } from './dock-adapter';
import { setDockTourSeen } from './dock-tour';
import { enhanceAllSelects } from './ui/dropdown';
import { DEMOS, demoCommand, registerDemos } from './demos';

type Page = 'home' | 'browse' | 'view' | 'tool' | 'util' | 'desk' | 'remote';

const SHELL = `
  <div class="cv-app ft-app">
    <header class="cv-titlebar ft-titlebar">
      <button class="cv-brand ft-tb-brand" type="button" data-cmd="go-home" title="Home" aria-label="Home">${brandMark(22)}</button>
      <span class="cv-tb-doc"></span>
      <span class="cv-tb-app">formtools</span>
      <div class="cv-title-tools">
        <button class="cv-tt-btn" type="button" data-cmd="go-home" title="Home" aria-label="Home">${icon('ftHome', 16)}</button>
        <button class="cv-tt-btn" type="button" data-cmd="palette" title="Commands" aria-label="Commands">${icon('search', 16)}</button>
        <button class="cv-tt-btn" type="button" data-cmd="claude-code" title="Claude Code" aria-label="Claude Code" aria-pressed="false">${icon('agent', 16)}</button>
        <button class="cv-tt-btn" type="button" data-cmd="terminal-toggle" title="Show Terminal" aria-label="Show Terminal" aria-pressed="false">${icon('terminal', 16)}</button>
        <button class="cv-tt-btn" type="button" data-cmd="toggle-light" title="Light or dark" aria-label="Light or dark">${icon('theme', 16)}</button>
        <button class="cv-tt-btn" type="button" data-cmd="settings" data-prefs-open title="Preferences" aria-label="Preferences" aria-haspopup="dialog" aria-expanded="false">${icon('settings', 16)}</button>
      </div>
    </header>
    <main class="ft-stage-area"></main>
  </div>`;

export function startApp(): void {
  applyTheme();
  const app = document.getElementById('app')!;
  const overlay = document.getElementById('overlay-root')!;
  const shell = el<HTMLElement>(SHELL);
  app.appendChild(shell);
  const header = q(shell, '.cv-titlebar');
  const area = q(shell, '.ft-stage-area');
  const status = new StatusBar();
  shell.appendChild(status.root);
  const termDock = new Dock(formtoolsDock(() => settings.open('Integration'), () => settings.open('Providers')));
  const showAssistant = (): void => {
    if (!termDock.isOpen()) termDock.toggle(true, 'none');
    [...shell.querySelectorAll<HTMLElement>('.ft-dock-tab.is-app')].find((tab) => tab.textContent?.trim() === 'Assistant')?.click();
  };
  const dockButtons: Array<[HTMLElement, () => boolean]> = [
    [q(header, '[data-cmd="claude-code"]'), () => termDock.isShowing('claude')],
    [q(header, '[data-cmd="terminal-toggle"]'), () => termDock.isOpen()],
  ];
  const syncDockButtons = (): void => {
    for (const [b, lit] of dockButtons) {
      const on = lit();
      setClass(b, 'is-on', on);
      if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on));
    }
  };
  syncDockButtons();
  termDock.onTab = () => { syncDockButtons(); menus?.refresh(); };
  termDock.mount(shell, status.root);

  const commands = new Commands();
  const settings = new SettingsDialog(commands);
  settings.dockTour = () => {
    if (!termDock.isOpen()) return false;
    setDockTourSeen(true);
    void termDock.guide();
    return true;
  };
  const palette = new Palette(commands);
  const jobs = new Jobs();
  const saveDialog = new SaveDialog();
  overlay.append(settings.root, palette.root, jobs.panel, saveDialog.root);
  status.mount(jobs.button);

  let page: Page = 'home';
  let lastViewerPath: string | null = null;

  const setPage = (next: Page): void => {
    page = next;
    for (const p of area.querySelectorAll<HTMLElement>('.ft-page')) { const on = p.dataset.page === next; if (p.hidden === on) p.hidden = !on; }
    home.setActive(next);
    setClass(document.documentElement, 'is-viewing', next === 'view');
    if (next !== 'view') setText(q(header, '.cv-tb-doc'), next === 'browse' ? browser.path : '');
    if (next === 'browse') browser.focus();
    if (next === 'view') viewer.focus();
    remote.sayBar();
    menus?.refresh();
  };

  const openPath = async (path: string): Promise<void> => {
    try {
      const listing = await api.list(path).catch(() => null);
      if (listing) { await browser.open(listing.path); setPage('browse'); addRecent(listing.path); return; }
      const parent = path.replace(/[\\/][^\\/]+$/, '') || path;
      await browser.open(parent);
      const list = await api.list(parent).catch(() => null);
      if (!list) return;
      const files = list.entries.filter((e) => e.kind === 'file');
      const i = files.findIndex((e) => e.path === path);
      if (i < 0) { toast(`Could not open ${path}.`, 'error'); return; }
      addRecent(parent);
      viewer.quick = false;
      viewer.open(files, i);
      setPage('view');
    } catch (e) {
      toast(e instanceof Error ? e.message : `Could not open ${path}.`, 'error');
    }
  };

  const openIn = (entry: Entry): void => {
    if (!inDesktop()) { toast('Open in its app works in the desktop app.'); return; }
    void host.openDefault(entry.path);
  };

  const home = new HomeScreen({
    run: (c) => commands.run(c),
    openPath: (p) => void openPath(p),
    runWith: (c, p) => runWith(c, p),
    keyOf: (c) => { const cmd = commands.get(c); return cmd ? commands.keyLabel(cmd) : ''; },
    back: () => (viewer.current ? () => setPage('view') : browser.path ? () => setPage('browse') : null),
  });
  const browser = new Browser({
    openFile: (entries, i) => { viewer.quick = false; viewer.open(entries, i); setPage('view'); },
    quickLook: (entries, i) => { viewer.quick = true; viewer.open(entries, i); setPage('view'); },
    status: (t) => status.setHint(t),
    folderChanged: (p) => { if (page === 'browse') { addRecent(p); setText(q(header, '.cv-tb-doc'), p); } },
  });
  const viewer = new Viewer({
    close: (path) => { lastViewerPath = path; setPage('browse'); if (path) browser.selectPath(path); },
    status: (t) => status.setHint(t),
    title: (name) => setText(q(header, '.cv-tb-doc'), name),
    openIn,
    reveal: (p) => { if (inDesktop()) void host.reveal(p); else toast('Show in folder works in the desktop app.'); },
    tagOf: (p) => browser.tagFor(p),
    tagged: (p, t) => browser.setTag(p, t),
    saved: (p) => {
      if (browser.path) void browser.open(browser.path, true);
      if (onAndroid() && p && p !== viewer.current?.path) void androidKeep(p, p.split(/[\\/]/).pop() ?? 'file');
    },
    jobs,
    saveDialog,
  });
  let toolReturn: Page = 'browse';
  const selectionPaths = (): string[] => {
    const sel = browser.selection().map((e) => e.path);
    return sel.length ? sel : browser.path ? [browser.path] : [];
  };
  const folderPaths = (): string[] => {
    const sel = browser.selection();
    return sel.length && sel.every((e) => e.kind === 'dir') ? sel.map((e) => e.path) : browser.path ? [browser.path] : [];
  };
  const tools = new ToolsPage(selectionPaths, jobs, () => setPage(toolReturn), () => { if (browser.path) void browser.open(browser.path, true); });
  const openTool = (id: ToolId): void => {
    if (page !== 'tool' && page !== 'util') toolReturn = page;
    const fromViewer = page === 'view' && viewer.current ? [viewer.current.path] : null;
    const inputs = fromViewer ?? (page === 'browse' ? selectionPaths() : undefined);
    tools.show(id, inputs);
    setPage('tool');
  };
  const refreshFolder = (): void => { if (browser.path) void browser.open(browser.path, true); };
  const utilities = new UtilitiesPage({
    jobs,
    selection: selectionPaths,
    folders: () => folderPaths(),
    folder: () => browser.path,
    reveal: (p) => { if (inDesktop()) void host.reveal(p); else void navigator.clipboard.writeText(p).then(() => toast('Show in folder works in the desktop app. The path was copied.')).catch(() => toast('Show in folder works in the desktop app.')); },
    open: (p) => void openPath(p),
    changed: refreshFolder,
  }, () => setPage(toolReturn));
  const openUtil = (id: UtilId): void => {
    if (page !== 'tool' && page !== 'util') toolReturn = page;
    const fromViewer = page === 'view' && viewer.current ? [viewer.current.path] : null;
    const inputs = id === 'dupes' ? (page === 'view' || page === 'browse' ? folderPaths() : undefined) : fromViewer ?? (page === 'browse' ? selectionPaths() : undefined);
    utilities.show(id, inputs);
    setPage('util');
  };
  const deskPage = new DeskPage({ status: (t) => status.setHint(t), back: () => setPage(toolReturn) });
  const deskPrefs = new DeskPrefs();
  settings.mount('desk', deskPrefs.root, () => deskPrefs.refresh());
  const osMenu = new ContextMenuPanel();
  settings.mount('osmenu', osMenu.root, () => osMenu.refresh());
  const appMenu = new AppMenuRow();
  settings.mount('appmenu', appMenu.root, () => appMenu.refresh());
  const providersPage = new ProvidersPage();
  settings.mount('providers', providersPage.root, () => providersPage.refresh());
  const openDesk = (section: string): void => {
    if (page !== 'tool' && page !== 'util' && page !== 'desk') toolReturn = page;
    deskPage.show(section);
    setPage('desk');
  };
  let remoteReturn: Page = 'home';
  const openRemote = (tab: RemoteTab): void => {
    if (page !== 'remote') remoteReturn = page;
    remote.show(tab);
    setPage('remote');
  };
  const remote = new RemotePage({ jobs, back: () => setPage(remoteReturn), open: openRemote, changed: () => menus?.refresh() });
  overlay.append(remote.bar.root, remote.ask.root);
  const deskRun = (id: string): void => {
    if (!inDesktop()) { toast('The desktop utilities run in the formtools desktop app.'); return; }
    deskPage.handleShortcut(id);
  };
  const runWith = (command: string, paths: string[]): void => {
    if (!paths.length) return;
    if (page !== 'tool' && page !== 'util' && page !== 'desk') toolReturn = page;
    const batch = ({ 'tool-convert': 'convert', 'tool-resize': 'resize', 'tool-rename': 'rename' } as Record<string, ToolId>)[command];
    if (batch) { tools.show(batch, paths); setPage('tool'); return; }
    const util = ({ 'util-hash': 'hash', 'util-dupes': 'dupes', 'util-disk': 'disk', 'util-cleanup': 'cleanup' } as Record<string, UtilId>)[command];
    if (util) { utilities.show(util, paths); setPage('util'); return; }
    if (command === 'view-info') {
      void openPath(paths[0]).then(() => {
        const button = viewer.root.querySelector<HTMLElement>('[data-act="info"]');
        if (button && !button.classList.contains('is-on')) button.click();
      });
      return;
    }
    if (command === 'open-in' || command === 'reveal') {
      if (!inDesktop()) { toast(command === 'reveal' ? 'Show in folder works in the desktop app.' : 'Open in its app works in the desktop app.'); return; }
      for (const p of command === 'reveal' ? paths.slice(0, 1) : paths) void (command === 'reveal' ? host.reveal(p) : host.openDefault(p));
      return;
    }
    void openPath(paths[0]);
  };
  area.append(home.root, browser.root, viewer.root, tools.root, utilities.root, deskPage.root, remote.root);
  if (!onAndroid()) enhanceAllSelects();

  const anyOverlay = (): boolean => settings.isOpen || palette.isOpen || saveDialog.isOpen || remote.ask.isOpen;
  const desktopOnly = (): boolean => !onAndroid();
  const isText = (t: EventTarget | null): boolean => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;

  commands.add(
    { id: 'go-home', label: 'Home', group: 'Go', description: 'Show the Home screen with every tool.', useWhen: 'Use when the person wants the start page.', keys: ['Mod+Shift+H'], run: () => setPage('home'), checked: () => page === 'home' },
    { id: 'go-browse', label: 'Browser', group: 'Go', description: 'Show the folder browser.', useWhen: 'Use when the person wants to look through a folder.', keys: ['Mod+B'], run: () => setPage('browse'), checked: () => page === 'browse' },
    { id: 'tool-convert', label: 'Batch Convert...', group: 'Tools', description: 'Convert pictures in batches with an ordered list of actions, presets and naming tokens.', useWhen: 'Use when many pictures need the same changes or a new format.', keys: ['Mod+Shift+C'], run: () => openTool('convert'), checked: () => page === 'tool' && tools.current === 'convert' },
    { id: 'tool-resize', label: 'Resize Pictures...', group: 'Tools', description: 'Resize pictures to a size, a box or a percentage.', useWhen: 'Use when pictures need to be smaller or a fixed size.', keys: ['Mod+Shift+E'], run: () => openTool('resize'), checked: () => page === 'tool' && tools.current === 'resize' },
    { id: 'tool-rename', label: 'Rename...', group: 'Tools', description: 'Rename files and folders with rules, counters, dates and a live preview.', useWhen: 'Use when many files need consistent names.', keys: ['Mod+Shift+N'], run: () => openTool('rename'), checked: () => page === 'tool' && tools.current === 'rename' },
    { id: 'util-dupes', label: 'Find Duplicates...', group: 'Tools', description: 'Find identical files or similar pictures in folders, then move chosen copies to the trash.', useWhen: 'Use when the person wants to free space taken by copies.', keys: ['Mod+Shift+D'], run: () => openUtil('dupes'), checked: () => page === 'util' && utilities.current === 'dupes' },
    { id: 'util-disk', label: 'Disk Usage...', group: 'Tools', description: 'Measure a folder and show what takes the space as a treemap.', useWhen: 'Use when the person asks what fills a disk or folder.', keys: ['Mod+Shift+U'], run: () => openUtil('disk'), checked: () => page === 'util' && utilities.current === 'disk' },
    { id: 'util-hash', label: 'Checksums...', group: 'Tools', description: 'Compute SHA-256, BLAKE3 and other checksums for many files, compare with a published value, or verify a sums file.', useWhen: 'Use when the person wants to check that a download or copy is intact.', run: () => openUtil('hash'), checked: () => page === 'util' && utilities.current === 'hash' },
    { id: 'util-cleanup', label: 'Clean Up...', group: 'Tools', description: 'Find empty folders and broken pictures or media files.', useWhen: 'Use when the person wants to tidy a folder tree.', run: () => openUtil('cleanup'), checked: () => page === 'util' && utilities.current === 'cleanup' },
    { id: 'util-templates', label: 'New from Template...', group: 'File', description: 'Create a file or folder from a template in the current folder.', useWhen: 'Use when the person wants a new starter file or project folder.', keys: ['Mod+Alt+N'], run: () => openUtil('templates'), checked: () => page === 'util' && utilities.current === 'templates' },
    { id: 'util-locks', label: 'Who Has This Open...', group: 'Tools', description: 'List the programs that hold a file open.', useWhen: 'Use when a file will not delete, move or rename.', run: () => openUtil('locks'), checked: () => page === 'util' && utilities.current === 'locks' },
    { id: 'desk-picker', label: 'Pick a Colour', group: 'Desktop', description: 'Freeze the screen and pick any pixel; the value is copied in the chosen format.', useWhen: 'Use when the person wants a colour from anywhere on screen.', run: () => deskRun('picker') },
    { id: 'desk-ruler', label: 'Measure the Screen', group: 'Desktop', description: 'Freeze the screen and measure bounds or the spacing between edges in pixels.', useWhen: 'Use when the person wants a size or a gap on screen.', run: () => deskRun('ruler') },
    { id: 'desk-text', label: 'Extract Text from the Screen', group: 'Desktop', description: 'Draw a box around any text on screen and copy it, recognised on this computer.', useWhen: 'Use when text on screen cannot be selected.', run: () => deskRun('text') },
    { id: 'desk-zoom', label: 'Zoom and Draw', group: 'Desktop', description: 'Zoom into the screen and draw, type and point on it.', useWhen: 'Use for presenting or pointing something out.', run: () => deskRun('zoom') },
    { id: 'desk-draw', label: 'Draw on the Screen', group: 'Desktop', description: 'Draw shapes, arrows and text over the frozen screen; Ctrl+C copies the result.', useWhen: 'Use for annotating a screenshot quickly.', run: () => deskRun('draw') },
    { id: 'desk-timer', label: 'Break Timer', group: 'Desktop', description: 'A full-screen countdown.', useWhen: 'Use for breaks, talks and workshops.', run: () => deskRun('timer') },
    { id: 'desk-topmost', label: 'Always on Top', group: 'Desktop', description: 'Pin the frontmost window of another app above the rest, or unpin it.', useWhen: 'Use when a window should stay visible.', run: () => openDesk('topmost') },
    { id: 'desk-awake', label: 'Awake...', group: 'Desktop', description: 'Keep the computer awake for a while or until turned off.', useWhen: 'Use during long copies, renders or talks.', run: () => openDesk('awake') },
    { id: 'desk-hosts', label: 'Hosts File...', group: 'Desktop', description: 'Edit the hosts file with checks and a backup before every save.', useWhen: 'Use to point a name at an address on this computer.', run: () => openDesk('hosts') },
    { id: 'desk-env', label: 'Environment Variables...', group: 'Desktop', description: 'See and change environment variables per scope where the system allows it.', useWhen: 'Use to set PATH or a tool variable for the person.', run: () => openDesk('env') },
    { id: 'remote-share', label: 'Share This Screen...', group: 'Desktop', description: 'Remote Help: let someone you know see this screen, and use it only if you allow that too.', useWhen: 'Use when the person wants help from someone they reached themselves.', run: () => openRemote('share'), checked: () => remote.live && remote.current === 'share' },
    { id: 'remote-view', label: 'Help Someone...', group: 'Desktop', description: 'Remote Help: see the screen of someone you know on the same network, with the address and code they read to you.', useWhen: 'Use when the person helps somebody else with their computer.', run: () => openRemote('view'), checked: () => remote.live && remote.current === 'view' },
    { id: 'remote-stop', label: 'Stop Remote Help', group: 'Desktop', description: 'End Remote Help at once, whichever side this computer is.', useWhen: 'Use when Remote Help should end now.', enabled: () => remote.live, run: () => remote.stop() },
    { id: 'go-desk', label: 'Desktop Utilities', group: 'Go', description: 'Show the desktop utilities page.', useWhen: 'Use when the person wants colour history, Awake or the hosts file.', run: () => openDesk('picker'), checked: () => page === 'desk' },
    { id: 'select-all-files', label: 'Select All Files', group: 'Edit', description: 'Select everything in the browser.', useWhen: 'Use before a batch tool.', enabled: () => page === 'browse', run: () => browser.selectAll() },
    { id: 'go-viewer', label: 'Viewer', group: 'Go', description: 'Return to the image last opened.', useWhen: 'Use when the person wants the viewer back.', run: () => setPage('view'), enabled: () => viewer.current !== null, checked: () => page === 'view' },
    { id: 'open-folder', label: 'Open Folder...', group: 'File', description: 'Pick a folder and browse it.', useWhen: 'Use when the person names a folder to look at.', keys: ['Mod+Shift+O'], run: async () => {
      if (inDesktop()) { const p = await host.pickFolder(); if (p) void openPath(p); }
      else if (onAndroid()) { const home = await api.home().catch(() => null); const to = home?.android?.access ? home.roots[0].path : await androidInbox(); if (to) void openPath(to); }
      else { setPage('browse'); browser.focusPath(); }
    } },
    { id: 'open-files', label: 'Open...', group: 'File', description: 'Pick a file and view it.', useWhen: 'Use when the person names a file to view.', keys: ['Mod+O'], run: async () => {
      if (inDesktop()) { const p = await host.pickFiles(); if (p?.length) void openPath(p[0]); }
      else if (onAndroid()) { const p = await androidPick(true); if (p.length) void openPath(p.length > 1 ? p[0].replace(/[\\/][^\\/]+$/, '') : p[0]); }
      else { setPage('browse'); browser.focusPath(); }
    } },
    { id: 'save-copy', label: 'Save a Copy...', group: 'File', description: 'Android: save the file shown in the viewer to a place you pick, through Android\'s save sheet.', useWhen: 'Use when the person wants a file out of formtools on Android.', enabled: () => onAndroid() && page === 'view' && viewer.current !== null, run: () => { const c = viewer.current; if (c) void androidSave(c.path, c.name); } },
    { id: 'allow-files', label: 'Allow File Access...', group: 'File', description: 'Android: open the "All files access" setting, so shared folders and SD cards can be browsed.', useWhen: 'Use when shared folders are missing from the browser on Android.', enabled: () => onAndroid() && browser.needsAccess, run: () => { setPage('browse'); void browser.allow(); } },
    { id: 'open-path', label: 'Open Path', group: 'File', description: 'Open a file or folder by its full path (argument: path).', useWhen: 'Use when an agent has the exact path.', run: (a) => { const p = typeof a?.path === 'string' ? a.path : ''; if (p) void openPath(p); } },
    { id: 'reveal', label: 'Show in Folder', group: 'File', description: 'Show the current file in the system file manager.', useWhen: 'Use when the person wants the file in Finder or Explorer.', keys: ['Mod+Shift+R'], enabled: () => inDesktop() && page === 'view' && viewer.current !== null, run: () => { const c = viewer.current; if (c) void host.reveal(c.path); } },
    { id: 'open-in', label: 'Open in Its App', group: 'File', description: 'Hand the current file to the app that makes it.', useWhen: 'Use when the person wants to edit the file.', keys: ['Mod+E'], enabled: () => page === 'view' && viewer.current !== null, run: () => { const c = viewer.current; if (c) openIn(c); } },
    { id: 'next', label: 'Next Item', group: 'View', description: 'Show the next file in the folder.', useWhen: 'Use when stepping forward through images.', enabled: () => page === 'view', run: () => viewer.step(1) },
    { id: 'previous', label: 'Previous Item', group: 'View', description: 'Show the previous file in the folder.', useWhen: 'Use when stepping back through images.', enabled: () => page === 'view', run: () => viewer.step(-1) },
    { id: 'palette', label: 'Commands...', group: 'View', description: 'Search every command.', useWhen: 'Use when the person does not know where a command lives.', keys: ['Mod+K'], run: () => palette.open() },
    { id: 'toggle-light', label: 'Light or Dark', group: 'View', description: 'Switch between the dark and light themes.', useWhen: 'Use when the person asks for light or dark mode.', keys: ['Mod+Shift+L'], run: () => { const p = loadPrefs(); setTheme(THEMES[readChoice().theme]?.light ? p.themeDark : p.themeLight); } },
    { id: 'zoom-in', label: 'Zoom In', group: 'View', description: 'Make the whole interface 10% larger, up to 200%.', useWhen: 'Use when the person finds the interface too small.', keys: ['Mod+='], run: () => void zoomIn() },
    { id: 'zoom-out', label: 'Zoom Out', group: 'View', description: 'Make the whole interface 10% smaller, down to 50%.', useWhen: 'Use when the person wants more on screen.', keys: ['Mod+-'], run: () => void zoomOut() },
    { id: 'zoom-reset', label: 'Actual Size', group: 'View', description: 'Set the interface back to 100%.', useWhen: 'Use when the person wants the normal size back.', keys: ['Mod+0'], run: () => void zoomReset() },
    { id: 'terminal-toggle', label: 'Terminal', group: 'View', description: 'Show or hide the terminal dock; programs in it keep running while it is hidden.', useWhen: 'Use when the person wants a shell or the dock.', keys: ['Mod+J'], checked: () => termDock.isOpen(), run: () => (onAndroid() ? termDock.toggle(!termDock.isOpen(), 'none') : termDock.toggle()) },
    { id: 'terminal-new', label: 'New Terminal', group: 'View', description: 'Open a new shell tab in the terminal dock.', useWhen: 'Use when the person wants another shell.', enabled: desktopOnly, run: () => void termDock.newTerminal() },
    { id: 'claude-code', label: 'Claude Code', group: 'View', description: 'Show Claude Code in a terminal tab with formtools connected, or hide the dock while it is showing.', useWhen: 'Use when the person wants Claude Code to work on their files.', keys: ['Mod+Shift+J'], enabled: desktopOnly, checked: () => termDock.isShowing('claude'), run: () => void termDock.toggleKind('claude') },
    { id: 'claude-chat', label: 'Chat with Claude', group: 'View', description: 'Show the Chat tab in the terminal dock, or hide the dock while it is showing.', useWhen: 'Use when the person wants to ask Claude about their files in a chat.', keys: ['Mod+Alt+J'], enabled: desktopOnly, checked: () => termDock.isShowing('chat'), run: () => void termDock.toggleKind('chat') },
    ...([['claude', 'Claude Code'], ['codex', 'Codex'], ['opencode', 'OpenCode'], ['grok', 'Grok Build'], ['cursor', 'Cursor'], ['antigravity', 'Antigravity'], ['ollama', 'Ollama']] as const).map(([kind, name]) => ({
      id: `install-${kind}`, label: `Install ${name}`, group: 'View', description: `Run the maker's install command for ${name} in a new terminal tab, which shows the command.`, useWhen: `Use when the person wants ${name} on this computer.`, enabled: desktopOnly, run: () => void termDock.install(kind),
    })),
    { id: 'settings', label: 'Preferences...', group: 'formtools', description: 'Open Preferences.', useWhen: 'Use when the person wants to change a setting.', keys: ['Mod+,'], run: () => settings.open() },
    { id: 'providers', label: 'Providers...', group: 'formtools', description: 'Open Preferences at Providers: the language model the Assistant uses, its address, model and key.', useWhen: 'Use when the person wants to set up OpenCode, Anthropic, OpenAI, Ollama or another model provider.', run: () => settings.open('Providers') },
    { id: 'window-minimize', label: 'Minimize', group: 'Window', description: 'Minimize the formtools window.', useWhen: 'Use when the person wants the window out of the way.', enabled: () => inDesktop(), run: () => void import('@tauri-apps/api/window').then((m) => m.getCurrentWindow().minimize()).catch(() => undefined) },
    { id: 'window-maximize', label: 'Maximize or Restore', group: 'Window', description: 'Make the formtools window fill the screen, or bring it back to its size.', useWhen: 'Use when the person wants more room or the window back.', enabled: () => inDesktop(), run: () => void import('@tauri-apps/api/window').then((m) => m.getCurrentWindow().toggleMaximize()).catch(() => undefined) },
    { id: 'desktop-titlebar', label: "Use the Desktop's Titlebar", group: 'Window', description: "Linux: keep the desktop's own titlebar with the menus in a row under it, instead of formtools' titlebar.", useWhen: "Use when the person prefers the desktop's window frame.", enabled: () => linuxDesktop(), checked: () => titleBarMode() === 'desktop', run: () => void setDesktopTitleBar(titleBarMode() !== 'desktop').then(() => { captions.sync(); menus?.refresh(); }) },
    { id: 'assistant', label: 'Assistant', group: 'Window', description: 'Show the Assistant tab in the dock, which asks the chosen language model provider to work through formtools\' commands.', useWhen: 'Use when the person wants to ask a model of their own choosing for help.', checked: () => termDock.isOpen() && [...shell.querySelectorAll('.ft-dock-tab.is-app.is-on')].some((tab) => tab.textContent?.trim() === 'Assistant'), run: () => showAssistant() },
    { id: 'undo', label: 'Undo', group: 'Edit', description: 'Undo in the focused text field.', useWhen: 'Use in text fields.', keys: ['Mod+Z'], enabled: () => isText(document.activeElement), run: () => document.execCommand('undo') },
    { id: 'redo', label: 'Redo', group: 'Edit', description: 'Redo in the focused text field.', useWhen: 'Use in text fields.', keys: ['Mod+Shift+Z'], enabled: () => isText(document.activeElement), run: () => document.execCommand('redo') },
    { id: 'cut', label: 'Cut', group: 'Edit', description: 'Cut the selected text.', useWhen: 'Use in text fields.', keys: ['Mod+X'], enabled: () => isText(document.activeElement), run: () => document.execCommand('cut') },
    { id: 'copy', label: 'Copy', group: 'Edit', description: 'Copy the selected text, or the current file path in the viewer.', useWhen: 'Use to copy text or a path.', keys: ['Mod+C'], run: () => {
      if (isText(document.activeElement) || (window.getSelection()?.toString() ?? '') !== '') { document.execCommand('copy'); return; }
      const c = viewer.current;
      if (page === 'view' && c) void navigator.clipboard.writeText(c.path).then(() => toast('Path copied.')).catch(() => undefined);
    } },
    { id: 'paste', label: 'Paste', group: 'Edit', description: 'Paste into the focused text field.', useWhen: 'Use in text fields.', keys: ['Mod+V'], enabled: () => isText(document.activeElement), run: () => document.execCommand('paste') },
    { id: 'select-all', label: 'Select All', group: 'Edit', description: 'Select all text in the focused field.', useWhen: 'Use in text fields.', keys: ['Mod+A'], enabled: () => isText(document.activeElement), run: () => document.execCommand('selectAll') },
  );
  registerDemos(commands, (p) => openPath(p));

  const MENUS: MenuDef[] = [
    { label: 'File', items: ['open-files', 'open-folder', 'util-templates', '-', ...(onAndroid() ? ['save-copy', 'allow-files'] : ['open-in', 'reveal'])] },
    { label: 'Edit', items: ['undo', 'redo', '-', 'cut', 'copy', 'paste', 'select-all', '-', 'settings', 'providers'] },
    { label: 'View', items: ['go-home', 'go-browse', 'go-viewer', '-', 'previous', 'next', '-', 'palette', 'toggle-light', '-', 'zoom-in', 'zoom-out', 'zoom-reset'] },
    { label: 'Tools', items: ['tool-convert', 'tool-resize', 'tool-rename', '-', 'util-dupes', 'util-disk', 'util-hash', 'util-cleanup', 'util-locks', '-', 'select-all-files'] },
    { label: 'Desktop', items: ['desk-picker', 'desk-ruler', 'desk-text', 'desk-zoom', 'desk-draw', 'desk-timer', '-', 'desk-topmost', 'desk-awake', '-', 'desk-hosts', 'desk-env', '-', 'remote-share', 'remote-view', 'remote-stop', '-', 'go-desk'] },
    { label: 'Window', items: [...(wantsCustomTitleBar() || linuxDesktop() ? ['window-minimize', 'window-maximize', '-'] : []), 'terminal-toggle', ...(onAndroid() ? [] : ['terminal-new', 'claude-code', 'claude-chat']), 'assistant', ...(linuxDesktop() ? ['-', 'desktop-titlebar'] : [])] },
    { label: 'Help', items: [{ label: 'Demos', items: DEMOS.map((d) => demoCommand(d.id)) }, '-', 'palette'] },
  ];

  let menus: NativeMenus | null = null;
  if (wantsNativeMenus()) {
    menus = new NativeMenus(commands, MENUS);
    void menus.build().catch((err) => { console.error('formtools: the macOS menu bar could not be built; the in-window menu bar stays hidden on macOS', err); });
  }
  const bar = new MenuBar(commands, MENUS, overlay);
  q(header, '.ft-tb-brand').after(bar.root);
  const brand = q<HTMLElement>(header, '.ft-tb-brand');
  new ResizeObserver(() => header.style.setProperty('--cv-tb-lead', `${brand.offsetWidth + bar.root.offsetWidth}px`)).observe(bar.root);
  const captions = new CaptionButtons(header);
  settings.onTitleBar(() => captions.sync());

  window.addEventListener('keydown', (e) => { if (!e.defaultPrevented && scaleChord(e)) e.preventDefault(); });
  void syncScale();
  commands.bindKeys(window, (e) => anyOverlay() || (isText(e.target) && !(e.metaKey || e.ctrlKey)) || bar.isOpen);
  header.addEventListener('click', (e) => {
    const cmd = (e.target instanceof Element ? e.target.closest<HTMLElement>('[data-cmd]') : null)?.dataset.cmd;
    if (cmd) commands.run(cmd);
  });
  connectBridge(commands, (msg) => outsideAgents.message(msg));

  const dropTarget = (paths: string[]): void => { if (paths.length) void openPath(paths[0]); };
  if (inDesktop()) {
    void import('@tauri-apps/api/webview').then((m) => m.getCurrentWebview().onDragDropEvent((ev) => {
      if (ev.payload.type === 'drop') { if (page === 'home') home.receive(ev.payload.paths); else dropTarget(ev.payload.paths); }
      setClass(document.documentElement, 'is-dragging-files', ev.payload.type === 'enter' || ev.payload.type === 'over');
    })).catch(() => undefined);
    void host.onOpenPaths(dropTarget);
    const pending = new Map<string, { paths: string[]; timer: number }>();
    const runTool = (tool: string, paths: string[]): void => {
      if (tool === 'view') { if (paths.length) void openPath(paths[0]); return; }
      if (page !== 'tool' && page !== 'util' && page !== 'desk') toolReturn = page;
      if (tool === 'convert' || tool === 'resize' || tool === 'rename') { tools.show(tool, paths); setPage('tool'); return; }
      const util = ({ hash: 'hash', dupes: 'dupes', disk: 'disk' } as Record<string, UtilId>)[tool];
      if (util) { utilities.show(util, paths); setPage('util'); return; }
      if (paths.length) void openPath(paths[0]);
    };
    void host.onOpenTool((tool, paths) => {
      const cur = pending.get(tool) ?? { paths: [], timer: 0 };
      cur.paths.push(...paths.filter((p) => !cur.paths.includes(p)));
      window.clearTimeout(cur.timer);
      cur.timer = window.setTimeout(() => { pending.delete(tool); runTool(tool, cur.paths); }, 400);
      pending.set(tool, cur);
    });
  } else if (onAndroid()) {
    listenAndroid((paths) => { if (paths.length) void openPath(paths.length > 1 ? paths[0].replace(/[\\/][^\\/]+$/, '') : paths[0]); });
  } else {
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => { e.preventDefault(); toast('In a browser tab, type a folder path in the browser bar. Dropping files works in the desktop app.'); });
  }

  const watchEngine = async (): Promise<void> => {
    try {
      const h = await api.health();
      status.setEngine('up', `Engine ${h.version}`);
      return;
    } catch {
      status.setEngine('down', 'Engine not answering');
    }
    window.setTimeout(() => void watchEngine(), 2000);
  };

  const start = loadPrefs().startPage;
  setPage(start === 'browse' ? 'browse' : 'home');
  void browser.start();
  void watchEngine();
  remote.start();
  if (lastViewerPath) browser.selectPath(lastViewerPath);

  const applyCaps = (caps: DeskCaps | null): void => {
    home.applySupport((needs) => !caps || caps.utilities[needs as keyof DeskCaps['utilities']]?.ok !== false);
  };
  const caps = inDesktop()
    ? Promise.race([desk.caps().catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), 1500))]).then((c) => { applyCaps(c); return c; })
    : Promise.resolve(null);
  if (inDesktop()) {
    void desk.onShortcut((id) => deskPage.handleShortcut(id));
    void desk.onResult((r) => deskPage.handleResult(r));
    deskPrefs.onBindingsChange(() => void deskPrefs.apply());
    void caps.then(() => deskPrefs.apply());
  }

  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  void Promise.all([fonts, caps]).then(() => { revealApp(); void appMenu.announce(); });
}
