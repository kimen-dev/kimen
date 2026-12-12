import { localeRevision, localizeText, subscribeLocale } from '#kimen-shared/locale-registry';
import { useSyncExternalStore } from 'react';

/**
 * The built-in text of one component in the page locale. The component renders
 * again when a pack registers or `setLocale` changes. A prop set to anything
 * but its English default is returned unchanged.
 */
export function useLocalizer(component: string): (key: string, value: string) => string {
  useSyncExternalStore(subscribeLocale, localeRevision, localeRevision);
  return (key, value) => localizeText(component, key, value);
}
