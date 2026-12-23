// @spec:322-built-in-text-locales
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import en from '../locales/en';
import es from '../locales/es';
import {
  getLocale,
  localeRevision,
  localizeText,
  registerLocale,
  setLocale,
  subscribeLocale,
} from './locale-registry';

const closeLabel = en['ki-dialog']?.closeLabel ?? '';

beforeAll(() => {
  registerLocale('en', en);
  registerLocale('es', es);
});

afterEach(() => {
  setLocale(undefined);
});

describe('S1: built-in text is English by default', () => {
  it('S1: keeps the English default with no lang and no page locale', () => {
    expect(closeLabel).toBe('Close');
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel)).toBe('Close');
  });
});

describe('S2: the page locale translates the built-in text', () => {
  it('S2: setLocale selects the pack for components with no lang', () => {
    setLocale('es');
    expect(getLocale()).toBe('es');
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel)).toBe('Cerrar');
  });

  it('S2: clearing the page locale returns to English', () => {
    setLocale('es');
    setLocale(undefined);
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel)).toBe('Close');
  });

  it('S2: tags are case-insensitive and accept underscores', () => {
    setLocale('ES_es');
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel)).toBe('Cerrar');
  });
});

describe('S3: the nearest language declaration picks the pack', () => {
  it('S3: lang selects the pack without a page locale', () => {
    expect(localizeText('ki-code-block', 'copyLabel', 'Copy code', 'es')).toBe('Copiar código');
  });
});

describe('S4: an explicit label overrides the locale', () => {
  it('S4: a value other than the English default is never replaced', () => {
    expect(localizeText('ki-toast', 'dismissLabel', 'Quitar', 'es')).toBe('Quitar');
    setLocale('es');
    expect(localizeText('ki-toast', 'dismissLabel', 'Quitar')).toBe('Quitar');
  });

  it('S4: an empty value stays empty', () => {
    expect(localizeText('ki-toast', 'dismissLabel', '', 'es')).toBe('');
  });
});

describe('S5: regional subtags and unknown languages', () => {
  it.each([
    ['es-ES', 'Cerrar'],
    ['es-419', 'Cerrar'],
    ['ES-mx', 'Cerrar'],
    ['fr', 'Close'],
    ['en-GB', 'Close'],
  ])('S5: lang %s names the close button %s', (lang, name) => {
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel, lang)).toBe(name);
  });

  it('S5: a language without a pack and an empty lang defer to the page locale', () => {
    setLocale('es');
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel, 'fr')).toBe('Cerrar');
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel, '')).toBe('Cerrar');
  });

  it('S5: a key the pack lacks stays English', () => {
    registerLocale('de', { 'ki-dialog': {} });
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel, 'de')).toBe('Close');
  });
});

describe('S6: changing the page locale reaches mounted components', () => {
  it('S6: setLocale notifies subscribers once and bumps the revision', () => {
    const calls: number[] = [];
    const stop = subscribeLocale(() => {
      calls.push(localeRevision());
    });
    const before = localeRevision();
    setLocale('es');
    setLocale('es');
    stop();
    setLocale(undefined);
    expect(calls).toEqual([before + 1]);
  });
});

describe('S7: a pack that loads after first render reaches mounted components', () => {
  it('S7: registering a pack notifies subscribers and applies at once', () => {
    let notified = 0;
    const stop = subscribeLocale(() => {
      notified += 1;
    });
    setLocale('pt');
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel)).toBe('Close');
    registerLocale('pt', { 'ki-dialog': { closeLabel: 'Fechar' } });
    stop();
    expect(notified).toBe(2);
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel)).toBe('Fechar');
  });
});

describe('S8: a nearer language declaration wins over the page locale', () => {
  it('S8: lang en keeps English under setLocale es', () => {
    setLocale('es');
    expect(localizeText('ki-code-block', 'copyLabel', 'Copy code', 'en')).toBe('Copy code');
  });

  it('S8: lang es wins under a page locale with another pack', () => {
    registerLocale('pt', { 'ki-dialog': { closeLabel: 'Fechar' } });
    setLocale('pt');
    expect(localizeText('ki-dialog', 'closeLabel', closeLabel, 'es')).toBe('Cerrar');
  });
});

describe('S9: text with a placeholder keeps its values', () => {
  it('S9: the translated template keeps the {row} placeholder', () => {
    const template = localizeText('ki-table', 'rowSelectionLabel', 'Select {row}', 'es');
    expect(template).toBe('Seleccionar {row}');
    expect(template.replace('{row}', 'Ana')).toBe('Seleccionar Ana');
  });
});

describe('text for a count of one', () => {
  it('uses the counted text of a pack that has no text for one', () => {
    registerLocale('fr', { 'ki-filter-bar': { resultsLabel: '{count} résultats' } });
    const one = en['ki-filter-bar']?.resultsLabelOne ?? '';
    expect(localizeText('ki-filter-bar', 'resultsLabelOne', one, 'fr')).toBe('{count} résultats');
    expect(localizeText('ki-filter-bar', 'resultsLabelOne', one, 'es')).toBe('{count} resultado');
  });
});
