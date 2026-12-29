import { el, q, setClass, setHidden, setText } from './dom';
import { icon } from './icons';

const MANY = 15;
const PAD = 4;

export function enhanceSelect(select: HTMLSelectElement): void {
  const btn = el<HTMLButtonElement>(`<button class="cv-dd-btn" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="cv-dd-label"></span>${icon('chevronDown', 12)}</button>`);
  const pop = el<HTMLElement>('<div class="cv-dd-pop" role="listbox" hidden><input class="cv-dd-search" enterkeyhint="done" type="search" placeholder="Search" aria-label="Search the list"><div class="cv-dd-list"></div></div>');
  const list = q<HTMLElement>(pop, '.cv-dd-list'), search = q<HTMLInputElement>(pop, '.cv-dd-search');
  for (const c of Array.from(select.classList)) btn.classList.add(c);
  const name = select.getAttribute('aria-label') ?? '';
  if (name) btn.setAttribute('aria-label', name);
  btn.title = select.title;
  select.classList.add('cv-dd-native');
  select.tabIndex = -1;
  select.after(btn);
  (document.getElementById('overlay-root') ?? document.body).appendChild(pop);

  let picked = 0;
  const items = (): HTMLElement[] => Array.from(list.querySelectorAll<HTMLElement>('.cv-dd-item'));
  const mark = (): void => items().forEach((n, i) => setClass(n, 'is-picked', i === picked));
  const label = (): void => {
    setText(q(btn, '.cv-dd-label'), select.selectedOptions[0]?.textContent ?? '');
    if (btn.disabled !== select.disabled) btn.disabled = select.disabled;
    if (btn.hidden !== select.hidden) btn.hidden = select.hidden;
  };
  for (const key of ['value', 'disabled', 'selectedIndex'] as const) {
    const own = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, key) as PropertyDescriptor;
    Object.defineProperty(select, key, { configurable: true, get() { return own.get?.call(select); }, set(v) { own.set?.call(select, v); label(); } });
  }
  new MutationObserver(label).observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'disabled'] });
  select.addEventListener('change', label);

  const close = (): void => {
    if (pop.hidden) return;
    setHidden(pop, true);
    btn.setAttribute('aria-expanded', 'false');
  };
  const fill = (): void => {
    const word = search.value.trim().toLowerCase();
    list.textContent = '';
    for (const node of Array.from(select.children)) {
      const group = node instanceof HTMLOptGroupElement ? node : null;
      const shown = (group ? Array.from(group.children) : [node]).filter((o): o is HTMLOptionElement => o instanceof HTMLOptionElement && !o.hidden && (!word || (o.textContent ?? '').toLowerCase().includes(word)));
      if (!shown.length) continue;
      if (group && !word) { const head = el('<div class="cv-dd-head"></div>'); setText(head, group.label); list.appendChild(head); }
      for (const o of shown) {
        const item = el<HTMLButtonElement>(`<button class="cv-dd-item" type="button" role="option"><span></span>${icon('check', 14)}</button>`);
        const chosen = o.value === select.value;
        setText(q(item, 'span'), o.textContent ?? '');
        item.disabled = o.disabled;
        setClass(item, 'is-chosen', chosen);
        item.setAttribute('aria-selected', String(chosen));
        item.addEventListener('click', () => {
          const changed = select.value !== o.value;
          close();
          btn.focus({ preventScroll: true });
          if (changed) { select.value = o.value; select.dispatchEvent(new Event('change', { bubbles: true })); }
        });
        item.addEventListener('pointerenter', () => { picked = items().indexOf(item); mark(); });
        list.appendChild(item);
      }
    }
    picked = word ? 0 : Math.max(0, items().findIndex((n) => n.classList.contains('is-chosen')));
    mark();
  };
  const open = (): void => {
    if (btn.disabled) return;
    search.value = '';
    setHidden(search, select.options.length <= MANY);
    fill();
    pop.style.visibility = 'hidden';
    setHidden(pop, false);
    btn.setAttribute('aria-expanded', 'true');
    const r = btn.getBoundingClientRect();
    pop.style.minWidth = `${Math.round(r.width)}px`;
    const h = pop.offsetHeight, below = r.bottom + PAD;
    pop.style.left = `${Math.round(Math.max(PAD, Math.min(r.left, window.innerWidth - pop.offsetWidth - PAD)))}px`;
    pop.style.top = `${Math.round(below + h <= window.innerHeight - PAD ? below : Math.max(PAD, r.top - PAD - h))}px`;
    pop.style.visibility = '';
    const chosen = list.querySelector<HTMLElement>('.is-chosen');
    (search.hidden ? chosen ?? items()[0] ?? btn : search).focus({ preventScroll: true });
    chosen?.scrollIntoView({ block: 'nearest' });
  };

  btn.addEventListener('click', (e) => { e.preventDefault(); if (pop.hidden) open(); else close(); });
  btn.addEventListener('keydown', (e) => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && pop.hidden) { e.preventDefault(); e.stopPropagation(); open(); } });
  search.addEventListener('input', fill);
  pop.addEventListener('keydown', (e) => {
    e.stopPropagation();
    const all = items();
    if (e.key === 'Escape') { e.preventDefault(); close(); btn.focus({ preventScroll: true }); }
    else if (e.key === 'Tab') { e.preventDefault(); close(); btn.focus({ preventScroll: true }); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!all.length) return;
      picked = (picked + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length;
      mark();
      all[picked].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); all[picked]?.click(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target as Node) && !btn.contains(e.target as Node)) close(); }, true);
  window.addEventListener('blur', close);
  window.addEventListener('resize', close);
  label();
}

const OPEN_TO_ALL = 'select:not(.cv-dd-native):not([multiple]):not([size]):not([data-native])';

export function enhanceAllSelects(): void {
  const pick = (n: ParentNode): void => { for (const s of Array.from(n.querySelectorAll<HTMLSelectElement>(OPEN_TO_ALL))) enhanceSelect(s); };
  pick(document);
  new MutationObserver((records) => {
    for (const r of records) for (const node of Array.from(r.addedNodes)) {
      if (!(node instanceof HTMLElement) || !node.isConnected) continue;
      if (node instanceof HTMLSelectElement) { if (node.matches(OPEN_TO_ALL)) enhanceSelect(node); } else pick(node);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
