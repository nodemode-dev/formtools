import type { DockAppTab } from '../dock/adapter';
import { termuxAllow, termuxCheck, termuxRun, type TermuxState } from '../io/android';
import { loadProviders, providerModels, saveProviders } from '../io/providers';
import { el, patchList, q, setDisabled, setHidden, setText } from './dom';
import { icon } from './icons';

/** Android (contract C3): the agents run in Termux through the shell's shared bridge, so the dock lists those Termux has
 *  on its PATH (Claude Code, Codex, OpenCode, Grok Build), each with a Start button, or the two setup steps. Nothing is
 *  listed that Termux did not report. Built once per mount; a check changes only the sentence and the two keyed lists. */
export function termuxTab(): DockAppTab {
  return {
    id: 'termux', label: 'Termux Agents', icon: icon('terminal', 13),
    mount(host) {
      const pane = el('<div class="ft-assist"><p class="cv-note" aria-live="polite"></p><ol class="cv-note ft-termux-steps"></ol><div class="ft-prov-inline ft-termux-agents"></div><div class="ft-prov-inline"><button type="button" class="cv-btn" data-t="allow">Allow</button><button type="button" class="cv-btn" data-t="check">Check Again</button></div></div>');
      const say = q(pane, 'p'), steps = q<HTMLOListElement>(pane, 'ol'), agents = q(pane, '.ft-termux-agents');
      const allow = q<HTMLButtonElement>(pane, '[data-t="allow"]');
      const label = (node: HTMLElement, a: { id: string; label: string }): void => { node.dataset.agent = a.id; setText(node, `Start ${a.label}`); };
      const show = (st: TermuxState): void => {
        setHidden(allow, !st.installed || st.permitted);
        setHidden(steps, !st.steps.length);
        patchList(steps, st.steps, { key: (s) => s, create: (s) => { const li = document.createElement('li'); li.textContent = s; return li; }, update: () => undefined });
        patchList(agents, st.agents, {
          key: (a) => a.id,
          create: (a) => { const b = el<HTMLButtonElement>('<button type="button" class="cv-btn"></button>'); label(b, a); return b; },
          update: label,
        });
        if (!st.installed) setText(say, 'Claude Code, Codex, OpenCode and Grok Build run on this device inside Termux. Install Termux from F-Droid or GitHub, then check again.');
        else if (!st.answered || !st.permitted) setText(say, st.note || 'Two steps let formtools start agents in Termux:');
        else if (!st.agents.length) setText(say, 'Termux has none of Claude Code, Codex, OpenCode or Grok Build yet. Install one in Termux, then check again.');
        else setText(say, 'Each agent starts in a new Termux session and asks you to sign in the first time.');
      };
      const check = (): void => { setText(say, 'Asking Termux which agents it has.'); void termuxCheck().then(show); };
      agents.addEventListener('click', (e) => {
        const b = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('[data-agent]') : null;
        if (b?.dataset.agent) void termuxRun(b.dataset.agent).then((ok) => { if (!ok) setText(say, 'Termux did not start that agent. Check the two steps, then try again.'); });
      });
      allow.addEventListener('click', () => void termuxAllow().then(check));
      q(pane, '[data-t="check"]').addEventListener('click', check);
      host.appendChild(pane);
      check();
      return () => pane.remove();
    },
  };
}

/** Android (contract C3): Ollama by address. Android runs no Ollama program, but any Ollama server on the network can
 *  answer the Assistant; this tab checks the address set for the Ollama provider and makes it the one in use. */
export function ollamaTab(openProviders: () => void): DockAppTab {
  return {
    id: 'ollama', label: 'Ollama', icon: icon('agentChat', 13),
    mount(host) {
      const pane = el('<div class="ft-assist"><p class="cv-note" aria-live="polite"></p><div class="ft-prov-inline"><button type="button" class="cv-btn" data-o="check">Check the Address</button><button type="button" class="cv-btn" data-o="use">Use Ollama for the Assistant</button><button type="button" class="cv-btn" data-o="edit">Providers...</button></div></div>');
      const say = q(pane, 'p'), use = q<HTMLButtonElement>(pane, '[data-o="use"]');
      let first = '';
      const check = async (): Promise<void> => {
        setDisabled(use, true);
        try {
          const s = await loadProviders();
          const row = s.providers.list.find((p) => p.id === 'ollama');
          setText(say, `Asking Ollama at ${row?.base_url ?? ''}.`);
          const models = await providerModels('ollama');
          first = row?.model || models[0] || '';
          setText(say, models.length ? `Ollama answers at ${row?.base_url ?? ''} with ${models.length} models${first ? `; the Assistant would use ${first}` : ''}.` : `Ollama answers at ${row?.base_url ?? ''} but has no model yet; pull one on that computer.`);
          setDisabled(use, !first);
        } catch (err) {
          setText(say, `${err instanceof Error ? err.message : String(err)} Set the address of a computer running Ollama in Preferences, Providers, and start Ollama there with OLLAMA_HOST=0.0.0.0.`);
        }
      };
      use.addEventListener('click', () => void loadProviders().then((s) => {
        const list = s.providers.list.map((p) => (p.id === 'ollama' && !p.model ? { ...p, model: first } : p));
        return saveProviders({ providers: { active: 'ollama', list } });
      }).then(() => setText(say, 'The Assistant now uses Ollama. Turn the Assistant on in Preferences, Providers if it is off.'), (err) => setText(say, err instanceof Error ? err.message : String(err))));
      q(pane, '[data-o="check"]').addEventListener('click', () => void check());
      q(pane, '[data-o="edit"]').addEventListener('click', openProviders);
      host.appendChild(pane);
      void check();
      return () => pane.remove();
    },
  };
}
