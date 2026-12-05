import toAscii from './wpt/toascii.json';
import urlTests from './wpt/urltestdata.json';

export const networkPathSource = '//protocol.relative.invalid';
export const invalidJoinerHost = 'نامه-\u200cای.example';
export const uncheckedJoinerOrigin = 'https://xn----ymcb2jdi74gp19l.example';
export const numericSiblingOrigin = 'https://123.xn--mgbh0fb.example';
export const numericSiblingUrls = [
  'https://123.مثال.example/x',
  'https://123.%D9%85%D8%AB%D8%A7%D9%84.example/x',
  `${numericSiblingOrigin}/x`,
] as const;

const auditIdnaUrls = [
  ...[
    'xn---bba',
    'XN---BBA',
    '%78%6e%2D%2d%2d%62%62%61',
    'x%4E---bba',
    'xn---9ca',
    'XN---9CA',
    '%78%6e%2D%2d%2d%39%63%61',
    'x%4E---9ca',
  ].map((label) => `https://${label}.lab.invalid/path`),
  'https://ا٪ب.audit.invalid/',
  'https://%D8%A7%D9%AA%D8%A8.audit.invalid/',
  'https://abا.audit.invalid/',
  'https://ab%D8%A7.audit.invalid/',
  'https://‧.audit.invalid/',
  'https://%E2%80%A7.audit.invalid/',
  'https://xn--8o2mncyq563a-tzw6x5xmsawv.seed.invalid./',
  'https://XN--2OBEPCNG.seed.invalid./',
];

type HostCase = readonly [
  input: string,
  hostname: string | null,
  destination: string | null,
  origin: string | null,
];

export const idnaUrls: readonly HostCase[] = [
  ...toAscii.flatMap((row): HostCase[] => {
    if (typeof row === 'string') return [];
    return [
      [
        `https://${row.input}/x`,
        row.output,
        row.output === null ? null : `https://${row.output}/x`,
        row.output === null ? null : `https://${row.output}`,
      ],
    ];
  }),
  ...urlTests.map(
    (row): HostCase => [row.input, row.hostname ?? null, row.href ?? null, row.origin ?? null],
  ),
];

export const additionalIdnaUrls = [
  ...auditIdnaUrls,
  ...numericSiblingUrls,
  'https://0.xn--4db.example/',
];
