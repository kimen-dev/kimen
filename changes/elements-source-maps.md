---
'@kimen/elements': patch
---

The package no longer ships the source maps of its per-component modules, which no consumer reads. It unpacks to 11.0 MB instead of 15.6 MB, and the tarball shrinks from 3.7 MB to 2.3 MB. The modules no longer end in a `sourceMappingURL` comment, so browser devtools do not request a map the package does not include.
