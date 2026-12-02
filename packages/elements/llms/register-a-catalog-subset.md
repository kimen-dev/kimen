# Register a catalog subset

When a host knows the Elements tags it will render, it can define those tags
and their internal component dependencies before mounting the surface:

```ts
import { defineWithDependencies } from '@kimen/elements/register';
import '@kimen/tokens/css/core';
import '@kimen/tokens/css/base';
import '@kimen/tokens/css/ki-number-input';

await defineWithDependencies(['ki-number-input']);
```

This defines `ki-number-input` and the `ki-icon` its steppers render.
The number input imports its own plus and minus glyphs. Pass tags authored
in slots or supplied by the host explicitly.

The catalog subset decides what an agent may emit. Give validation and
rendering that subset. The registration closure supplies the custom element
definitions needed to render those selections. A defined helper stays
outside the spec allowlist until the host includes it in the catalog.
Standalone icon nodes the host allows still need their own glyph imports.
