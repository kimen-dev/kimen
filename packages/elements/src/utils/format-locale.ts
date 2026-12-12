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

    // Server renderers and DOM shims may lack the ShadowRoot global, so read
    // the host off the root node: a shadow root is the only document fragment
    // with one (nodeType 11).
    const root: Node = element.getRootNode();
    const shadowHost = root.nodeType === 11 && 'host' in root ? (root as ShadowRoot).host : null;
    element = element.assignedSlot ?? element.parentElement ?? shadowHost;
  }
  return undefined;
}

/** Resolve the closest language declaration, including slotted content and shadow hosts. */
export function formatLocale(host: HTMLElement, locale?: string): string | undefined {
  return canonicalFormatLocale(locale ?? languageOf(host));
}
