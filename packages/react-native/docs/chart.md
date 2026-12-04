# Chart

Import the chart entry and the matching `ki-chart` theme group from the brand
your app uses. The same data channels and `onKiSelect` detail work with the web
counterpart.

```tsx
import { KiChart } from '@kimen/react-native/ki-chart';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as chart } from '@kimen/react-native/theme/onmars/ki-chart';

<KimenThemeProvider theme={selectNativeTheme} groups={[chart]}>
  <KiChart
    type="bar"
    heading="Monthly requests"
    description="Requests rose from April to May."
    x={{ field: 'month', type: 'ordinal' }}
    y={{ field: 'requests', type: 'quantitative' }}
    data={{ rows: [{ month: 'April', requests: 52 }, { month: 'May', requests: 80 }] }}
  />
</KimenThemeProvider>
```

Tap a mark or use View data to inspect values. The native data list exposes
each inspection target in reading order, with text readings for missing
values, shares and reference measurements. SVG marks are hidden from screen
readers. The platform moves focus between actions and activation selects a
value. Ranked destinations use the app router for relative paths and the
system for allowed absolute URLs.

Review sparse and dense plots, a selected value, and missing data in light
and dark. Increased contrast strengthens axes and grid lines. Token-backed
outlines distinguish series and sequential marks on the chart surface.
