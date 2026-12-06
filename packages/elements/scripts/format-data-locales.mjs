const characters = 'abcdefghijklmnopqrstuvwxyz';
const languages = [];
for (const first of characters) {
  for (const second of characters) {
    languages.push(first + second);
    for (const third of characters) languages.push(first + second + third);
  }
}

const variants = [
  'en-AU',
  'en-GB',
  'es-419',
  'es-MX',
  'fr-CA',
  'pt-PT',
  'sr-Cyrl',
  'sr-Latn',
  'zh-Hans',
  'zh-Hant',
  'zh-Hant-HK',
  'zh-TW',
  'yue-Hans',
  'yue-Hant',
];
export const locales = Array.from(
  new Set([
    ...Intl.NumberFormat.supportedLocalesOf(languages).map(
      (language) => new Intl.NumberFormat(language).resolvedOptions().locale,
    ),
    ...variants,
  ]),
).sort();
