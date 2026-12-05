import toAscii from './wpt/toascii.json';
import urlTests from './wpt/urltestdata.json';

export const idnaBase = 'https://base.example/';
export const networkPathSource = '//protocol.relative.invalid';
export const invalidJoinerHost = 'نامه-\u200cای.example';
export const uncheckedJoinerOrigin = 'https://xn----ymcb2jdi74gp19l.example';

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
  [
    'https://0.xn--4db.example/',
    '0.xn--4db.example',
    'https://0.xn--4db.example/',
    'https://0.xn--4db.example',
  ],
];
