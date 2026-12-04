import { describe, expect, it } from 'vitest';
import { citationDisclosureOpen } from './ki-citation.disclosure';

describe('citation disclosure', () => {
  it('requires an available reference and an active request', () => {
    expect(citationDisclosureOpen(false, true, false)).toBe(false);
    expect(citationDisclosureOpen(true, false, false)).toBe(false);
    expect(citationDisclosureOpen(true, true, false)).toBe(true);
  });

  it('keeps a dismissed preview hidden until a new request', () => {
    expect(citationDisclosureOpen(true, true, true)).toBe(false);
  });
});
