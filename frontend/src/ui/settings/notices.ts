import { el, q, setText } from '../dom';
import { keyed } from '../../io/window-key';

const LOADING = 'Loading the notices...';
const FAILED = 'The notices could not be loaded. THIRD-PARTY-NOTICES.txt beside the app holds the same text.';

export async function noticesText(): Promise<string> {
  const res = await fetch('/api/notices', keyed());
  if (!res.ok) throw new Error(`The engine answered ${res.status}.`);
  return res.text();
}

export function thirdPartyNotices(load: () => Promise<string> = noticesText): HTMLElement {
  const section = el<HTMLDetailsElement>('<details class="ft-notices"><summary></summary><pre class="ft-notices-text" tabindex="0"></pre></details>');
  setText(q(section, 'summary'), 'Third-party notices');
  const text = q<HTMLElement>(section, '.ft-notices-text');
  setText(text, LOADING);
  let asked = false;
  section.addEventListener('toggle', () => {
    if (!section.open || asked) return;
    asked = true;
    load()
      .then((body) => { setText(text, body); })
      .catch(() => {
        asked = false;
        setText(text, FAILED);
      });
  });
  return section;
}
