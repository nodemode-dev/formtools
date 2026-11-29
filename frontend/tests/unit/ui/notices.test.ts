import { afterEach, describe, expect, it, vi } from 'vitest';
import { noticesText, thirdPartyNotices } from '../../../src/ui/settings/notices';

const TEXT = 'formtools third-party notices\n\npython: fastapi 0.141.1\nLicence: MIT\n';
const flush = (): Promise<void> => new Promise((done) => { setTimeout(done, 0); });

const toggle = async (section: HTMLDetailsElement, open: boolean): Promise<void> => {
  section.open = open;
  section.dispatchEvent(new Event('toggle'));
  await flush();
};

const shown = (section: HTMLElement): string => section.querySelector('.ft-notices-text')?.textContent ?? '';

afterEach(() => {
  vi.unstubAllGlobals();
  for (const n of [...document.body.children]) n.remove();
});

describe('the third-party notices in Settings, About', () => {
  it('asks the engine only when opened, and only once', async () => {
    const load = vi.fn(() => Promise.resolve(TEXT));
    const section = thirdPartyNotices(load) as HTMLDetailsElement;
    document.body.append(section);
    expect(load).not.toHaveBeenCalled();
    expect(shown(section)).toBe('Loading the notices...');
    await toggle(section, true);
    expect(shown(section)).toBe(TEXT);
    await toggle(section, false);
    await toggle(section, true);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('says where the same text is when the engine cannot give it, and asks again on the next open', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('The engine answered 404.')).mockResolvedValueOnce(TEXT);
    const section = thirdPartyNotices(load) as HTMLDetailsElement;
    await toggle(section, true);
    expect(shown(section)).toContain('THIRD-PARTY-NOTICES.txt beside the app');
    await toggle(section, false);
    await toggle(section, true);
    expect(shown(section)).toBe(TEXT);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('reads the notices from the engine as plain text and refuses an answer that is not a success', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(TEXT, { status: 200, headers: { 'content-type': 'text/plain' } }))
      .mockResolvedValueOnce(new Response('{"ok":false}', { status: 404 }));
    vi.stubGlobal('fetch', fetcher);
    await expect(noticesText()).resolves.toBe(TEXT);
    await expect(noticesText()).rejects.toThrow('404');
    expect(fetcher.mock.calls[0][0]).toBe('/api/notices');
  });
});
