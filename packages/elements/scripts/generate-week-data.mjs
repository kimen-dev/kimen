import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [supplemental, validity] = process.argv.slice(2);
if (!supplemental || !validity) {
  throw new Error(
    'Usage: node generate-week-data.mjs <CLDR 49 supplemental JSON> <CLDR 49 validity XML>',
  );
}

async function readSupplemental(file) {
  const { supplemental: data } = JSON.parse(await readFile(join(supplemental, file), 'utf8'));
  if (data.version._cldrVersion !== '49') throw new Error(`${file} must come from CLDR 49`);
  return data;
}

const [{ metadata }, { likelySubtags }, { weekData }, regionSource, subdivisionSource] =
  await Promise.all([
    readSupplemental('aliases.json'),
    readSupplemental('likelySubtags.json'),
    readSupplemental('weekData.json'),
    readFile(join(validity, 'region.xml'), 'utf8'),
    readFile(join(validity, 'subdivision.xml'), 'utf8'),
  ]);
const { territoryAlias, languageAlias, subdivisionAlias } = metadata.alias;
const { firstDay } = weekData;
const worldDay = firstDay['001'];
const regionDay = (region) => firstDay[region] ?? worldDay;
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const codes = ['mon', 'sun', 'fri', 'sat'];

function expand(range) {
  const [start, end] = range.split('~');
  if (end === undefined) return [start];
  const prefix = start.slice(0, -1);
  const first = start.charCodeAt(start.length - 1);
  return Array.from(
    { length: end.charCodeAt(0) - first + 1 },
    (_, index) => prefix + String.fromCharCode(first + index),
  );
}

function validityCodes(source, status) {
  return [...source.matchAll(/<id\b[^>]*idStatus='([^']+)'[^>]*>([\s\S]*?)<\/id>/gu)]
    .filter(([, value]) => value === status)
    .flatMap(([, , body]) =>
      body
        .replace(/<!--[\s\S]*?-->/gu, '')
        .trim()
        .split(/\s+/u),
    )
    .flatMap(expand);
}

const regions = new Map(
  validityCodes(regionSource, 'regular').map((region) => [region, regionDay(region)]),
);
const splitRegions = {};
const aliasTargets = new Set();
for (const [alias, { _replacement }] of Object.entries(territoryAlias)) {
  if (!/^(?:[A-Z]{2}|\d{3})$/u.test(alias)) continue;
  const [first, ...replacements] = _replacement.split(' ');
  if (!regions.has(first)) continue;
  regions.set(alias, regionDay(first));
  const alternatives = replacements.filter((region) => regionDay(region) !== regionDay(first));
  if (alternatives.length > 0) {
    splitRegions[alias.toLowerCase()] = alternatives.join(' ').toLowerCase();
    for (const region of alternatives) aliasTargets.add(region);
  }
}

// Zero marks an unknown region. Each character stores two three-bit codes.
const regionCodes = new Uint8Array(36 ** 2 + 1000);
for (const [region, day] of regions) {
  const index = region.length === 2 ? parseInt(region, 36) : 36 ** 2 + Number(region);
  regionCodes[index] = codes.indexOf(day) + 1;
}
let regionDays = '';
for (let index = 0; index < regionCodes.length; index += 2) {
  regionDays += alphabet[regionCodes[index] | (regionCodes[index + 1] << 3)];
}

const likelyTerritory = new Map(
  Object.entries(likelySubtags)
    .filter(([tag]) => /^[a-z]{2,8}(?:-[A-Z][a-z]{3})?$/u.test(tag))
    .map(([tag, maximized]) => [tag, maximized.split('-').at(-1)]),
);
for (const [deprecated, { _replacement }] of Object.entries(languageAlias)) {
  if (!/^[a-z]{2,8}$/u.test(deprecated) || likelyTerritory.has(deprecated)) continue;
  const territory =
    /-(?:[A-Z]{2}|\d{3})$/u.exec(_replacement)?.[0].slice(1) ?? likelyTerritory.get(_replacement);
  if (territory) likelyTerritory.set(deprecated, territory);
}

// The two-letter tags precede the three-letter tags in base 26.
function languageIndex(language) {
  let index = 0;
  for (const letter of language) index = index * 26 + letter.charCodeAt(0) - 97;
  return language.length === 2 ? index : 26 ** 2 + index;
}

function encodeGaps(ranks) {
  let packed = '';
  let previous = 0;
  for (const rank of ranks.sort((left, right) => left - right)) {
    let gap = rank - previous;
    previous = rank;
    while (gap >= 32) {
      packed += alphabet[32 + (gap & 31)];
      gap >>>= 5;
    }
    packed += alphabet[gap];
  }
  return packed;
}

const languageRanks = codes.slice(1).map(() => []);
const scriptWeekdays = {};
const likelyAliasTerritories = {};
for (const [key, region] of likelyTerritory) {
  const language = key.split('-')[0];
  const parent = key === language ? undefined : likelyTerritory.get(language);
  const day = regionDay(region);
  if (day !== regionDay(parent)) {
    if (/^[a-z]{2,3}$/u.test(key)) languageRanks[codes.indexOf(day) - 1].push(languageIndex(key));
    else scriptWeekdays[key.toLowerCase()] = codes.indexOf(day) + 1;
  }
  if (aliasTargets.has(region)) likelyAliasTerritories[key.toLowerCase()] = region.toLowerCase();
  else if (aliasTargets.has(parent)) likelyAliasTerritories[key.toLowerCase()] = '';
}

const declaration = (name, value, type) =>
  `export const ${name}${type ? `: ${type}` : ''} = ${JSON.stringify(value, null, 2)};\n`;
const sorted = (object) => Object.fromEntries(Object.entries(object).sort());
const subdivisionRegions = {};
const subdivisions = new Set(validityCodes(subdivisionSource, 'regular'));
for (const [alias, { _replacement }] of Object.entries(subdivisionAlias)) {
  const [replacement] = _replacement.toLowerCase().split(' ');
  const region = /^([a-z]{2}|\d{3})/u.exec(replacement)?.[0];
  if (!region) continue;
  // CLDR canonicalizes whole-region replacements with zzzz. Keep the
  // suffix so rg and sd can apply their distinct validity rules.
  if (replacement === region) subdivisionRegions[alias] = `${region}zzzz`;
  else if (alias.startsWith(region)) subdivisions.add(alias);
  else subdivisionRegions[alias] = region;
}

// Group suffixes by shape so numeric ranges and adjacent alphabetic codes
// can both be stored as small rank differences.
const byRegion = new Map();
for (const code of subdivisions) {
  const [, region, suffix] = /^([a-z]{2}|\d{3})(.+)$/u.exec(code);
  let shape = '';
  let rank = 0;
  for (const character of suffix) {
    const decimal = character <= '9';
    shape += decimal ? '0' : 'a';
    rank = rank * (decimal ? 10 : 26) + character.charCodeAt(0) - (decimal ? 48 : 97);
  }
  const groups = byRegion.get(region) ?? new Map();
  const ranks = groups.get(shape) ?? [];
  ranks.push(rank);
  groups.set(shape, ranks);
  byRegion.set(region, groups);
}
const subdivisionCodes = Object.fromEntries(
  [...byRegion]
    .sort()
    .map(([region, groups]) => [
      region,
      Object.fromEntries([...groups].sort().map(([shape, ranks]) => [shape, encodeGaps(ranks)])),
    ]),
);
const subdivisionWeekRegions = Object.fromEntries(
  Object.entries(subdivisionRegions).filter(
    ([alias, region]) =>
      regionDay(alias.slice(0, 2).toUpperCase()) !==
      regionDay(region.replace(/zzzz$/u, '').toUpperCase()),
  ),
);
await writeFile(
  new URL('../src/components/ki-date-picker/ki-date-picker.subdivision-data.ts', import.meta.url),
  '// Generated from Unicode CLDR 49 subdivision validity and aliases by generate-week-data.mjs.\n' +
    declaration(
      'subdivisionCodes',
      subdivisionCodes,
      'Readonly<Record<string, Readonly<Record<string, string>>>>',
    ) +
    declaration(
      'subdivisionRegions',
      sorted(subdivisionRegions),
      'Readonly<Record<string, string>>',
    ),
);
await writeFile(
  new URL('../src/components/ki-date-picker/ki-date-picker.likely-data.ts', import.meta.url),
  '// Generated from Unicode CLDR 49 week data, likely subtags, aliases and region validity by generate-week-data.mjs.\n' +
    declaration('regionDays', regionDays) +
    declaration('languageDays', languageRanks.map(encodeGaps)) +
    declaration('scriptWeekdays', sorted(scriptWeekdays), 'Readonly<Record<string, number>>') +
    declaration('splitRegions', sorted(splitRegions), 'Readonly<Record<string, string>>') +
    declaration(
      'likelyAliasTerritories',
      sorted(likelyAliasTerritories),
      'Readonly<Record<string, string>>',
    ) +
    declaration(
      'subdivisionWeekRegions',
      sorted(subdivisionWeekRegions),
      'Readonly<Record<string, string>>',
    ),
);

await import('./generate-subdivision-retry.mjs');
