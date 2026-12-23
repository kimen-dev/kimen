// DOM-free store of the locale packs. Stencil emits separate direct and lazy
// builds, and the pack modules ship outside both, so the state lives on
// `globalThis` behind a registry symbol (as the icon registry does). Native
// imports this file in place: it knows no document, no `lang` and no Stencil.

/** Text by component tag, then by property name. */
export type LocaleMessages = Readonly<Record<string, Readonly<Record<string, string>>>>;

interface LocaleStore {
  readonly packs: Map<string, LocaleMessages>;
  readonly listeners: Set<() => void>;
  /** The English text, registered as the `en` pack: what a default looks like. */
  base: LocaleMessages | undefined;
  locale: string | undefined;
  revision: number;
}

const storeKey = Symbol.for('kimen.locale-store.v1');

function store(): LocaleStore {
  const holder = globalThis as unknown as Record<symbol, LocaleStore | undefined>;
  let current = holder[storeKey];
  if (current === undefined) {
    current = {
      packs: new Map(),
      listeners: new Set(),
      base: undefined,
      locale: undefined,
      revision: 0,
    };
    Object.defineProperty(globalThis, storeKey, { value: current });
  }
  return current;
}

function notify(current: LocaleStore): void {
  current.revision += 1;
  for (const listener of [...current.listeners]) listener();
}

/** Language tags are case-insensitive: `es-ES`, `es_es` and `ES-es` name one pack. */
function normalizeTag(tag: string): string {
  return tag.trim().replaceAll('_', '-').toLowerCase();
}

/** `es-419` offers `es-419`, then `es`; `zh-Hant-TW` offers three tags. */
function candidates(tag: string): string[] {
  const parts = normalizeTag(tag).split('-').filter(Boolean);
  const tags: string[] = [];
  for (let length = parts.length; length > 0; length -= 1) {
    tags.push(parts.slice(0, length).join('-'));
  }
  return tags;
}

/**
 * Register the messages of one language. The `en` pack is the English base: a
 * value equal to its text is the component default, anything else is an
 * explicit override that a pack never replaces. Keys a pack omits stay English.
 */
export function registerLocale(tag: string, messages: LocaleMessages): void {
  const current = store();
  const name = normalizeTag(tag);
  if (name === 'en') {
    if (current.base === messages) return;
    current.base = messages;
  } else {
    current.packs.set(name, messages);
  }
  notify(current);
}

/** The page locale: the pack for components whose `lang` does not choose one. */
export function setLocale(tag: string | undefined): void {
  const current = store();
  const next = tag === undefined || tag.trim() === '' ? undefined : normalizeTag(tag);
  if (current.locale === next) return;
  current.locale = next;
  notify(current);
}

export function getLocale(): string | undefined {
  return store().locale;
}

/** Run `listener` whenever a pack registers or the page locale changes. */
export function subscribeLocale(listener: () => void): () => void {
  const { listeners } = store();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Increases on every change: a snapshot for `useSyncExternalStore`. */
export function localeRevision(): number {
  return store().revision;
}

type Resolution = { readonly pack: LocaleMessages | undefined } | undefined;

// A pack, English (a resolution without a pack), or nothing the library serves.
function resolve(tag: string | undefined): Resolution {
  if (tag === undefined) return undefined;
  const { packs } = store();
  for (const candidate of candidates(tag)) {
    const pack = packs.get(candidate);
    if (pack !== undefined) return { pack };
    if (candidate === 'en') return { pack: undefined };
  }
  return undefined;
}

/**
 * The text of one built-in string. `lang` is the nearest language declaration
 * of the instance, when the host has a tree to walk. Order: an explicit
 * `value`, the pack of `lang`, the pack of the page locale, English (`value`).
 */
export function localizeText(component: string, key: string, value: string, lang?: string): string {
  const current = store();
  const pack = (resolve(lang) ?? resolve(current.locale))?.pack;
  if (pack === undefined || value !== current.base?.[component]?.[key]) return value;
  const messages = pack[component];
  // A pack written before the texts for a count of one keeps its language.
  return messages?.[key] ?? messages?.[key.replace(/One$/u, '')] ?? value;
}
