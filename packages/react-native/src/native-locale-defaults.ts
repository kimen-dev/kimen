import type { LocaleMessages } from '#kimen-shared/locale-registry';

// Native system routing hands an absolute Markdown link to the device.
// A browser's new-tab announcement describes a different action.
export const externalLinkHint = 'Opens in an external app';

export function nativeLocaleDefaults(messages: LocaleMessages): LocaleMessages {
  return {
    ...messages,
    'ki-markdown': { ...messages['ki-markdown'], externalLinkHint },
  };
}
