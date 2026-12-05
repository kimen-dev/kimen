# Render a neutral UI spec in React Native

Use `KiGenUiView` for a complete neutral spec in Expo or bare React Native.
Pass it a JSON string or a plain object. The renderer validates the entire
spec before React mounts any view. It reports failures through
`onDiagnostic`, with the catalog's rule, path and offending value.

```tsx
import { KiGenUiView } from '@kimen/react-native/genui';
import type { ActionEvent, GenUiRegistry, RenderDiagnostic } from '@kimen/react-native/genui';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiCard } from '@kimen/react-native/ki-card';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';

const registry = {
  'ki-button': { component: KiButton, themeGroups: ['ki-button', 'ki-spinner'] },
  'ki-card': { component: KiCard, themeGroups: ['ki-card', 'ki-link'] },
} satisfies GenUiRegistry;
const options = { registry };

const spec = {
  version: 1,
  actions: ['continue'],
  root: {
    component: 'ki-card',
    slots: {
      header: ['Review your selection'],
      '': [{
        component: 'ki-button',
        id: 'continue',
        props: { variant: 'primary' },
        slots: { '': ['Continue'] },
        action: 'continue',
      }],
    },
  },
};

export function Review({
  onAction,
  onDiagnostic,
}: {
  onAction: (event: ActionEvent) => void;
  onDiagnostic: (diagnostic: RenderDiagnostic) => void;
}) {
  return (
    <KimenThemeProvider theme={selectNativeTheme} groups={[card, button, link, spinner]}>
      <KiGenUiView
        spec={spec}
        options={options}
        onAction={onAction}
        onDiagnostic={onDiagnostic}
      />
    </KimenThemeProvider>
  );
}
```

The example delivers `{ action: 'continue', id: 'continue', path:
'root.slots.[0]', data: { variant: 'primary' } }`. Stateful controls can add
live value fields, and catalog events with an explicit detail contract
deliver its projected data. The application owns the effect of an action.

## Choose a vocabulary for the surface

Read `nativeGenUiTags` from `@kimen/react-native/genui-inventory` without
loading the renderer. Register the tags and views the screen offers in
`options.registry`, and give the model the same vocabulary. The renderer
loads views from this registry. Every node must have a registration, and
the active provider must supply its theme groups, including dependencies
such as the button's spinner. Preflight reports an unregistered tag or a
missing group before mounting the spec. Theme selection, layout,
accessibility and focus behavior come from the provider and native views.

For slots that recognize children by component identity, register the
component exported by Kimen. For example, register `KiRadio` itself for
options inside a radio group. Preflight diagnoses an incompatible entry at
the child's path. A wrapper can still serve as a view on its own or in a slot
that accepts arbitrary content.

Import `nativeGenUiRegistry` from `@kimen/react-native/genui/all` when you
want every audited native tag. This optional entry bundles all the views.
Its registrations list their required groups, which the provider still
needs to load. For a smaller surface, build the registry from individual
component entries as in the example above.

The inventory lists tags. A node also needs supported props, slots and
events. Browser primitives, dialog command targets, cross-node `collect`
and props or events that lack a native mapping are rejected with a
diagnostic. IDs address nodes within the spec and give the renderer a
reconciliation key. Supply a stable ID on any field or other stateful
control whose position can move within its existing parent and slot.

Pass trusted settings through `options`. The catalog defaults to Kimen's
neutral catalog. A host-supplied catalog can narrow the vocabulary. Set
`allowedUrlOrigins` to an array of absolute HTTP(S) origins to restrict
URL props and Markdown destinations. An empty array disallows all such
destinations. Select glyph names with `icons` and import each named glyph,
for example `@kimen/react-native/icons/circle-check`. Both registration and
selection are required. The renderer caps depth, node count and UTF-8 bytes.
The action channel has a configurable burst and refill interval.

Compose Markdown inside a message by registering `ki-markdown` and placing a
`ki-markdown` node in the default slot of `ki-message`. The nested view
receives the same origin policy as a standalone registered Markdown node.
Plain Message slot strings stay literal.

## Progressively display complete subtrees

Create a stream with `createGenUiStream({ registry, actions: ['continue'] })` and
render `<KiGenUiStreamView stream={stream} onAction={onAction} />` inside
the provider. Call `stream.push(node)` when a complete top-level neutral
node arrives. On a mounted surface, each successful push becomes visible
immediately. A rejected subtree halts the stream and keeps the accepted
prefix. Subtrees buffered before mounting pass the theme check when the
provider becomes available. The stream counts
nodes and bytes across pushes. Call `stream.close()` at the end of the
document. To start over, create a new stream. For updates to an existing
tree, pass a replacement spec to `KiGenUiView`.
