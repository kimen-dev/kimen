import { describe, expect, it } from 'vitest';
import { anchorChild, isAnchorChild } from './anchor-child';

function child(localName: string, attributes: Record<string, string> = {}) {
  return { localName, getAttribute: (name: string) => attributes[name] ?? null };
}

describe('authored navigation mode', () => {
  it('switches to and from a native link as the direct children change', () => {
    const label = child('span');
    const anchor = child('a', { href: '#project' });
    expect(anchorChild([label])).toBeUndefined();
    expect(anchorChild([label, anchor])).toBe(anchor);
    expect(anchorChild([label])).toBeUndefined();
  });

  it('uses a link only while it has an href in the label slot', () => {
    const attributes = { slot: 'header', href: '' };
    const anchor = child('a', attributes);
    expect(anchorChild([anchor])).toBeUndefined();
    expect(anchorChild([anchor], 'header')).toBe(anchor);
    Reflect.deleteProperty(attributes, 'href');
    expect(anchorChild([anchor], 'header')).toBeUndefined();
  });

  it('accepts a direction link in its named slot', () => {
    const next = child('a', { slot: 'next', href: '?page=3' });
    expect(isAnchorChild(next, ['', 'previous', 'next'])).toBe(true);
    expect(isAnchorChild(child('a', { slot: 'icon', href: '#project' }), [''])).toBe(false);
  });
});
