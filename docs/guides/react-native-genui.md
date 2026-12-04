# Render a neutral UI spec in React Native

Use `KiGenUiView` for a complete neutral spec in Expo or bare React Native.
Pass it a JSON string or a plain object. The renderer validates the entire
spec before React mounts any view. It reports failures through
`onDiagnostic`, with the catalog's rule, path and offending value.

```tsx
import { KiGenUiView } from '@kimen/react-native/genui';
import type { ActionEvent, RenderDiagnostic } from '@kimen/react-native/genui';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';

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
    <KimenThemeProvider theme={selectNativeTheme} groups={[card, button, spinner]}>
      <KiGenUiView spec={spec} onAction={onAction} onDiagnostic={onDiagnostic} />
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
loading the renderer. Intersect it with the tags the screen themes and let
the model use only that subset. Each native component may require token
groups for its own component dependencies, such as the button's spinner.
Import only the groups the screen uses. Theme selection, layout,
accessibility and focus behavior come from the provider and native views.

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

## Progressively display complete subtrees

Create a stream with `createGenUiStream({ actions: ['continue'] })` and
render `<KiGenUiStreamView stream={stream} onAction={onAction} />` inside
the provider. Call `stream.push(node)` when a complete top-level neutral
node arrives. Each successful push becomes visible immediately. A rejected
push halts the stream and keeps earlier accepted content. The stream counts
nodes and bytes across pushes. Call `stream.close()` at the end of the
document. To start over, create a new stream. For updates to an existing
tree, pass a replacement spec to `KiGenUiView`.
