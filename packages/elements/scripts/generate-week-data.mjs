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

const header =
  '// Generated from Unicode CLDR 49 validity and alias data by generate-week-data.mjs.\n';
const directory = new URL('../src/components/ki-date-picker/', import.meta.url);
const regionData = Object.fromEntries(
  [...subdivisions].sort().map(([region, values]) => [region, values.join(' ')]),
);
await writeFile(
  new URL('ki-date-picker.region-data.ts', directory),
  header +
    `export const validRegions = ${JSON.stringify([...regions].sort().join(' ').toLowerCase())};\n` +
    `export const subdivisionRanges: Readonly<Record<string, string>> = ${JSON.stringify(regionData, null, 2)};\n` +
    `export const subdivisionTerritories: Readonly<Record<string, string>> = ${JSON.stringify(deprecated, null, 2)};\n`,
);
