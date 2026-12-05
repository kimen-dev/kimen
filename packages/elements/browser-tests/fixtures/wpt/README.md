# WHATWG URL conformance fixtures

These fixtures come from the [Web Platform Tests URL suite](https://github.com/web-platform-tests/wpt/tree/master/url) under the accompanying BSD 3-Clause license.

- `toascii.json` is the complete `url/resources/toascii.json` from blob `14a48d0ad13fec1b461eb1a1c23c48e4fd6ced9b`. Its tests construct `https://${input}/x` as in the upstream harness.
- `urltestdata.json` retains the upstream rows for explicit HTTP(S) authorities whose hostname contains non-ASCII, a percent escape, or an A-label. The source is `url/resources/urltestdata.json` at blob `ac274685dd113ebceb8cee68a442b962bb8f45a1`. Expectations, including parse failures, are upstream values.
- `LICENSE.md` is the upstream license at blob `39c46d03ac2988226f949ee7ab3c7347d5481bd8`.
