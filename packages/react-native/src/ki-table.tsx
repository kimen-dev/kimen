import '#kimen-glyph/arrow-up';
import '#kimen-glyph/arrow-down';
import '#kimen-glyph/arrow-up-down';
import '#kimen-glyph/check';
import '#kimen-glyph/minus';
import {
  reconcileSelection,
  selectionState,
  tableRecords,
  tableRowLabel,
  updateSelection,
} from '#kimen-shared/table-selection';
import { sortGlyph, sortRequest } from '#kimen-shared/table-sort';
import {
  Fragment,
  cloneElement,
  isValidElement,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { FlatList, Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { DataAction } from './data-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { isAuthoredControl } from './authored-interaction.js';
import { feedbackText } from './feedback-announcement.js';
import { gradientPaint } from './gradient-paint.js';
import { resolveKiTableProps } from './generated/ki-table.js';
import type { KiTableProps, KiTableSortDirection } from './generated/ki-table.js';
import { nativeContent } from './native-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { separatorBoundary } from './separator-paint.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiTableProps,
  KiTableSelectionDetail,
  KiTableSortDetail,
  KiTableSortDirection,
} from './generated/ki-table.js';

export interface KiTableColumn {
  readonly label: string;
  readonly sortKey?: string;
  readonly sortDirection?: KiTableSortDirection;
  readonly rowHeader?: boolean;
  readonly numeric?: boolean;
  readonly meta?: boolean;
}

export interface KiTableRow {
  /** The web row's data-key. Keep it unique within the table body. */
  readonly dataKey?: string;
  readonly cells: readonly ReactNode[];
  readonly rowHeaderLabel?: string;
  readonly selected?: boolean;
}

export interface KiTableContentProps {
  readonly caption?: string;
  readonly columns: readonly KiTableColumn[];
  readonly rows: readonly KiTableRow[];
  readonly footer?: readonly KiTableRow[];
  readonly ascendingLabel?: string;
  readonly descendingLabel?: string;
}

/** Supplies the authored caption, column definitions and record groups to KiTable. */
export const KiTableContent: (props: KiTableContentProps) => null = () => null;

const noRows: readonly KiTableRow[] = [];

function contextualContent(
  content: ReactNode,
  style: TextStyle,
  name: (value: string) => string,
): ReactNode {
  return overlayTextRuns(content).map((run, index) => {
    if (typeof run === 'string') {
      return (
        <Text key={index} accessibilityLabel={name(run)} style={style}>
          {run}
        </Text>
      );
    }
    const node = run.node;
    if (
      !isAuthoredControl(node) &&
      isValidElement<{ children?: ReactNode; accessibilityLabel?: string }>(node)
    ) {
      if (node.type === View) {
        return cloneElement(
          node,
          { key: run.key },
          contextualContent(node.props.children, style, name),
        );
      }
      if (node.type === Text) {
        const label = node.props.accessibilityLabel ?? feedbackText(node);
        return cloneElement(node, {
          key: run.key,
          ...(label && { accessibilityLabel: name(label) }),
        });
      }
    }
    return <Fragment key={run.key}>{node}</Fragment>;
  });
}

/** Renders authored data in a horizontally scrollable native table. */
export function KiTable(props: KiTableProps): ReactElement | null {
  const options = resolveKiTableProps(props);
  const localized = useLocalizer('ki-table');
  const { direction, increasedContrast, reducedTransparency, tokens, typography } =
    useComponentTheme('ki-table');
  const window = useWindowDimensions();
  const android = Platform.OS === 'android';
  const columnHeaderRole = android ? 'heading' : 'columnheader';
  const rowHeaderRole = android ? 'heading' : 'rowheader';
  const [available, setAvailable] = useState<number>();
  const content =
    isValidElement<KiTableContentProps>(options.children) &&
    options.children.type === KiTableContent
      ? options.children.props
      : undefined;
  const rows = content?.rows ?? noRows;
  const items = useMemo(() => {
    const occurrences = new Map<KiTableRow, number>();
    return rows.map((row) => {
      const occurrence = occurrences.get(row) ?? 0;
      occurrences.set(row, occurrence + 1);
      return { row, occurrence, dataKey: row.dataKey };
    });
  }, [rows]);
  const keyed = useMemo(() => tableRecords(items), [items]);
  const records = useMemo(
    () => (options.selectable ? keyed : new Map<string, (typeof items)[number]>()),
    [options.selectable, keyed],
  );
  const initiallySelected = (item: (typeof items)[number]) => item.row.selected === true;
  const [selection, setSelection] = useState(() => ({
    records,
    selected: reconcileSelection(new Map(), records, new Set(), initiallySelected),
  }));
  const selected =
    selection.records === records
      ? selection.selected
      : reconcileSelection(selection.records, records, selection.selected, initiallySelected);
  if (selection.records !== records) setSelection({ records, selected });

  const [change, setChange] = useState<string[]>();
  const delivered = useRef(change);
  useLayoutEffect(() => {
    if (!change || delivered.current === change) return;
    delivered.current = change;
    options.onKiSelectionChange?.({ keys: change });
  }, [change, options.onKiSelectionChange]);

  const [identity] = useState(() => ({ rows: new WeakMap<KiTableRow, string>(), next: 0 }));
  if (!content) return null;
  const {
    caption,
    columns,
    footer,
    ascendingLabel = 'Ascending',
    descendingLabel = 'Descending',
  } = content;
  const touch = tokens['ki-control-size-touch'];
  const padding = tokens['ki-table-cell-padding-inline'];
  const baseWidth = tokens['ki-layout-spacing-22xl'] * Math.max(1, window.fontScale);
  const checkWidth = options.selectable ? touch : tokens['ki-layout-spacing-zero'];
  const frameWidth = Math.max(
    (available ?? window.width) - 2 * tokens['ki-table-border-width'],
    columns.length * baseWidth + checkWidth,
  );
  const columnWidth = (frameWidth - checkWidth) / Math.max(1, columns.length);
  const rowHeight =
    tokens[options.density === 'compact' ? 'ki-table-row-height-compact' : 'ki-table-row-height'];
  const header = { ...typography['caption-2'], color: tokens['ki-table-header-fg'], flexShrink: 1 };
  const border = tokens['ki-table-border'];
  const separator = separatorBoundary(tokens['ki-table-border-width'], border);
  const bg = tokens['ki-table-bg'];
  const useGradient = !increasedContrast && !reducedTransparency;
  const selectionStatus = selectionState(records, selected);
  const cell: ViewStyle = {
    width: columnWidth,
    minHeight: rowHeight,
    justifyContent: 'center',
    paddingStart: padding,
    paddingEnd: padding,
    paddingVertical: tokens['ki-layout-spacing-xs'],
  };

  function select(key: string | null, checked: boolean) {
    if (key === null ? records.size === 0 : !records.has(key)) return;
    const keys = updateSelection(records, selected, key, checked);
    setSelection({ records, selected: new Set(keys) });
    setChange(keys);
  }

  function glyph(name: string, ink: string) {
    return (
      <DecorativeGlyph
        name={name}
        size={tokens['ki-table-sort-glyph-size']}
        ink={ink}
        strokeWidth={tokens['ki-control-border-width']}
      />
    );
  }

  function checkbox(key: string | null, checked: boolean | 'mixed', label: string) {
    const disabled = key === null && records.size === 0;
    const state = checked === 'mixed' ? 'indeterminate' : checked ? 'checked' : 'unchecked';
    const palette = `ki-checkbox-${state}-${disabled ? 'disabled' : 'rest'}` as const;
    const dimension = tokens['ki-checkbox-control-size'];
    return (
      <DataAction
        role="checkbox"
        label={label}
        state={{ checked, disabled }}
        onActivate={() => {
          select(key, checked !== true);
        }}
        style={{ width: touch, justifyContent: 'center' }}
      >
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: dimension,
            height: dimension,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: tokens['ki-checkbox-border-width'],
            borderRadius: tokens['ki-checkbox-radius'],
            borderColor: tokens[`${palette}-border`],
            backgroundColor: tokens[`${palette}-bg`],
          }}
        >
          {checked && (
            <DecorativeGlyph
              name={checked === 'mixed' ? 'minus' : 'check'}
              size={dimension}
              ink={tokens[`${palette}-fg`]}
              strokeWidth={tokens['ki-control-border-width']}
            />
          )}
        </View>
      </DataAction>
    );
  }

  function renderRow(item: KiTableRow, isFooter = false, selectableKey?: string) {
    const checked = selectableKey !== undefined && selected.has(selectableKey);
    const headerIndex = columns.findIndex(({ rowHeader }) => rowHeader === true);
    const rowHeaderLabel = [
      item.rowHeaderLabel?.trim(),
      feedbackText(item.cells[headerIndex]),
    ].find(Boolean);
    return (
      <View
        role="row"
        accessibilityState={selectableKey === undefined ? undefined : { selected: checked }}
      >
        <View style={separator} />
        <View
          style={{
            flexDirection: 'row',
            direction,
            backgroundColor: checked ? tokens['ki-table-row-selected-bg'] : undefined,
          }}
        >
          {options.selectable &&
            (selectableKey === undefined ? (
              <View style={{ width: touch }} />
            ) : (
              checkbox(
                selectableKey,
                checked,
                tableRowLabel(
                  localized('rowSelectionLabel', options.rowSelectionLabel),
                  selectableKey,
                  rowHeaderLabel,
                ),
              )
            ))}
          {columns.map(({ label, rowHeader, numeric, meta }, index) => {
            const secondary = numeric === true || meta === true;
            const valueStyle = {
              ...typography['body-1'],
              color: checked
                ? tokens['ki-table-row-selected-fg']
                : tokens[secondary ? 'ki-table-meta-fg' : 'ki-table-fg'],
              fontVariant: numeric ? (['tabular-nums'] as 'tabular-nums'[]) : undefined,
            };
            const value = item.cells[index];
            const role = rowHeader && !isFooter ? rowHeaderRole : 'cell';
            const plain = typeof value === 'string' || typeof value === 'number';
            const name = (text: string) =>
              [isFooter ? undefined : rowHeaderLabel, label.trim(), text]
                .filter(Boolean)
                .join(', ');
            return (
              <View
                key={index}
                style={{
                  ...cell,
                  alignItems: numeric ? 'flex-end' : 'flex-start',
                  backgroundColor: !checked && secondary ? tokens['ki-table-meta-bg'] : undefined,
                }}
              >
                {plain ? (
                  <Text
                    role={role}
                    accessibilityLabel={
                      role === 'cell' && String(value).trim() ? name(String(value)) : undefined
                    }
                    style={valueStyle}
                  >
                    {value}
                  </Text>
                ) : (
                  <View role={role}>
                    {role === 'cell'
                      ? contextualContent(value, valueStyle, name)
                      : nativeContent(value, valueStyle)}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  const headings = (
    <View
      role="rowgroup"
      style={{
        backgroundColor: tokens['ki-table-header-bg'],
        experimental_backgroundImage: useGradient
          ? gradientPaint(tokens['ki-table-header-bg-image'], header.color)
          : undefined,
      }}
    >
      {caption && <View style={separator} />}
      <View role="row" style={{ flexDirection: 'row', direction }}>
        {options.selectable &&
          checkbox(null, selectionStatus, localized('selectAllLabel', options.selectAllLabel))}
        {columns.map(({ label, sortKey, sortDirection, numeric }, index) => {
          const request = sortRequest(sortKey, sortDirection);
          const sortText =
            sortDirection === 'ascending'
              ? localized('ascendingLabel', ascendingLabel)
              : sortDirection === 'descending'
                ? localized('descendingLabel', descendingLabel)
                : undefined;
          const style = {
            ...cell,
            minHeight: tokens['ki-table-header-height'],
            alignItems: numeric ? 'flex-end' : 'flex-start',
          } satisfies ViewStyle;
          return request ? (
            <DataAction
              key={index}
              role={columnHeaderRole}
              label={label}
              value={sortText}
              onActivate={() => {
                options.onKiSort?.(request);
              }}
              style={{ ...style, justifyContent: numeric ? 'flex-end' : 'flex-start' }}
            >
              <Text style={header}>{label}</Text>
              {glyph(sortGlyph(sortDirection), tokens['ki-table-header-fg'])}
            </DataAction>
          ) : (
            <View key={index} style={style}>
              <Text role={columnHeaderRole} style={header}>
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <View
      testID={options.testID}
      role="table"
      accessibilityLabel={caption}
      accessibilityState={{ busy: options.loading }}
      onLayout={(event) => {
        const { width } = event.nativeEvent.layout;
        if (width > 0) setAvailable(width);
      }}
      style={{
        direction,
        maxHeight: window.height,
        flexShrink: 1,
        backgroundColor: bg,
        experimental_backgroundImage: useGradient
          ? gradientPaint(tokens['ki-table-bg-image'], tokens['ki-table-fg'])
          : undefined,
        borderRadius: tokens['ki-table-radius'],
        borderColor: border,
        borderWidth: tokens['ki-table-border-width'],
      }}
    >
      {caption && (
        <Text
          accessibilityRole="header"
          style={{
            ...typography['title-2'],
            color: tokens['ki-table-fg'],
            padding,
          }}
        >
          {caption}
        </Text>
      )}
      <ScrollView horizontal directionalLockEnabled>
        <FlatList
          style={{ width: frameWidth }}
          role="rowgroup"
          data={items}
          stickyHeaderIndices={options.stickyHeader ? [0] : undefined}
          ListHeaderComponent={headings}
          keyExtractor={(item) => {
            const { row, dataKey } = item;
            if (dataKey && keyed.get(dataKey) === item) return `record:${dataKey}`;
            const held = identity.rows.get(row);
            if (held !== undefined) return `${held}:${String(item.occurrence)}`;
            const key = `row:${String(identity.next++)}`;
            identity.rows.set(row, key);
            return `${key}:${String(item.occurrence)}`;
          }}
          renderItem={({ item }) =>
            renderRow(
              item.row,
              false,
              item.dataKey && records.get(item.dataKey) === item ? item.dataKey : undefined,
            )
          }
          ListFooterComponent={
            <>
              {options.loading && (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{ flexDirection: 'row', direction }}
                >
                  {options.selectable && <View style={{ width: touch }} />}
                  {columns.map((_, index) => (
                    <View key={index} style={cell}>
                      <View
                        style={{
                          height: tokens['ki-table-skeleton-height'],
                          borderRadius: tokens['ki-table-skeleton-radius'],
                          backgroundColor: tokens['ki-table-skeleton'],
                        }}
                      />
                    </View>
                  ))}
                </View>
              )}
              {!!footer?.length && (
                <View role="rowgroup">
                  {footer.map((item, index) => (
                    <View key={index}>{renderRow(item, true)}</View>
                  ))}
                </View>
              )}
            </>
          }
        />
      </ScrollView>
    </View>
  );
}
