import { describe, expect, it } from 'vitest';
import { readWizardEntries, wizardActiveIndex, wizardStepState } from './ki-wizard.state';

describe('wizard transitions', () => {
  const steps = [{ id: 'workspace' }, { id: 'review' }];

  it('uses the first step when the requested step is absent', () => {
    expect(wizardActiveIndex(steps, 'removed')).toBe(0);
  });

  it('reports the current step before any earlier error or completion', () => {
    expect(wizardStepState('workspace', true, 'workspace', new Set(['workspace']))).toBe('current');
    expect(wizardStepState('workspace', false, 'workspace', new Set(['workspace']))).toBe('error');
  });

  it('gathers ordered entries and preserves repeated names and file metadata', async () => {
    const file = { type: 'text/csv', size: 12, uri: 'file:///records.csv' };
    const first = [
      ['files', file],
      ['files', 'later'],
    ];
    const second = [['files', 'review']];
    const result = await readWizardEntries(steps, ({ id }) => ({
      validate: () => Promise.resolve(true),
      getFormData: () => Promise.resolve(id === 'workspace' ? first : second),
    }));
    expect(result).toEqual({ entries: [...first, ...second] });
  });

  it('returns the first invalid step and stops reading answers', async () => {
    const result = await readWizardEntries(steps, () => ({
      validate: () => Promise.resolve(false),
      getFormData: () => Promise.reject(new Error('Read invalid answers')),
    }));
    expect(result).toEqual({ invalid: 'workspace' });
  });

  it('abandons submission when a step is no longer available', async () => {
    expect(await readWizardEntries(steps, () => undefined)).toBeUndefined();
  });
});
