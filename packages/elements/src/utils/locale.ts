import { forceUpdate } from '@stencil/core';
import { languageOf } from './format-locale';
import { isServer } from './is-server';
import { getLocale, localizeText, subscribeLocale } from './locale-registry';

/**
 * The text of one component's built-in strings for the host's nearest `lang`.
 * `text('skipLabel', this.skipLabel)` returns the property when it was set to
 * something other than its English default, else the translated default.
 */
export function localizer(host: HTMLElement, component: string) {
  // `setLocale` is the page language and replaces the `<html lang>`; a `lang`
  // on any element inside the page still wins.
  const lang = languageOf(host, getLocale() !== undefined);
  return (key: string, value: string): string => localizeText(component, key, value, lang);
}

/**
 * Re-render `host` when a pack registers or the page locale changes. Call from
 * `connectedCallback` and release in `disconnectedCallback`. `onChange` runs
 * first, for text a component writes outside its render. A server render is
 * one pass, so it never subscribes.
 */
export function watchLocale(host: HTMLElement, onChange?: () => void): () => void {
  if (isServer) return () => undefined;
  return subscribeLocale(() => {
    onChange?.();
    forceUpdate(host);
  });
}
