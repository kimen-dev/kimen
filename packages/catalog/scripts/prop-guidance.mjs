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
  String.raw`(?<![\w-])(?:${htmlElementNames.join('|')})(?:s|es)?(?![\w-])`,
  '`(?:a|b|i|p|q|s|u)\\b',
  String.raw`(?<![\w-])(?:native|html|markup|light-DOM|anchors?|data-[\w-]+|aria-sort|href, labels|b|p|q|s|u)\b`,
  String.raw`\b(?:a|i)(?=\s+(?:element|tag)\b|\[)`,
].join('|');
export const nativeMarkup = new RegExp(nativeMarkupSource, 'iu');
const NATIVE_MARK = '$html';

// Terms used in catalog prose to describe an attribute without naming it.
export const guidanceSynonyms = {
  href: ['link', 'URL', 'destination', 'navigate', 'navigation', 'navigating'],
  src: ['source', 'URL'],
};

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
    ...guidanceWords((guidanceSynonyms[word] ?? []).join(' ')),
  ]);
}

/** Attribute references are code spans, quoted names, assignments, selectors or hyphenated names. */
function mentionedProps(text, props) {
  const tokens = text.matchAll(/([a-z][a-z0-9]*(?:-[a-z0-9]+)*)/gu);
  const names = new Set();
  for (const { 0: name, index } of tokens) {
    if (!props.has(name)) continue;
    const before = text[index - 1];
    const after = text[index + name.length];
    if (
      name.includes('-') ||
      before === '`' ||
      before === '"' ||
      before === "'" ||
      before === '[' ||
      after === '=' ||
      /^(?:\s+(?:prop|attribute)\b)/u.test(text.slice(index + name.length))
    ) {
      names.add(name);
    }
  }
  return [...names];
}

const BARE_INSTRUCTION =
  /\b(?:set|use|pass|supply|provide|add|bind|give|fill)\s+(?:the\s+)?([a-z][a-z0-9]*(?:-[a-z0-9]+)*)/giu;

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
export function bindPropGuidance(entry, annotations, markup, propReferences, violations) {
  const sources = guidanceSources(entry);
  const names = new Set(Object.keys(entry.props));
  const bindings = [];
  for (const [field, text] of Object.entries(sources)) {
    if (typeof text !== 'string') continue;
    const authored = annotations[field] ?? [];
    const phrases = sentences(text);
    const marked = new Set(markup[field] ?? []);
    for (const index of marked) {
      if (phrases[index] === undefined) {
        violations.push(`${entry.tag}.${field}: unknown native markup sentence ${index}`);
      }
    }
    const indexedProps = Object.fromEntries(
      Object.entries(propReferences[field] ?? {}).map(([index, props]) => [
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
    for (const [index, sentence] of phrases.entries()) {
      const explicit = mentionedProps(sentence, names);
      const bound = [
        ...(authored.find(([phrase]) => phrase === sentence)?.[1] ?? []),
        ...(indexedProps[index] ?? []),
      ];
      if (entry.tag.includes('-') && nativeMarkup.test(sentence) && !marked.has(index)) {
        violations.push(`${entry.tag}.${field}: mark native markup in ${JSON.stringify(sentence)}`);
      }
      for (const [, name] of sentence.matchAll(BARE_INSTRUCTION)) {
        if (names.has(name) && !bound?.includes(name)) {
          violations.push(
            `${entry.tag}.${field}: write "${name}" in backticks in ${JSON.stringify(sentence)}`,
          );
        }
      }
      if (componentFields.includes(field)) {
        for (const name of explicit) {
          if (!bound?.includes(name)) {
            violations.push(`${entry.tag}.${field}: bind "${name}" in ${JSON.stringify(sentence)}`);
          }
        }
      }
      const props = [...new Set([...(bound ?? []), ...explicit])];
      if (marked.has(index)) props.push(NATIVE_MARK);
      if (props.length > 0) bindings.push([field, index, ...props]);
    }
  }
  return bindings;
}
