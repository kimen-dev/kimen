import { mkdir, writeFile } from 'node:fs/promises';
import { brotliCompressSync } from 'node:zlib';

import { componentSourceOf, declaredNames, expandReferences } from './component-sheets.mjs';
import { onmarsInventory } from './onmars-inventory.mjs';
import { referenceSources } from './onmars-reference-families.mjs';

const CUSTOM_PROPERTY = /\bvar\(\s*(--ki-[a-z0-9-]+)/giu;
const TYPE_FLAGS = { color: 1, dimension: 2, duration: 3, time: 3 };
const DIMENSION_UNIT = /^[+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?([a-z]+|%)$/iu;
// Match the role at the end of a surface name, so children such as menu
// items and scrims stay out. The paired filter must exist in the same inventory.
const PANEL_BG =
  /(?:^|-)(?:listbox|menu|popover|preview|dialog(?:-fullscreen)?|drawer|date-picker|time-input-list|search-view|toast|tooltip(?:-rich)?)-bg$/u;

// Group names with identical flags, factoring out their common hyphenated
// prefixes. Each branch is [prefix, children]; an empty leaf names the prefix
// itself (e.g. both color-accent and color-accent-hover may exist).
function nameTree(names) {
  const groups = Map.groupBy(names, (name) => name.split('-', 1)[0]);
  return [...groups].map(([prefix, group]) =>
    group.length === 1
      ? group[0]
      : [prefix, nameTree(group.map((name) => name.slice(prefix.length + 1)))],
  );
}

export function packThemeCheckerData({
  modes,
  tokens,
  floatingPanels = [],
  privateDefaults = [],
  onmars,
}) {
  const groups = Map.groupBy(tokens, ([, flags]) => flags);
  // Both sides already have the same alphabetical list of public names.
  // Reuse that order for geometry partners and aliases in the MCP bundle.
  const index = new Map(tokens.map(([name], offset) => [name, offset]));
  const values = new Map(onmars?.defaults);
  const units = [...new Set(['px', ...tokens.map(([, , unit]) => unit ?? 'px')])];
  const defaults = tokens.map(([name, , unit]) => {
    const value = values.get(name);
    const unitIndex = units.indexOf(unit ?? 'px');
    // Negative entries record units whose defaults the onmars audit omits.
    if (value === undefined) return -unitIndex;
    const alias = /^var\(--ki-([a-z0-9-]+)\)$/u.exec(value);
    const target = index.get(alias?.[1]);
    if (target !== undefined) return target + 1;
    // A private alias still needs its original text for the onmars audit.
    return alias && unitIndex ? [value, unitIndex] : value;
  });
  const packed = [
    modes,
    [...groups].map(([flags, rows]) => [flags, nameTree(rows.map(([name]) => name))]),
    floatingPanels,
    privateDefaults,
    onmars && [
      onmars.controls.map(([height, radius]) => [index.get(height), index.get(radius)]),
      onmars.actions.map(([source, names]) => [source, names.map((name) => index.get(name))]),
    ],
    units,
    defaults,
  ];
  return brotliCompressSync(JSON.stringify(packed)).toString('base64');
}

export async function writeThemeCheckerData({
  sharedTokens,
  usage,
  baseModes,
  privateDefaults,
  sheets,
  onmars,
  sourceOf,
}) {
  const byPath = new Map(sharedTokens.map((token) => [token.original.key, token]));
  // Style Dictionary leaves the type unset on untyped aliases such as
  // button.label-padding-inline. DTCG takes their type from the target.
  const typeOf = (token) => {
    if (token === undefined) return '';
    return token.$type ?? typeOf(byPath.get(token.original.$value));
  };
  const byName = new Map(sharedTokens.map((token) => [`--${token.name}`, token]));
  const dimensionDefaults = expandReferences(
    new Map([...onmars].filter(([name]) => typeOf(byName.get(name)) === 'dimension')),
    onmars,
    (name) => onmars.has(name),
  );
  const names = new Set(sheets.flatMap((css) => [...declaredNames(css)]));
  const reads = new Set(
    sheets.flatMap((css) => [...css.matchAll(CUSTOM_PROPERTY)].map((m) => m[1])),
  );
  for (const { tokens } of usage.values()) {
    for (const name of tokens) {
      reads.add(name);
      // A component script can choose the suffix at runtime (spec 166).
      if (name.endsWith('-')) {
        for (const candidate of names) if (candidate.startsWith(name)) reads.add(candidate);
      }
    }
  }

  const onmarsSources = new Map(
    [...sourceOf].filter(([, source]) => !referenceSources.has(source)),
  );
  const data = {
    modes: baseModes.map(({ mode }) => mode),
    floatingPanels: [...names]
      .filter(
        (name) =>
          PANEL_BG.test(name) &&
          componentSourceOf(byName.get(name)?.filePath) !== null &&
          names.has(`${name.slice(0, -3)}-backdrop-filter`),
      )
      .sort(),
    privateDefaults,
    onmars: onmarsInventory(onmars, onmarsSources, usage),
    tokens: [...names]
      .filter((name) => name.startsWith('--ki-'))
      .sort()
      .map((name) => {
        const token = byName.get(name);
        const warn = componentSourceOf(token?.filePath) !== null && !reads.has(name);
        // Bits 0–1: checked type. Bit 2: unread. Bit 3: onmars scope. Bits 4+: modes.
        const modes = baseModes.reduce((mask, { declarations }, index) => {
          return declarations.has(name) ? mask | (1 << (index + 4)) : mask;
        }, 0);
        const entry = [
          name.slice('--ki-'.length),
          (TYPE_FLAGS[typeOf(token)] ?? 0) |
            (warn ? 4 : 0) |
            (onmarsSources.has(name) ? 8 : 0) |
            modes,
        ];
        const unit = DIMENSION_UNIT.exec(dimensionDefaults.get(name) ?? '')?.[1];
        if (unit !== undefined) entry.push(unit);
        return entry;
      }),
  };
  const generated = new URL('../generated/', import.meta.url);
  await mkdir(generated, { recursive: true });
  await writeFile(
    new URL('theme-checker-data.json', generated),
    [
      '{',
      `  "modes": ${JSON.stringify(data.modes)},`,
      `  "floatingPanels": ${JSON.stringify(data.floatingPanels)},`,
      `  "privateDefaults": ${JSON.stringify(data.privateDefaults)},`,
      '  "tokens": [',
      data.tokens.map((entry) => `    ${JSON.stringify(entry)}`).join(',\n'),
      '  ],',
      '  "onmars": {',
      ...Object.entries(data.onmars).map(([key, rows], index, entries) =>
        [
          `    "${key}": [`,
          rows.map((entry) => `      ${JSON.stringify(entry)}`).join(',\n'),
          `    ]${index < entries.length - 1 ? ',' : ''}`,
        ].join('\n'),
      ),
      '  }',
      '}',
      '',
    ].join('\n'),
  );
  // The checked-in inventory is diffable. The installed checker and the
  // self-contained MCP bundle share this compact build of that inventory.
  const compressed = packThemeCheckerData(data);
  await writeFile(
    new URL('../dist/theme-checker-data.mjs', import.meta.url),
    `// Generated by the token build. See generated/theme-checker-data.json.\nexport default '${compressed}';\n`,
  );
}
