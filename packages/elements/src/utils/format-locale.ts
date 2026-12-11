import { canonicalFormatLocale } from './format-locale.language';

/** The closest `lang` declaration: ancestors, slotted content and shadow hosts. */
export function languageOf(host: HTMLElement, stopAtRoot = false): string | undefined {
  let element: Element | null = host;
  while (element) {
    // The document element's `lang` is the page default, which an app-set
    // page locale replaces: callers that honor one stop below it.
    if (stopAtRoot && element === element.ownerDocument.documentElement) return undefined;
    const lang = element.getAttribute('lang');
    if (lang !== null) return lang;

    const root = element.getRootNode();
    element =
      element.assignedSlot ??
      element.parentElement ??
      (root instanceof ShadowRoot ? root.host : null);
  }
  return undefined;
}

/** Resolve the closest language declaration, including slotted content and shadow hosts. */
export function formatLocale(host: HTMLElement, locale?: string): string | undefined {
  return canonicalFormatLocale(locale ?? languageOf(host));
}
