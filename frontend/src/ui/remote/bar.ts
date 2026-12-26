import type { RemoteSession } from '../../io/remote-api';
import { el, q, setClass, setHidden, setText } from '../dom';
import { icon } from '../icons';

export const RIGHT_WORDS = { view: 'sees the screen', control: 'uses the mouse and keyboard', files: 'can offer files' } as const;

export function whoText(s: RemoteSession): string {
  return s.peer?.name || s.peer?.address || 'Someone';
}

export function sayLive(s: RemoteSession): string {
  if (s.phase === 'stopping') return 'Stopping Remote Help';
  if (s.role === 'view') return s.phase === 'connected' ? `Helping ${whoText(s)}` : `Connecting to ${s.addresses[0] ?? 'the other computer'}`;
  if (s.phase !== 'connected') return s.phase === 'waiting' ? 'Ready to share. Nobody is connected.' : 'Getting ready to share';
  const rights = s.rights.map((r) => RIGHT_WORDS[r]);
  return rights.length ? `${whoText(s)} is connected and ${rights.length > 1 ? `${rights.slice(0, -1).join(', ')} and ${rights[rights.length - 1]}` : rights[0]}` : `${whoText(s)} is connected and sees nothing yet`;
}

export class RemoteBar {
  readonly root = el<HTMLElement>(`<div class="ft-rbar" role="region" aria-label="Remote Help" hidden>
      <span class="ft-rbar-dot"></span>
      <span class="ft-rbar-text" role="status"></span>
      <button class="ft-btn ft-rbar-open" type="button" data-rbar="open">Show</button>
      <button class="ft-btn ft-rm-stop" type="button" data-rbar="stop">${icon('ftStopSquare', 14)} Stop</button>
    </div>`);

  constructor(open: () => void, stop: () => void) {
    this.root.addEventListener('click', (e) => {
      const act = (e.target instanceof Element ? e.target.closest<HTMLElement>('[data-rbar]') : null)?.dataset.rbar;
      if (act === 'open') open();
      else if (act === 'stop') stop();
    });
  }

  update(s: RemoteSession | null, covered: boolean): void {
    const live = !!s && s.phase !== 'ended';
    setHidden(this.root, !live || covered);
    if (!s || !live) return;
    setText(q(this.root, '.ft-rbar-text'), sayLive(s));
    setClass(this.root, 'is-connected', s.phase === 'connected');
  }
}
