// eslint-disable-next-line @nx/enforce-module-boundaries -- Build-time input shared with the chart validator.
import { chartContracts } from '../../elements/src/components/ki-chart/chart-contract.ts';

const plotFields = new Set(
  Object.values(chartContracts).flatMap(({ required, optional }) => [
    ...Object.keys(required),
    ...Object.keys(optional),
  ]),
);

function approvesPlot(entry, plot, binds) {
  const contract = own(chartContracts, plot);
  return (
    contract !== undefined &&
    entry.props.type?.values?.includes(plot) &&
    binds.every(
      (name) =>
        !plotFields.has(name) ||
        Object.hasOwn(contract.required, name) ||
        Object.hasOwn(contract.optional, name),
    )
  );
}

const componentFields = ['description', 'whenToUse', 'whenNotToUse'];

const htmlElementNames = `
  abbr acronym address applet area article aside audio base basefont bdi bdo big blockquote body br
  button canvas caption center cite code col colgroup data datalist dd del details dfn dialog dir div
  dl dt em embed fencedframe fieldset figcaption figure font footer form frame frameset h1 h2 h3 h4 h5 h6
  head header hgroup hr html iframe image img input ins kbd keygen label legend li link main map mark
  marquee menu menuitem meta meter nav nobr noembed noframes noscript object ol optgroup option output
  param picture plaintext portal pre progress rb rp rt rtc ruby samp script search section select slot
  small source span strike strong style sub summary sup table tbody td template textarea tfoot th thead
  time title tr track tt ul var video wbr xmp
`
  .trim()
  .split(/\s+/u);

// Longer element names count even in prose. Inline tags with article or
// pronoun spellings require a code span, selector, or element context.
export const nativeMarkupSource = [
  String.raw`<\/?[a-z][a-z0-9]*(?=[\s/>])`,
  String.raw`(?<![\w</-])(?:${htmlElementNames.join('|')})(?:s|es)?(?!\w)`,
  '`(?:a|b|i|p|q|s|u)\\b',
  String.raw`(?<![\w-])(?:native|html|markup|light-DOM|anchors?|data-[\w-]+|aria-sort|href, labels)\b`,
  String.raw`(?<![\w'’-])[bpqsu]\b`,
  String.raw`\b(?:a|i)(?=\s+(?:element|tag)\b|\[)`,
].join('|');
export const nativeMarkup = new RegExp(nativeMarkupSource, 'iu');

// These expressions name platform concepts or visual styles in prose.
const proseCompounds = new Set([
  'aria-label',
  'code-morph',
  'date-time',
  'extra-extra-small',
  'form-associated',
  'form-data',
  'free-form',
  'link-like',
  'recent-search',
  'street-address',
  'text-label',
  'time-range',
  'work-in-progress',
  'yyyy-mm-dd',
]);

function usesNativeMarkup(sentence, props) {
  const prose = sentence.replaceAll(
    /(?<![\w-])[a-z][a-z0-9]*(?:-[a-z0-9]+)+/giu,
    (compound, index) => {
      const name = compound.toLowerCase();
      if (
        props.has(name) ||
        proseCompounds.has(name) ||
        name.startsWith('ki-') ||
        /<\/?$/u.test(sentence.slice(0, index))
      )
        return ' ';
      return nativeMarkup.test(compound) ? compound : compound.replaceAll('-', ' ');
    },
  );
  return nativeMarkup.test(prose);
}

// Terms used in catalog prose to describe an attribute without naming it.
const guidanceSynonyms = new Map([
  ['href', ['link', 'URL', 'destination', 'navigate', 'navigation', 'navigating']],
  ['src', ['source', 'URL']],
]);

export function own(record, key) {
  return record && Object.hasOwn(record, key) ? record[key] : undefined;
}

export function guidanceWords(text) {
  return (
    text
      .replaceAll(/([A-Z]+)([A-Z][a-z])/gu, '$1 $2')
      .replaceAll(/([a-z0-9])([A-Z])/gu, '$1 $2')
      .toLowerCase()
      .match(/[a-z][a-z0-9]*|[0-9]+/gu) ?? []
  ).map((word) =>
    word === 'axes'
      ? 'axis'
      : word.length > 3 && word.endsWith('ies')
        ? `${word.slice(0, -3)}y`
        : word
            .replace(/(?:sses|shes|ches|xes|uses)$/u, (ending) => ending.slice(0, -2))
            .replace(/(?<![siu])s$/u, ''),
  );
}

export function guidanceTerms(name) {
  const words = guidanceWords(name);
  return words.flatMap((word) => [
    word,
    ...guidanceWords((guidanceSynonyms.get(word) ?? []).join(' ')),
  ]);
}

const BARE_INSTRUCTION =
  /\b(?:set(?:s|ting)?|us(?:e[sd]?|ing)|pass(?:es|ed|ing)?|suppl(?:y|ies|ied|ying)|provid(?:e[sd]?|ing)|add(?:s|ed|ing)?|bind(?:s|ing)?|bound|giv(?:es?|ing|en)|gave|fill(?:s|ed|ing)?)\s+(?:(?:the|your|a|an|this|optional|required|existing|new)\s+)*\(?\s*([a-z][a-z0-9]*(?:-[a-z0-9]+)*)/giu;

const PROP_PREDICATE =
  /^\s+(?:props?|attributes?|controls?|determines?|specifies?|sets?|governs?|configures?|drives?|allows?|contains?)\b/iu;

function normalizedIdentifier(text) {
  return guidanceWords(text).join('-');
}

/** Match explicit identifiers in quotations, instructions and declarations. */
function mentionedProps(text, props) {
  const vocabulary = new Map([...props].map((name) => [normalizedIdentifier(name), name]));
  const match = (token) => {
    const exact = token.toLowerCase();
    return props.has(exact) ? exact : vocabulary.get(normalizedIdentifier(token));
  };
  const names = new Set();
  for (const { 0: token, index } of text.matchAll(
    /\b[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:['’]s\b)?/giu,
  )) {
    const identifier = token.replace(/['’]s$/iu, '');
    if (
      /^ki-/iu.test(identifier) ||
      (identifier.includes('-') && /<\/?$/u.test(text.slice(0, index)))
    )
      continue;
    const segments = identifier.split('-');
    let name;
    for (let width = segments.length; width > 0 && name === undefined; width -= 1) {
      for (let start = 0; start + width <= segments.length && name === undefined; start += 1) {
        name = match(segments.slice(start, start + width).join('-'));
      }
    }
    if (name === undefined) continue;
    const before = text[index - 1];
    const end = index + token.length;
    if (
      token.includes('-') ||
      identifier !== token ||
      /[a-z][A-Z]/u.test(token) ||
      before === '`' ||
      before === '"' ||
      before === "'" ||
      before === '[' ||
      text[end] === '=' ||
      PROP_PREDICATE.test(text.slice(end))
    ) {
      names.add(name);
    }
  }
  for (const [, token] of text.matchAll(BARE_INSTRUCTION)) {
    const name = match(token);
    if (name !== undefined) names.add(name);
  }
  return [...names];
}

export function sentences(text) {
  return text.match(/\S[\s\S]*?(?:[.!?](?=\s|$)|$)/gu) ?? [];
}

export function guidanceSources(entry) {
  return {
    ...Object.fromEntries(componentFields.map((field) => [field, entry[field]])),
    ...Object.fromEntries(
      Object.entries(entry.props).map(([name, prop]) => [`props.${name}`, prop.description]),
    ),
    ...Object.fromEntries(
      Object.entries(entry.slots).map(([name, text]) => [`slots.${name}`, text]),
    ),
    ...Object.fromEntries(
      Object.entries(entry.events).map(([name, text]) => [`events.${name}`, text]),
    ),
  };
}

/**
 * Bind catalog guidance without changing its published prose. Explicit
 * annotations also cover plain-English references, where a word such as
 * "label" could name a prop, a slot, or simply the visible copy.
 */
export function bindPropGuidance(
  entry,
  annotations,
  markup,
  propReferences,
  violations,
  approved = {},
) {
  const sources = guidanceSources(entry);
  const names = new Set(Object.keys(entry.props));
  const bindings = [];
  for (const field of Object.keys(approved)) {
    if (!Object.hasOwn(sources, field)) {
      violations.push(`${entry.tag}.${field}: unknown reviewed guidance field`);
    }
  }
  for (const [field, text] of Object.entries(sources)) {
    if (typeof text !== 'string') continue;
    const authored = own(annotations, field) ?? [];
    const phrases = sentences(text);
    const marked = new Set(own(markup, field) ?? []);
    for (const index of marked) {
      if (phrases[index] === undefined) {
        violations.push(`${entry.tag}.${field}: unknown native markup sentence ${index}`);
      }
    }
    const indexedProps = Object.fromEntries(
      Object.entries(own(propReferences, field) ?? {}).map(([index, props]) => [
        index,
        props.split(' '),
      ]),
    );
    for (const [index, props] of Object.entries(indexedProps)) {
      if (phrases[Number(index)] === undefined || props.some((prop) => !names.has(prop))) {
        violations.push(
          `${entry.tag}.${field}: stale prop guidance reference at sentence ${index}`,
        );
      }
    }
    for (const [sentence, props] of authored) {
      if (!phrases.includes(sentence) || props.some((prop) => !names.has(prop))) {
        violations.push(
          `${entry.tag}.${field}: stale prop guidance binding for ${JSON.stringify(sentence)}`,
        );
      }
    }
    const reviews = own(approved, field) ?? [];
    const seen = new Set();
    for (const { text: sentence, binds, closedSafe, plots } of reviews) {
      const index = phrases.indexOf(sentence);
      if (
        index < 0 ||
        seen.has(sentence) ||
        !Array.isArray(binds) ||
        binds.some((name) => !names.has(name)) ||
        (plots !== undefined &&
          (entry.tag !== 'ki-chart' ||
            !Array.isArray(plots) ||
            plots.length === 0 ||
            plots.some((plot) => !approvesPlot(entry, plot, binds))))
      ) {
        violations.push(
          `${entry.tag}.${field}: stale reviewed guidance at ${JSON.stringify(sentence)}`,
        );
      } else {
        seen.add(sentence);
        bindings.push([
          field,
          sentence,
          closedSafe === true,
          binds,
          ...(plots === undefined ? [] : [plots]),
        ]);
      }
    }
    for (const [index, sentence] of phrases.entries()) {
      const legacy = authored.find(([phrase]) => phrase === sentence)?.[1] ?? [];
      const indexed = own(indexedProps, index) ?? [];
      const approval = reviews.find(({ text }) => text === sentence);
      const bound = new Set([...legacy, ...indexed, ...(approval?.binds ?? [])]);
      const usesMarkup = usesNativeMarkup(sentence, names);
      if (entry.tag.includes('-') && usesMarkup && !marked.has(index)) {
        violations.push(`${entry.tag}.${field}: mark native markup in ${JSON.stringify(sentence)}`);
      }
      const words = new Set(guidanceWords(sentence));
      const detected = new Set(mentionedProps(sentence, names));
      const hints = [];
      for (const name of approval?.binds === undefined ? [] : names) {
        if (!bound.has(name) && guidanceTerms(name).some((term) => words.has(term)))
          hints.push(name);
      }
      if (hints.length > 0) {
        console.warn(
          `${entry.tag}.${field}: review possible prop references (${hints.join(', ')}) in ${JSON.stringify(sentence)}`,
        );
      }
      for (const name of detected) {
        if (!bound.has(name)) {
          violations.push(
            `${entry.tag}.${field}: bind "${name}" and write the identifier in backticks in ${JSON.stringify(sentence)}`,
          );
        }
      }
    }
  }
  return bindings;
}
