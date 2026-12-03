import { expect, it } from '@jest/globals';

import { qrBytes } from '../src/qr-utf8.js';

it.each(['A', 'Á東京🚀', '\uD800a\uDC00', '\u007F\u0800\uFFFF'])(
  'encodes %s with standard UTF-8 bytes',
  (value) => {
    expect(qrBytes(value)).toEqual(new Uint8Array(Buffer.from(value, 'utf8')));
  },
);
