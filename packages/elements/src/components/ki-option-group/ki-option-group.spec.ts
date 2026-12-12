// @spec:323-ki-option-group
import { describe, expect, it } from 'vitest';
import { optionLabelText } from '../ki-select/ki-select.form';

interface FakeNode {
  nodeType: number;
  textContent: string;
  getAttribute?: (name: string) => string | null;
  childNodes?: FakeNode[];
}

const text = (value: string): FakeNode => ({ nodeType: 3, textContent: value });
const comment = (value: string): FakeNode => ({ nodeType: 8, textContent: value });
const element = (value: string, slot: string | null): FakeNode => ({
  nodeType: 1,
  textContent: value,
  getAttribute: (name) => (name === 'slot' ? slot : null),
});
const option = (...childNodes: FakeNode[]) => ({ childNodes }) as unknown as Node;

describe('option label text', () => {
  it('S7 S8 leaves the end content out of the label, the typeahead text and the fallback value', () => {
    const label = optionLabelText(option(text(' Model A '), element('connected', 'end')));
    expect(label).toBe(' Model A ');
    expect(label.trim()).toBe('Model A');
  });

  it('S7 S8 leaves the start content out of the label', () => {
    expect(optionLabelText(option(element('AR', 'start'), text('Ana Ruiz')))).toBe('Ana Ruiz');
  });

  it('S1 S8 keeps inline content of the label and skips comments', () => {
    expect(
      optionLabelText(option(text('Part '), element('one', null), comment('note'), text('!'))),
    ).toBe('Part one!');
  });
});
