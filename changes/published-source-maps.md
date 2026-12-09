---
'@kimen/elements': patch
'@kimen/animation': patch
'@kimen/catalog': patch
'@kimen/emitter': patch
'@kimen/adapter-a2ui': patch
'@kimen/adapter-mcp-apps': patch
'@kimen/react': patch
'@kimen/vue': patch
'@kimen/angular': patch
---

No package ships source maps any more, since no consumer reads them. Their modules no longer end in a `sourceMappingURL` comment, so browser devtools do not request a map the package does not include. The unpacked sizes drop from 15.6 to 11.0 MB for `@kimen/elements`, from 4.2 to 2.5 MB for `@kimen/animation`, from 4.6 to 2.8 MB for `@kimen/catalog`, from 0.85 to 0.53 MB for `@kimen/angular`, from 1.7 to 1.4 MB for `@kimen/adapter-a2ui`, and by 65 to 210 kB for `@kimen/emitter`, `@kimen/adapter-mcp-apps`, `@kimen/react` and `@kimen/vue`.
