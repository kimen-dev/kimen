---
'@kimen/react-native': patch
---

- Canonicalize international HTTP(S) hosts in source links and GenUI origin checks with the WHATWG URL host policy. The native parser loads pinned Unicode 17 mapping and normalization data on demand for non-ASCII hosts.
