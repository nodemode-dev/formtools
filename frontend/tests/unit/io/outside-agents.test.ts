import { describe, expect, it } from 'vitest';
import type { ConsentRequest } from '../../../src/dock/adapter';
import { outsideAgents } from '../../../src/dock-adapter';

describe('an outside agent request', () => {
  it('lists the paths and flags the call names before what the call can do', () => {
    const seen: ConsentRequest[] = [];
    outsideAgents.subscribe((r) => seen.push(r), () => undefined);
    outsideAgents.arrive({ id: 'd1', tool: 'trash_files', title: 'Trash', effect: 'alters', at: 1, what: 'run trash_files', details: ['paths: /shoot/a.jpg, /shoot/b.jpg', 'overwrite: true'] });
    expect(seen[0].notes).toEqual(['paths: /shoot/a.jpg, /shoot/b.jpg', 'overwrite: true', 'It can delete, move or overwrite files.', 'If nobody answers within two minutes the request is refused.']);
  });
});
