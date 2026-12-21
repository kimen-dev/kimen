import en from '#kimen-shared/locale-en';
import {
  getLocale as getSharedLocale,
  registerLocale as registerSharedLocale,
  setLocale as setSharedLocale,
} from '#kimen-shared/locale-registry';

import { nativeLocaleDefaults } from './native-locale-defaults.js';

const nativeEnglish = nativeLocaleDefaults(en);

/** Text by component tag, then by property name. */
export type LocaleMessages = Readonly<Record<string, Readonly<Record<string, string>>>>;

/**
 * Choose the language of built-in text. Native has no `lang` to walk: this and
 * the registered packs decide, and an explicit prop always wins.
 */
export function setLocale(tag: string | undefined): void {
  setSharedLocale(tag);
}

export function getLocale(): string | undefined {
  return getSharedLocale();
}

/** Register the messages of one language; keys it omits stay English. */
export function registerLocale(tag: string, messages: LocaleMessages): void {
  registerSharedLocale('en', nativeEnglish);
  registerSharedLocale(tag, messages);
}
