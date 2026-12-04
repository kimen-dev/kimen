import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [supplemental, validity] = process.argv.slice(2);
if (!supplemental || !validity) {
  throw new Error(
    'Usage: node generate-week-data.mjs <CLDR supplemental JSON> <CLDR validity XML>',
  );
}
const read = (root, file) => readFile(join(root, file), 'utf8');
const [aliasesSource, regionSource, subdivisionSource] = await Promise.all([
  read(supplemental, 'aliases.json'),
  read(validity, 'region.xml'),
  read(validity, 'subdivision.xml'),
]);
const { territoryAlias, subdivisionAlias } = JSON.parse(aliasesSource).supplemental.metadata.alias;
const entries = (xml, status) =>
  [...xml.matchAll(/<id\b[^>]*idStatus='([^']+)'[^>]*>([\s\S]*?)<\/id>/gu)]
    .filter(([, value]) => status.includes(value))
    .flatMap(([, , body]) =>
      body
        .replace(/<!--[\s\S]*?-->/gu, '')
        .trim()
        .split(/\s+/u),
    );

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

const regions = new Set(entries(regionSource, ['regular']).flatMap(expand));
const regionAliases = Object.entries(territoryAlias)
  .filter(([tag]) => /^(?:[A-Z]{2}|\d{3})$/u.test(tag))
  .map(([tag, value]) => [tag, value._replacement.split(' ')]);
for (const [tag, replacements] of regionAliases) {
  if (replacements.some((region) => regions.has(region))) regions.add(tag);
}
const subdivisions = new Map();
for (const range of entries(subdivisionSource, ['regular'])) {
  const [, region, suffix] = /^([a-z]{2}|\d{3})(.+)$/u.exec(range);
  const values = subdivisions.get(region) ?? [];
  values.push(suffix);
  subdivisions.set(region, values);
}
const deprecated = Object.fromEntries(
  Object.entries(subdivisionAlias)
    .map(([code, value]) => [code, value._replacement.split(' ')[0].slice(0, 2).toLowerCase()])
    .filter(([code, region]) => region !== code.slice(0, 2)),
);
for (const code of Object.keys(subdivisionAlias)) {
  if (Object.hasOwn(deprecated, code)) continue;
  const region = code.slice(0, 2);
  const values = subdivisions.get(region) ?? [];
  values.push(code.slice(2));
  subdivisions.set(region, values);
}

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function encodeGaps(values) {
  let previous = 0;
  let packed = '';
  for (const rank of [...new Set(values)].sort((left, right) => left - right)) {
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

function packSubdivisions(ranges) {
  const groups = new Map();
  for (const suffix of ranges.flatMap(expand)) {
    let shape = '';
    let rank = 0;
    for (const character of suffix) {
      const decimal = character <= '9';
      shape += decimal ? '0' : 'a';
      rank = rank * (decimal ? 10 : 26) + character.charCodeAt(0) - (decimal ? 48 : 97);
    }
    const group = groups.get(shape) ?? [];
    group.push(rank);
    groups.set(shape, group);
  }
  return Object.fromEntries(
    [...groups].sort().map(([shape, values]) => [shape, encodeGaps(values)]),
  );
}

const header =
  '// Generated from Unicode CLDR 49 validity and alias data by generate-week-data.mjs.\n';
const directory = new URL('../src/components/ki-date-picker/', import.meta.url);
const regionData = Object.fromEntries(
  [...subdivisions].sort().map(([region, values]) => [region, packSubdivisions(values)]),
);
await writeFile(
  new URL('ki-date-picker.region-data.ts', directory),
  header +
    `export const validRegions = ${JSON.stringify([...regions].sort().join(' ').toLowerCase())};\n` +
    `export const subdivisionCodes: Readonly<Record<string, Readonly<Record<string, string>>>> = ${JSON.stringify(regionData, null, 2)};\n` +
    `export const subdivisionTerritories: Readonly<Record<string, string>> = ${JSON.stringify(deprecated, null, 2)};\n`,
);

const [likelySource, weekSource] = await Promise.all([
  read(supplemental, 'likelySubtags.json'),
  read(supplemental, 'weekData.json'),
]);
const { likelySubtags } = JSON.parse(likelySource).supplemental;
const { firstDay } = JSON.parse(weekSource).supplemental.weekData;
const { languageAlias } = JSON.parse(aliasesSource).supplemental.metadata.alias;
const weekdayCodes = ['mon', 'sun', 'fri', 'sat'];
const indexOf = (language) => {
  let index = 0;
  for (const letter of language) index = index * 26 + letter.charCodeAt(0) - 97;
  return language.length === 2 ? index : 26 ** 2 + index;
};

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
const defaultCodes = new Uint8Array(26 ** 2 + 26 ** 3);
const scriptCodes = {};
const territoryWeekdays = Object.fromEntries(weekdayCodes.slice(1).map((day) => [day, []]));
const multiRegion = {};
const aliasTargets = new Set();
const regionDay = (region) => firstDay[region] ?? 'mon';
for (const [region, day] of Object.entries(firstDay)) {
  territoryWeekdays[day]?.push(region.toLowerCase());
}
for (const [alias, [first, ...replacements]] of regionAliases) {
  const day = regionDay(first);
  const preferred = replacements.filter((region) => regionDay(region) !== day);
  if (preferred.length > 0) {
    multiRegion[alias.toLowerCase()] = preferred.map((region) => region.toLowerCase()).join(' ');
    for (const region of preferred) aliasTargets.add(region);
  }
  territoryWeekdays[day]?.push(alias.toLowerCase());
}
const likelyAliasTerritories = {};
for (const [key, region] of likelyTerritory) {
  const language = key.split('-')[0];
  const day = weekdayCodes.indexOf(regionDay(region));
  const parentDay = weekdayCodes.indexOf(regionDay(likelyTerritory.get(language)));
  if (/^[a-z]{2,3}$/u.test(key)) defaultCodes[indexOf(key)] = day;
  else if (day !== (key.includes('-') ? parentDay : 0)) scriptCodes[key.toLowerCase()] = day;
  if (aliasTargets.has(region)) likelyAliasTerritories[key.toLowerCase()] = region.toLowerCase();
  else if (key.includes('-') && aliasTargets.has(likelyTerritory.get(language))) {
    likelyAliasTerritories[key.toLowerCase()] = '';
  }
}

let packed = '';
for (let index = 0; index < defaultCodes.length; index += 3) {
  packed +=
    alphabet[
      defaultCodes[index] |
        ((defaultCodes[index + 1] ?? 0) << 2) |
        ((defaultCodes[index + 2] ?? 0) << 4)
    ];
}
const sorted = (object) => Object.fromEntries(Object.entries(object).sort());
const declaration = (name, value, type) =>
  `export const ${name}${type ? `: Readonly<Record<string, ${type}>>` : ''} = ${JSON.stringify(value, null, 2)};\n`;
await writeFile(
  new URL('ki-date-picker.likely-data.ts', directory),
  '// Generated from Unicode CLDR 49 week data, likely subtags and aliases by generate-week-data.mjs.\n' +
    declaration('languageWeekdays', packed) +
    declaration('scriptWeekdays', sorted(scriptCodes), 'number') +
    declaration('sundayRegions', territoryWeekdays.sun.sort().join(' ')) +
    declaration('fridayRegions', territoryWeekdays.fri.sort().join(' ')) +
    declaration('saturdayRegions', territoryWeekdays.sat.sort().join(' ')) +
    declaration('multiRegion', sorted(multiRegion), 'string') +
    declaration('likelyAliasTerritories', sorted(likelyAliasTerritories), 'string'),
);
