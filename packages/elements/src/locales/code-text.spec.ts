// @spec:322-built-in-text-locales
import { describe, expect, it } from 'vitest';
import { singularKey, singularLabels } from '../components/ki-board-column/ki-board-column.text';
import {
  authorKey,
  authorLabels,
  branchLabels,
} from '../components/ki-message/ki-message.behavior';
import en from './en';

// English that a component keeps in code next to the English base the packs
// translate. Both must say the same words, or a translation would replace
// text the component never wrote. scripts/locale-modules.test.mjs does the same
// for the fallback constants that sit in the component files.
describe('S12: the English in code matches the English base', () => {
  it('S12: the board column singular wording is in the base', () => {
    const column = en['ki-board-column'];
    for (const state of Object.keys(singularLabels) as (keyof typeof singularLabels)[]) {
      expect(column?.[singularKey(state)]).toBe(singularLabels[state]);
    }
  });

  it('S12: the message role names are in the base', () => {
    const message = en['ki-message'];
    for (const role of Object.keys(authorLabels) as (keyof typeof authorLabels)[]) {
      expect(message?.[authorKey(role)]).toBe(authorLabels[role]);
    }
  });

  it('S12: the message branch picker wording is in the base', () => {
    const message = en['ki-message'];
    expect(message?.previousBranchLabel).toBe(branchLabels.previous);
    expect(message?.nextBranchLabel).toBe(branchLabels.next);
    expect(message?.branchStatusLabel).toBe(branchLabels.status);
  });
});
