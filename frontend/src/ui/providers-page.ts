import { loadProviders, onProviders, providerModels, saveProviders, setProviderKey, type Provider, type ProviderState } from '../io/providers';
import { el, patchList, q, setDisabled, setHidden, setText } from './dom';
import { note, toggleRow } from './settings/rows';

const setValue = (input: HTMLInputElement | HTMLSelectElement, value: string): void => {
  if (input.value !== value && document.activeElement !== input) input.value = value;
};

const field = (label: string, control: HTMLElement): HTMLElement => {
  const node = el('<div class="cv-field"><span></span></div>');
  setText(q(node, 'span'), label);
  node.append(control);
  return node;
};

const inline = (...parts: HTMLElement[]): HTMLElement => {
  const box = el('<div class="ft-prov-inline"></div>');
  box.append(...parts);
  return box;
};

/** Preferences, Providers (contract C2): the language model the Assistant uses, one of the presets or your own, with its
 *  address, model and key, and the switch that turns the Assistant on. Built once; a new state patches it in place. */
export class ProvidersPage {
  readonly root = el('<div class="ft-providers"></div>');
  private state: ProviderState | null = null;
  private readonly enabled = toggleRow('Turn on the Assistant', (v) => { void saveProviders({ assistant: { enabled: v } }).catch((e) => this.fail(e)); }, 'assistantEnabled');
  private readonly pick = el<HTMLSelectElement>('<select class="cv-input" aria-label="Provider"></select>');
  private readonly name = el<HTMLInputElement>('<input class="cv-input" type="text" spellcheck="false" autocomplete="off" maxlength="80" aria-label="Name">');
  private readonly address = el<HTMLInputElement>('<input class="cv-input" type="url" spellcheck="false" autocomplete="off" aria-label="Address">');
  private readonly model = el<HTMLInputElement>('<input class="cv-input" type="text" spellcheck="false" autocomplete="off" list="ft-provider-models" aria-label="Model">');
  private readonly listed = el<HTMLDataListElement>('<datalist id="ft-provider-models"></datalist>');
  private readonly key = el<HTMLInputElement>('<input class="cv-input" type="password" enterkeyhint="done" spellcheck="false" autocomplete="off" aria-label="Key">');
  private readonly clearKey = el<HTMLButtonElement>('<button class="cv-btn" type="button">Forget the key</button>');
  private readonly remove = el<HTMLButtonElement>('<button class="cv-btn" type="button">Remove this provider</button>');
  private readonly nameRow = field('Name', this.name);
  private readonly keySaid = el('<p class="cv-note" role="status"></p>');
  private readonly said = el('<p class="cv-note" role="status"></p>');

  constructor() {
    const load = el<HTMLButtonElement>('<button class="cv-btn" type="button">List models</button>');
    const saveKey = el<HTMLButtonElement>('<button class="cv-btn" type="button">Save the key</button>');
    const add = el<HTMLButtonElement>('<button class="cv-btn" type="button">Add your own provider</button>');
    this.root.append(
      this.enabled.el,
      note('Off by default. When it is on, the Assistant tab in the dock asks the provider below, and the model works only through formtools\' own commands, the same ones the menus and shortcuts run.'),
      field('Provider', this.pick),
      note('OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama and LM Studio are ready to use; add your own for any OpenAI-compatible service.'),
      this.nameRow,
      field('Address', this.address),
      note('Ready-made providers keep their own address; Ollama, LM Studio and your own can point anywhere on your network.'),
      field('Model', inline(this.model, load, this.listed)),
      field('Key', inline(this.key, saveKey, this.clearKey)),
      this.keySaid,
      inline(add, this.remove),
      this.said,
    );
    this.pick.addEventListener('change', () => { this.listed.replaceChildren(); void this.store(() => undefined); });
    this.name.addEventListener('change', () => void this.store((p) => { p.name = this.name.value.trim(); }));
    this.address.addEventListener('change', () => { if (!this.address.readOnly) void this.store((p) => { p.base_url = this.address.value.trim(); }); });
    this.model.addEventListener('change', () => void this.store((p) => { p.model = this.model.value.trim(); }));
    load.addEventListener('click', () => this.models());
    saveKey.addEventListener('click', () => this.saveKey());
    this.key.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.saveKey(); } });
    this.clearKey.addEventListener('click', () => { const p = this.current(); if (p) void setProviderKey(p.id, '').catch((e) => this.fail(e)); });
    add.addEventListener('click', () => this.addOwn());
    this.remove.addEventListener('click', () => this.removeOwn());
    onProviders((s) => this.paint(s));
  }

  refresh(): void { void loadProviders().catch((e) => this.fail(e)); }

  private fail(err: unknown): void { setText(this.said, err instanceof Error ? err.message : String(err)); }

  private current(): Provider | undefined { return this.state?.providers.list.find((p) => p.id === this.pick.value); }

  private paint(s: ProviderState): void {
    this.state = s;
    this.enabled.set(s.assistant.enabled);
    const named = (node: HTMLElement, p: Provider): void => { const o = node as HTMLOptionElement; if (o.value !== p.id) o.value = p.id; setText(o, p.name || p.id); };
    patchList(this.pick, s.providers.list, {
      key: (p) => p.id,
      create: (p) => { const o = document.createElement('option'); named(o, p); return o; },
      update: named,
    });
    if (this.pick.value !== s.providers.active) this.pick.value = s.providers.active;
    const p = this.current();
    if (!p) return;
    const local = p.kind === 'custom' || !!s.presets.find((x) => x.id === p.id)?.local;
    setHidden(this.nameRow, p.kind !== 'custom');
    setHidden(this.remove, p.kind !== 'custom');
    setValue(this.name, p.name);
    setValue(this.address, p.base_url);
    if (this.address.readOnly === local) this.address.readOnly = !local;
    setValue(this.model, p.model);
    const k = s.keys.find((x) => x.id === p.id);
    const where = k?.kept === 'keychain' ? 'Kept in the system keychain' : 'Kept in an encrypted file only you can read';
    setText(this.keySaid, k?.error ? k.error : !k?.present ? 'No key saved. Local providers such as Ollama and LM Studio usually need none.' : k.last4 ? `${where}, ending ${k.last4}.` : `${where}.`);
    setDisabled(this.clearKey, !k?.present);
  }

  private async store(change: (p: Provider) => void): Promise<void> {
    if (!this.state) return;
    const list = this.state.providers.list.map((p) => ({ ...p }));
    const p = list.find((x) => x.id === this.pick.value);
    if (p) change(p);
    try {
      await saveProviders({ providers: { active: this.pick.value, list } });
      setText(this.said, '');
    } catch (err) {
      this.fail(err);
    }
  }

  private models(): void {
    const p = this.current();
    if (!p) return;
    setText(this.said, `Asking ${p.name} for its models.`);
    void providerModels(p.id).then((got) => {
      patchList(this.listed, got, {
        key: (m) => m,
        create: (m) => { const o = document.createElement('option'); o.value = m; return o; },
        update: (node, m) => { const o = node as HTMLOptionElement; if (o.value !== m) o.value = m; },
      });
      setText(this.said, got.length ? `${got.length} models listed; pick one in Model.` : `${p.name} listed no models; type the model's name.`);
    }, (e) => this.fail(e));
  }

  private saveKey(): void {
    const p = this.current();
    if (!p || !this.key.value.trim()) return;
    void setProviderKey(p.id, this.key.value).then(() => { this.key.value = ''; setText(this.said, ''); }, (e) => this.fail(e));
  }

  private addOwn(): void {
    if (!this.state) return;
    const used = new Set(this.state.providers.list.map((p) => p.id));
    let n = 1;
    while (used.has(`custom-${n}`)) n++;
    const id = `custom-${n}`;
    const list = [...this.state.providers.list, { id, kind: 'custom' as const, name: `My provider ${n}`, base_url: '', model: '', key_ref: `provider:${id}` }];
    void saveProviders({ providers: { active: id, list } }).catch((e) => this.fail(e));
  }

  private removeOwn(): void {
    const p = this.current();
    if (!this.state || p?.kind !== 'custom') return;
    const list = this.state.providers.list.filter((x) => x.id !== p.id);
    void setProviderKey(p.id, '')
      .catch(() => undefined)
      .then(() => saveProviders({ providers: { active: list[0]?.id ?? '', list } }))
      .catch((e) => this.fail(e));
  }
}
