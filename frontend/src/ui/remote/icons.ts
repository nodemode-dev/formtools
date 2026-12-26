import { ICONS } from '../icons';

const s = (body: string): string =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

const REMOTE_ICONS: Record<string, string> = {
  ftRemote: s('<rect x="2.5" y="4" width="13" height="9.5" rx="1.5"/><path d="M6 17h6M9 13.5V17"/><path d="M13.5 20.5h6a2 2 0 0 0 2-2V10"/><path d="M19 12.5L21.5 10 24 12.5" transform="translate(-0.5 0)"/>'),
  ftShareScreen: s('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/><path d="M12 13V7.5M9.5 10L12 7.5l2.5 2.5"/>'),
  ftHelpSomeone: s('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/><path d="M10 7l5 3-2.2.6L11.7 13z"/>'),
  ftStopSquare: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
};

Object.assign(ICONS, REMOTE_ICONS);
