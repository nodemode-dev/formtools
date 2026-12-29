import type { DockAppTab } from '../dock/adapter';
import { askAssistant, loadProviders, onProviders, type ProviderState } from '../io/providers';
import { el, q, setDisabled, setHidden, setText } from './dom';
import { icon } from './icons';

/** The dock's Assistant tab (contracts C2 and C3, the providers entry): the language model provider in use, a button to
 *  Preferences, Providers, and, once the Assistant is turned on there, a line that asks the model, which works only
 *  through formtools' own commands. Built once per mount; a new provider state patches the header and switches. */
export function assistantTab(openProviders: () => void): DockAppTab {
  return {
    id: 'assistant', label: 'Assistant', icon: icon('agentChat', 13),
    mount(host) {
      const root = el(`<div class="ft-assist">
<div class="ft-assist-head"><span class="cv-note ft-assist-now" role="status"></span><button class="cv-btn" type="button">Providers...</button></div>
<p class="cv-note ft-assist-off" hidden>The Assistant is off. Turn it on in Preferences, Providers, and choose a provider and a model there.</p>
<div class="ft-assist-log" role="log" aria-live="polite"></div>
<form class="ft-assist-ask"><input class="cv-input" type="text" enterkeyhint="send" spellcheck="true" maxlength="8000" placeholder="Ask the Assistant to open, convert, resize or tidy your files" aria-label="Ask the Assistant"><button class="cv-btn cv-btn-primary" type="submit">Ask</button></form>
</div>`);
      const now = q(root, '.ft-assist-now');
      const off = q(root, '.ft-assist-off');
      const log = q(root, '.ft-assist-log');
      const form = q<HTMLFormElement>(root, '.ft-assist-ask');
      const input = q<HTMLInputElement>(form, 'input');
      const send = q<HTMLButtonElement>(form, 'button');
      let busy = false;
      let live = true;
      const paint = (s: ProviderState): void => {
        if (!live) return;
        const p = s.providers.list.find((x) => x.id === s.providers.active);
        setHidden(off, s.assistant.enabled);
        setHidden(form, !s.assistant.enabled);
        setText(now, p ? `Provider: ${p.name}${p.model ? `, ${p.model}` : ', no model chosen yet'}` : 'No provider is chosen yet.');
      };
      const line = (who: 'you' | 'model' | 'error', text: string): void => {
        const node = el(`<p class="ft-assist-line is-${who}"></p>`);
        setText(node, text);
        log.append(node);
        log.scrollTop = log.scrollHeight;
      };
      q(root, '.ft-assist-head button').addEventListener('click', openProviders);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const question = input.value.trim();
        if (!question || busy) return;
        busy = true;
        setDisabled(send, true);
        input.value = '';
        line('you', question);
        void askAssistant(question)
          .then((r) => {
            const ran = r.steps.filter((s) => s.tool === 'run_command').map((s) => `${s.command}${s.ok ? '' : ' (did not run)'}`);
            line('model', `${r.text || 'Done.'}${ran.length ? `\nCommands: ${ran.join(', ')}` : ''}`);
          }, (err) => line('error', err instanceof Error ? err.message : String(err)))
          .finally(() => { busy = false; setDisabled(send, false); if (live) input.focus(); });
      });
      host.appendChild(root);
      onProviders(paint);
      void loadProviders().catch((err) => setText(now, err instanceof Error ? err.message : String(err)));
      return () => { live = false; root.remove(); };
    },
  };
}
