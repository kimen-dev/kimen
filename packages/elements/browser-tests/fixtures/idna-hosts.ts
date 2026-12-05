export const idnaBase = 'https://base.example/';

// Audit 31 uses the review URLs as written. The network-path reference gets a
// scheme from the web base so that the test compares hosts at the same boundary.
export const reviewedIdnaUrls = [
  ...[
    'xn---bba',
    'XN---BBA',
    '%78%6e%2D%2d%2d%62%62%61',
    'x%4E---bba',
    'xn---9ca',
    'XN---9CA',
    '%78%6e%2D%2d%2d%39%63%61',
    'x%4E---9ca',
  ].map(
    (label, index) =>
      [
        `https://${label}.lab.invalid/path`,
        index < 4 ? 'xn---bba.lab.invalid' : 'xn---9ca.lab.invalid',
      ] as const,
  ),
  ['https://ا٪ب.audit.invalid/', 'xn--mgbc1r.audit.invalid'],
  ['https://%D8%A7%D9%AA%D8%A8.audit.invalid/', 'xn--mgbc1r.audit.invalid'],
  ['https://abا.audit.invalid/', null, 'xn--ab-dtd.audit.invalid'],
  ['https://ab%D8%A7.audit.invalid/', null, 'xn--ab-dtd.audit.invalid'],
  ['https://‧.audit.invalid/', 'xn--svg.audit.invalid'],
  ['https://%E2%80%A7.audit.invalid/', 'xn--svg.audit.invalid'],
  [
    'https://xn--8o2mncyq563a-tzw6x5xmsawv.seed.invalid./',
    'xn--8o2mncyq563a-tzw6x5xmsawv.seed.invalid.',
  ],
  ['https://XN--2OBEPCNG.seed.invalid./', 'xn--2obepcng.seed.invalid.'],
  ['//protocol.relative.invalid', 'protocol.relative.invalid'],
] as const;

// Cases from WPT url/resources/toascii.json and Unicode 17 IdnaTestV2.txt.
// Host expectations use nontransitional UTS #46 with browser URL options.
const toAsciiCases = [
  ['a†--', 'xn--a---kp0a'],
  ['-†', 'xn----xhn'],
  ['x..ß', 'x..xn--zca'],
  ['xn--zca.ß', 'xn--zca.xn--zca'],
  ['xn---9ca.ß', null, 'xn---9ca.xn--zca'],
  ['=\u0338', 'xn--1ch'],
  ['<\u00ad\u0338', 'xn--gdh'],
  ['>\u0338', 'xn--hdh'],
  ['faß.de', 'xn--fa-hia.de'],
  ['βόλος.com', 'xn--nxasmm1c.com'],
  ['ශ්‍රී.com', 'xn--10cl1a0b660p.com'],
  ['نامه‌ای.com', 'xn--mgba3gch31f060k.com'],
  ['www.lookout‧net', 'www.xn--lookoutnet-406e'],
  ['www\u2025lookout.net', null],
  ['look\u06ddout.net', null],
  ['look\u180eout.net', 'lookout.net'],
  ['look\u2060out.net', 'lookout.net'],
  ['look\ufffaout.net', null],
  ['look\u2ff0out.net', null],
  ['look\u0341out.net', 'xn--looout-kp7b.net'],
  ['a\u0300.א\u0308', 'xn--0ca.xn--ssa73l'],
  ['à.א0٠א', null],
  ['\u0308.א', null],
  ['0à.א', null, 'xn--0-sfa.xn--4db'],
  ['àˇ.א', null, 'xn--0ca88g.xn--4db'],
  ['a\u200cb', null],
  ['a\u094d\u200cb', 'xn--ab-fsf604u'],
  ['xn--ab-fsf604u', 'xn--ab-fsf604u'],
  ['a\u200db', null],
  ['a\u094d\u200db', 'xn--ab-fsf014u'],
  ['xn--ab-fsf014u', 'xn--ab-fsf014u'],
  // Check every joiner, and only skip transparent characters around a ZWNJ.
  ['ب\u064e\u200c\u064eب.test', 'xn--ngba7ia3604a.test'],
  ['ب-\u200cب.test', null, 'xn----0mcb526x.test'],
  ['a\u094d\u200d\u200db.test', null, 'xn--ab-fsf014ua.test'],
  ['a。b．c｡', 'a.b.c.'],
  ['１２７。０。０。１', '127.0.0.1'],
  ['\u00ad', null],
  ['%FF.test', null],
  ['a\ud800b.test', null],
  ['xn--ab-zd9k.test', null],
  ['%23.test', null],
  ['xn--é-eha.round4.test', null],
  ['xn--%C3%A9-eha.round4.test', null],
  ['xn--abc-.round4.test', null],
  ['xn--8i7caa.test', null],
  ['ſhop.test', 'shop.test'],
  ['ℌello.test', 'hello.test'],
  ['ẞ.test', 'xn--zca.test'],
  ['אa.test', null],
  ['☕.test', 'xn--53h.test'],
  ['bücher.example', 'xn--bcher-kva.example'],
  ['b%C3%BCcher.example', 'xn--bcher-kva.example'],
] as const;

export const idnaUrls = [
  ...reviewedIdnaUrls,
  ...toAsciiCases.map(([host, output, ada]) => [`https://${host}/`, output, ada] as const),
].map(([input, expected, ada]) => [input, expected, ada] as const);
