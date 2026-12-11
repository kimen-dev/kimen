# Server-rendered pages

A page a server renders needs no bundler. Link the `core.css` stylesheet of
`@kimen/tokens` (or `tokens.css`), the `ki-<tag>.css` of each tag the page
writes and `base.css` last. Add one module script that imports `defineCustomElements` from
`@kimen/elements/loader` and calls it. It loads the page's tags and the
components they render in parallel and defines them in one pass; tags that
arrive later are defined when they reach the document. Add
`<link rel="modulepreload">` hints to `loader/register/<tag>.js` for the page's
tags, and call `defineWithDependencies` from `@kimen/elements/register` at
startup for tags that later fragments bring. When serving the package as
static files, the browser needs only `dist/components`, `icons` and `loader`
of `@kimen/elements`, kept side by side, and `dist/css` of `@kimen/tokens`.
