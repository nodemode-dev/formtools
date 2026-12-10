import { host, inDesktop, type DesktopEntryStatus } from '../io/host';
import { el, setHidden } from './dom';
import { toggleRow } from './settings/rows';
import { toast } from './toast';

const ADDED = 'FormTools was added to your applications menu. You can remove it now or turn this off at any time in Settings.';

export class AppMenuRow {
  readonly root = el<HTMLElement>('<div class="ft-appmenu" hidden></div>');
  private known: DesktopEntryStatus | null = null;
  private readonly row = toggleRow('Add to the applications menu (AppImage)', (on) => void this.set(on), 'desktopEntry');

  constructor() {
    this.root.append(this.row.el);
  }

  async announce(): Promise<void> {
    if (!inDesktop()) return;
    this.known = await host.desktopEntryStatus();
    this.refresh();
    if (this.known?.outcome === 'added') toast(ADDED, 'info', 15000, { label: 'Remove', run: () => void this.set(false) });
  }

  refresh(): void {
    setHidden(this.root, !this.known?.appimage);
    this.row.set(!!this.known?.enabled);
  }

  private async set(on: boolean): Promise<void> {
    await host.desktopEntrySet(on);
    this.known = await host.desktopEntryStatus();
    this.refresh();
    toast(this.known?.enabled ? 'FormTools is in your applications menu.' : 'FormTools left your applications menu.');
  }
}
