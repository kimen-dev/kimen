import { describe, expect, it } from 'vitest';
import { defaultSlotAnchor } from './default-slot-anchor';

function child(localName: string, attributes: Record<string, string> = {}) {
  return {
    localName,
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    getAttribute: (name: string) => attributes[name] ?? null,
  };
}

describe('default slot navigation', () => {
  it('switches to a direct native destination in the default slot', () => {
    const label = child('span');
    const named = child('a', { href: '#icon', slot: 'start' });
    const placeholder = child('a');
    const link = child('a', { href: '', slot: '' });
    expect(defaultSlotAnchor([label, named, placeholder])).toBeUndefined();
    expect(defaultSlotAnchor([label, named, placeholder, link])).toBe(link);
  });

  it('switches back when the destination leaves the default slot or loses its href', () => {
    const link = child('a', { href: '#settings' });
    expect(defaultSlotAnchor([link])).toBe(link);
    expect(
      defaultSlotAnchor([child('a', { href: '#settings', slot: 'secondary' })]),
    ).toBeUndefined();
    expect(defaultSlotAnchor([child('a')])).toBeUndefined();
    expect(defaultSlotAnchor<ReturnType<typeof child>>([])).toBeUndefined();
  });

  it('ignores SVG anchors', () => {
    const svgLink = {
      ...child('a', { href: '#settings' }),
      namespaceURI: 'http://www.w3.org/2000/svg',
    };
    expect(defaultSlotAnchor([svgLink])).toBeUndefined();
  });
});
