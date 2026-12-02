const componentFields = ['description', 'whenToUse', 'whenNotToUse'];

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

function sentences(text) {
  return text.match(/\S[\s\S]*?(?:[.!?](?=\s|$)|$)/gu) ?? [];
}

/**
 * Bind catalog guidance without changing its published prose. Explicit
 * annotations also cover plain-English references, where a word such as
 * "label" could name a prop, a slot, or simply the visible copy.
 */
export function bindPropGuidance(entry, annotations, violations) {
  const sources = {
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
  const names = new Set(Object.keys(entry.props));
  const bindings = [];
  for (const [field, text] of Object.entries(sources)) {
    if (typeof text !== 'string') continue;
    const authored = annotations[field] ?? [];
    const phrases = sentences(text);
    for (const [sentence, props] of authored) {
      if (!phrases.includes(sentence) || props.some((prop) => !names.has(prop))) {
        violations.push(
          `${entry.tag}.${field}: stale prop guidance binding for ${JSON.stringify(sentence)}`,
        );
      }
    }
    for (const [index, sentence] of phrases.entries()) {
      const explicit = mentionedProps(sentence, names);
      const bound = authored.find(([phrase]) => phrase === sentence)?.[1];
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
      if (props.length > 0) bindings.push([field, index, ...props]);
    }
  }
  return bindings;
}
