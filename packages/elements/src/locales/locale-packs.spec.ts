// @spec:322-built-in-text-locales
import { describe, expect, it } from 'vitest';
import en from './en';
import es from './es';

// Every shipped pack. scripts/locale-modules.test.mjs fails when a pack file
// in this directory is missing from the list.
const packs = { es };

const flatten = (messages: Record<string, Readonly<Record<string, string>>>): Map<string, string> =>
  new Map(
    Object.entries(messages).flatMap(([tag, entries]) =>
      Object.entries(entries).map(([key, text]): [string, string] => [`${tag}.${key}`, text]),
    ),
  );

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/gu)].map(([, name]) => name ?? '').sort();

const base = flatten(en);

describe('S12: every pack covers the English text exactly', () => {
  it('S12: the English base holds built-in text', () => {
    expect(base.size).toBeGreaterThan(500);
  });

  for (const [tag, messages] of Object.entries(packs)) {
    const pack = flatten(messages);

    it(`S12: ${tag} holds every English key`, () => {
      expect([...base.keys()].filter((key) => !pack.has(key))).toEqual([]);
    });

    it(`S12: ${tag} adds no key the English base lacks`, () => {
      expect([...pack.keys()].filter((key) => !base.has(key))).toEqual([]);
    });

    it(`S12: ${tag} keeps each placeholder of its English text`, () => {
      const changed = [...base]
        .filter(
          ([key, text]) => placeholders(text).join() !== placeholders(pack.get(key) ?? '').join(),
        )
        .map(([key]) => key);
      expect(changed).toEqual([]);
    });

    it(`S12: ${tag} has no empty text`, () => {
      expect([...pack].filter(([, text]) => text.trim() === '').map(([key]) => key)).toEqual([]);
    });
  }
});
