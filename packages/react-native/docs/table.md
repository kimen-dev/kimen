# Table

Import the table entry and the matching `ki-table` theme group. Supply the
caption, columns and records in one `KiTableContent` child. A record's
`dataKey` corresponds to the web row's `data-key`.

```tsx
import { KiTable, KiTableContent } from '@kimen/react-native/ki-table';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as table } from '@kimen/react-native/theme/onmars/ki-table';

<KimenThemeProvider theme={selectNativeTheme} groups={[table]}>
  <KiTable selectable stickyHeader onKiSort={requestServiceSort}>
    <KiTableContent
      caption="Services"
      columns={[
        { label: 'Name', rowHeader: true, sortKey: 'name', sortDirection: 'ascending' },
        { label: 'Requests', numeric: true, sortKey: 'requests' },
      ]}
      rows={[
        { dataKey: 'billing', cells: ['Billing API', 12] },
        { dataKey: 'search', cells: ['Search index', 31] },
      ]}
    />
  </KiTable>
</KimenThemeProvider>
```

Supply the current row order and sort direction when handling a sort
request. The table owns selection, retains surviving keys when data changes
and reports selected keys in displayed order. Translate `selectAllLabel` and
`rowSelectionLabel`, and supply `ascendingLabel` and `descendingLabel` on
`KiTableContent` to translate the spoken sort direction.

The vertical list virtualizes body rows inside a horizontal scroll view.
Give the table a bounded height when placing it inside another scrolling
screen. The platform traverses sortable headers and selection checkboxes.
Review loading, compact rows and the mixed bulk state in both schemes and
in increased contrast. Text can wrap and grow at the system text size.
The native table accepts linear-gradient theme values through
`ki-table-bg-image` on its frame and `ki-table-header-bg-image` on its
sticky header. Each uses a `NativeGradient` with an angle in degrees and
offsets from 0 to 1. Increased Contrast and Reduce Transparency use the
frame and header fill colors.
