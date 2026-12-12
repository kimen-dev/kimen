# @kimen/elements

Kimen web components (`ki-*`): standards-first [Stencil](https://stenciljs.com)
components with tokens-only styling and machine-readable contracts (Custom
Elements Manifest + `llms.txt`). Part of
[Kimen](https://github.com/kimen-dev/kimen), an AI-first Web Components
foundation for generative UI.

**Status**: pre-v1, published on npm. Before 1.0.0 a minor release may break
the public API. The instructions below are validated in CI against the
packed tarballs of every release run, dry runs included.

**Upgrading to 0.3.0**: the package no longer ships `dist/cjs`, the Stencil
collection or the `dist/kimen` browser build, and drops the `collection`,
`collection:main` and `unpkg` fields. No export changed. If you loaded Kimen
from `https://unpkg.com/@kimen/elements` without a path, see the
[migration guide](https://github.com/kimen-dev/kimen/blob/main/docs/migrations/package-outputs-0.3.0.md).

## Install

```sh
pnpm add @kimen/elements @kimen/tokens
# or: npm install @kimen/elements @kimen/tokens
```

`@kimen/tokens` provides the `--ki-*` custom properties every component
consumes; without its stylesheets the components render unstyled. A page
loads its core, `@kimen/tokens/css/core`, and one sheet for every `ki-*` tag
it uses, named like the element import (`@kimen/tokens/css/ki-button` beside
`@kimen/elements/ki-button`). Its `@kimen/tokens/css/base` export is the
**page contract**, which pages load too: it paints the page itself from the
tokens and lays out group items until their tags register (see
[Theming](#theming)).

## Register components

With a bundler that handles CSS imports, put the token imports and direct
registrations for the tags you use in one module. The bundler can tree-shake
unused components.

```ts
// src/kimen.ts
import '@kimen/tokens/css/core';
import '@kimen/tokens/css/base';
import '@kimen/tokens/css/ki-button';
import '@kimen/tokens/css/ki-input';
import { defineCustomElement as defineKiButton } from '@kimen/elements/ki-button';
import { defineCustomElement as defineKiInput } from '@kimen/elements/ki-input';

defineKiButton();
defineKiInput();
```

Import the module once from your app's client entry point:

```ts
// src/main.ts
import './kimen';
```

Importing `@kimen/elements/ki-*` leaves custom element definitions to the
caller. The exported `defineCustomElement()` defines the tag and the
dependencies Stencil found at compile time. A component can also import the
built-in glyphs it uses.

The lazy loader downloads and defines each `ki-*` tag when it first appears.
Use it when the page renders tags it cannot list in advance:

```ts
import { defineCustomElements } from '@kimen/elements/loader';
import '@kimen/tokens/css'; // every token: the page does not list its tags
import '@kimen/tokens/css/base';

defineCustomElements();
```

One scan of the document, of a batch of added nodes or of an `observeRoot`
call loads the modules of the tags it finds, and of the components they render,
in parallel and defines them in one synchronous pass, so a server-rendered page
changes shape once. A module that fails to load does not stop the others from
being defined; the scan rejects with that error. For pages a server renders
without a bundler, see the
[server-rendered pages guide](https://kimen.dev/docs/guides/server-rendered-pages/).
The loader also imports the glyphs your markup names. A `ki-icon` with a `name`
attribute, or any element with an `icon-name` attribute, loads
`@kimen/elements/icons/<name>` the first time the page shows that name, in the
document, in later additions and renames, and in shadow roots the loader
searches. The page needs no per-glyph import, and a glyph that registers after
its icon rendered is drawn as soon as it registers. Only kebab-case names reach
the import, a name is requested once, and a glyph that fails to load never
breaks the scan. The loader reads attributes: when a framework sets `name` as a
property, import the glyph yourself. The glyphs load from the package's `icons`
folder, found relative to `loader/icons.js`; bundlers do not follow that import
(a bundled app imports the glyphs it uses), so a page that serves the package
as static files requests exactly the glyphs it names. In a development build,
`ki-icon` warns once per name that is still unregistered after the page and the
loader finished registering.
The browser needs only `dist/components`, `icons` and `loader` of this package
when you serve it as static files; see
[Serving Kimen as static files](https://kimen.dev/docs/getting-started/#serving-kimen-as-static-files).

Append the element before awaiting `customElements.whenDefined(tag)`. To load
elements inside a shadow root your application owns, call `observeRoot(root)`
from the loader. It also accepts an element and keeps watching the supplied root.

Imports from the package root (`import { KiButton } from '@kimen/elements'`)
are a deprecated compatibility facade; see the
[root-imports migration guide](https://github.com/kimen-dev/kimen/blob/main/docs/migrations/root-imports.md).

### Register a catalog subset

Await registration of the selected Elements tags before mounting the surface.

```ts
import { selectSpecIcons } from '@kimen/catalog';
import { defineWithDependencies } from '@kimen/elements/register';
import '@kimen/elements/icons/minus';
import '@kimen/tokens/css/core';
import '@kimen/tokens/css/base';
import '@kimen/tokens/css/ki-number-input';

selectSpecIcons(["minus"]);
await defineWithDependencies(['ki-number-input']);
```

This registers `ki-number-input`, whose steppers draw inline glyphs. The spec can use the explicitly registered `minus` glyph.
Parents still register their conditional children on demand.
Pass host-authored tags explicitly. Use the catalog subset for validation
and rendering. Declare spec glyphs with `selectSpecIcons()` to exclude
internal glyph imports.

Enable ESM code splitting.
Without splitting, calling the helper bundles all Elements components.

## Minimal example

With any bundler that resolves package exports and CSS imports (Vite shown):

```html
<!-- index.html -->
<ki-button variant="primary">Save</ki-button>
<script type="module" src="/src/main.ts"></script>
```

```ts
// src/main.ts
import './kimen';

document.querySelector('ki-button')?.addEventListener('click', () => {
  console.log('saved');
});
```

## Theming

```ts
import '@kimen/tokens/css/core'; // onmars default theme + color-scheme, light/dark from the system
import '@kimen/tokens/css/ki-button'; // the component tokens of each ki-* tag the page uses
import '@kimen/tokens/css/base'; // page contract: page background, text color, body font, layout before registration
import '@kimen/tokens/css/material3'; // optional: Material 3 reference theme
```

```html
<html data-ki-theme="material3" data-ki-color-scheme="dark">
```

The core and the tag sheets are the only requirement. The core declares the
shared tokens and the `color-scheme` they resolve from, so the browser's
canvas and native controls follow the same scheme as the components and a
page that loads nothing else stays legible in light and in dark. The
declaration is a zero-specificity default: a `color-scheme` your own CSS
sets on the page wins. Each tag's sheet adds the component tokens that tag
needs, including those of the components it renders; add one for every tag
your own markup writes, slotted ones included.
Load `@kimen/tokens/css/base`, the page contract, with them: it paints the
page background, text color and body font from the semantic tokens, declares
no color scheme, and lays out the items of Kimen groups one per line until
their tags register, so their labels do not run together.

`import '@kimen/tokens/css'` replaces the core and tag sheets with one
stylesheet for every tag, at the cost of downloading CSS for unused tags.

Every visual value is a `--ki-*` custom property; themes reassign tokens, not
component CSS. Details in the
[`@kimen/tokens` README](https://github.com/kimen-dev/kimen/blob/main/packages/tokens/README.md).

## Languages

The text a component writes on its own (the skip link, the close, copy and
collapse buttons, region names) is English by default. A locale pack
translates it. Spanish ships first and covers every built-in string:

```js
import '@kimen/elements/locales/es'; // registers the Spanish pack
import { setLocale } from '@kimen/elements/locale';

setLocale('es'); // the page default
```

For each string of an instance, the first rule that applies wins:

1. A `*-label` attribute or property you set (`skip-label="Ir al contenido"`).
2. The pack of the nearest `lang` below the `<html>` element (`es-ES` and
   `es-419` use `es`). A `lang` with no pack is ignored, and `lang="en"` on an
   element keeps English there.
3. The page locale set with `setLocale`. It replaces the `<html lang>`.
4. English.

A `lang` on an element inside the page wins over `setLocale`, so a Spanish
page can quote an English block. Without `setLocale`, the `<html lang>` decides. Components render again when a pack registers or `setLocale` changes. A
later change of a `lang` attribute applies at the component's next render. On
a server that renders several languages, declare `lang` per request:
`setLocale` is process-wide. Another language is a pack of your own:
`registerLocale('de', { 'ki-dialog': { closeLabel: 'Schließen' } })` from
`@kimen/elements/locale`. The keys are component tags and property names, and
a key you leave out stays English. Components migrate to packs gradually; the
[Languages guide](https://kimen.dev/docs/guides/languages/) lists them.

## Server-side rendering

The components are client-side custom elements. Importing a `ki-*` subpath is
side-effect-free and safe in server code, but `defineCustomElement()` and the
loader touch `customElements`, so call them only in code that runs in the
browser (a client entry point, a framework `onMounted`/`useEffect` hook, or a
plain `<script type="module">`). Static and server-rendered HTML containing
`ki-*` tags is fine: the tags upgrade when the definitions load.

## Frameworks

Custom elements work natively in React 19+, Vue 3 and Angular: set properties
and attributes as usual and listen to the `ki-*` `CustomEvent`s
(`ki-change`, `ki-close`, `ki-dismiss`) with each framework's event syntax.
Form controls participate in native forms via `ElementInternals`. The
generated wrappers [`@kimen/react`](https://www.npmjs.com/package/@kimen/react),
[`@kimen/vue`](https://www.npmjs.com/package/@kimen/vue) and
[`@kimen/angular`](https://www.npmjs.com/package/@kimen/angular) add typed
props and each framework's form idiom on top; the plain tags keep working
without them. Details and per-framework notes live in the
[framework documentation](https://kimen.dev/docs/guides/frameworks/).

## For agents

[`llms.txt`](./llms.txt) (shipped inside this package) is a short index:
how to install and load the library, when to use each component, and a
relative link per component to a Markdown document under `llms/` with its
attributes, slots, parts, events, methods, CSS custom properties, examples
and when-to-use / when-not-to-use guidance; read only the documents a task
needs. `generated/custom-elements.json` is the machine-readable Custom
Elements Manifest, and [kimen.dev/llms-full.txt](https://kimen.dev/llms-full.txt)
has every document in one file. All of them are generated from component JSDoc;
never edit them by hand. The `llms.txt` code examples are executed against
the packed packages during release validation, so they are guaranteed to
run.

## Explore

Read the guides and per-component pages on the
[documentation site](https://kimen.dev/docs/), or browse
every component with live theme switching in the public
[Storybook](https://kimen.dev/storybook/).

## License

[Apache-2.0](https://github.com/kimen-dev/kimen/blob/main/LICENSE)
