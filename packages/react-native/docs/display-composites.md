# Native display composites

Import views by component and pass their token groups to `KimenThemeProvider`. Use the selector and groups from the same brand. Supply `scheme="light"` or `scheme="dark"` for a preview. The provider follows system text scale, contrast and motion preferences.

## Cards and records

A card lays out `media`, `header`, `children` and `footer` in that order. Set `href` to navigate or `interactive` with `onKiActivate` to run a screen action. Give the primary action a text title or an `accessibilityLabel`. A direct `KiLink` header owns its own navigation. Put other actions in the body or footer so each remains independently accessible.

Use `KiDescriptionList` for one record. Its direct `KiDescription` children take a field `name` and a text or rich value. Use `layout="columns"` to stack terms above the values and let the fields wrap as room allows. A screen reader can read a text pair together. A link or button in a value keeps its own focus stop. Both views use the `ki-description-list` token group.

```tsx
import { KiCard } from '@kimen/react-native/ki-card';
import { KiDescription } from '@kimen/react-native/ki-description';
import { KiDescriptionList } from '@kimen/react-native/ki-description-list';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as fields } from '@kimen/react-native/theme/onmars/ki-description-list';

<KimenThemeProvider theme={selectNativeTheme} groups={[card, fields]} onNavigate={navigate}>
  <KiCard header="Release 42" href="/releases/42" variant="outlined">
    <KiDescriptionList label="Release details">
      <KiDescription name="Region">Europe</KiDescription>
      <KiDescription name="Status">Available</KiDescription>
    </KiDescriptionList>
  </KiCard>
</KimenThemeProvider>
```

## Empty results and images

- **KiEmptyState** uses `heading`, `children` and optional `actions`. Set `announce` when the result changes in response to an interaction. The heading and description are announced together. Supply `media` to replace the glyph. Register a supplied `iconName` with a side-effect import such as `import '@kimen/react-native/icons/inbox';`. Add the `ki-card` token group for `surface="card"`.
- **KiImage** needs a meaningful `alt` or `decorative`. Explicit ratios keep the frame stable before load. `ratio="auto"` starts at 16:9 and uses the loaded dimensions. Resolve app-relative asset paths as needed before passing `src`. The app controls when the image mounts. The name remains available on failure and `onKiError` fires once per attempt. Supply `onEnlarge={(source, restoreFocus) => openViewer(source, restoreFocus)}` for loaded informative images. Call `restoreFocus()` after the viewer closes to return screen-reader focus to the current invoker.

The [viewport image example](../tests/fixtures/viewport-images.tsx) reserves each
frame and uses React Native list viewability to start the image request
when its row becomes visible.

## Lists and choices

Use `KiList` with direct `KiListItem` children. Import the `ki-list` token group for both. Supply `start`, `secondary` and `end` for accessories. A passive row can contain a trailing control, and a navigation row uses `href` or an authored `KiLink`. Relative destinations use the app router. An authored accessory and a row destination keep separate targets. Give them distinct names when their purposes differ.

Trailing controls keep their explicit names. When they contain exposed content, React Native computes the name from that content. An unnamed control with no exposed content, such as a button containing only an accessibility-hidden icon, inherits the row text. Nested actions inside the trailing control are not supported.

Selection follows each row’s explicit React key or its inferred identity. For unkeyed rows, the list uses `value` first and the label to distinguish repeated values. When a repeated value has multiple possible matches after a label edit, the list clears the ambiguous choice. Give those rows explicit keys to keep the selection through the edit.

Set `selection="single"` or `selection="multiple"` and give the list a `label`. Selection changes on activation. Each enabled option has its own stop for the platform focus engine. Use stable React reconciliation keys for reordered children and give items explicit `value` props when the host needs identifiers other than the displayed text. Omit list `value` to start with the authored `selected` rows. Supply `null` or `[]` to clear the selection. A subsequent host update is silent, and `onKiChange` reports a user change after the selection has rendered.

```tsx
<KiList label="Regions" selection="multiple" onKiChange={saveRegions}>
  <KiListItem value="eu" selected>Europe</KiListItem>
  <KiListItem value="apac" secondary="Sydney and Singapore">Asia Pacific</KiListItem>
</KiList>
```

## Callouts, QR codes and metrics

- **KiNote** uses `tone` and `size` to style a short explanation. `iconSlot` takes decorative React content and `icon={false}` omits it. The message remains readable with system font scaling.
- **KiQr** encodes `value` locally and uses `label` to state the purpose. Offer the payload through a link, selectable text or a host-owned share action beside the code. The graphic adds no hardware focus stop.
- **KiStat** formats `value` and `delta` with the device locale or explicit `lang`. Pass `direction="lower-is-better"` where a fall is favorable. Localize `upLabel` and `downLabel` so the comparison reads as words. A meaningful `chart` slot can carry an independent accessible description.
