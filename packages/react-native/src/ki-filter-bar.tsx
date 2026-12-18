import '#kimen-glyph/chevron-down';
import '#kimen-glyph/search';
import {
  isSelected,
  normalizeFilterState,
  readFilters,
  readOptions,
} from '#kimen-shared/ki-filter-bar-state';
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { useAnnouncement } from './activity.js';
import { ChoiceRow } from './choice-row.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { formInk } from './form-contrast.js';
import type { AppliedFilter } from './filter-applied.js';
import { resolveKiFilterBarProps } from './generated/ki-filter-bar.js';
import type { KiFilterBarProps, KiFilterState, KiFilterValue } from './generated/ki-filter-bar.js';
import { focusOverlayField } from './overlay-focus.js';
import { PickerModal } from './picker-modal.js';
import { usePickerPresentation } from './picker-presentation.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';
import { singleLineInput } from './single-line-input.js';

export type {
  KiFilterBarProps,
  KiFilterState,
  KiFilterValue,
  KiFilterDefinition,
  KiFilterOption,
} from './generated/ki-filter-bar.js';

interface RangeProps {
  label: string;
  value: string;
  ranges: ReturnType<typeof readOptions>;
  onChange: (detail: { value: string }) => void;
}

const SEGMENT_LIMIT = 5;
const Applied = lazy(async () => ({
  default: (await import('./filter-applied.js')).FilterApplied,
}));
const SegmentedRange = lazy(async () => {
  const [{ KiSegmentedControl }, { KiSegment }] = await Promise.all([
    import('./ki-segmented-control.js'),
    import('./ki-segment.js'),
  ]);
  return {
    default: function SegmentedRange({ label, value, ranges, onChange }: RangeProps) {
      return (
        <KiSegmentedControl label={label} value={value} onKiChange={onChange} size="sm">
          {ranges.map((range) => (
            <KiSegment key={range.value} value={range.value}>
              {range.label}
            </KiSegment>
          ))}
        </KiSegmentedControl>
      );
    },
  };
});

interface QuickProps {
  filter: ReturnType<typeof readFilters>[number];
  selected: KiFilterValue[string] | undefined;
  onToggle: (value: string, selected: boolean) => void;
}

const QuickChips = lazy(async () => {
  const [{ KiChip }, { KiChipGroup }] = await Promise.all([
    import('./ki-chip.js'),
    import('./ki-chip-group.js'),
  ]);
  return {
    default: function QuickChips({ filter, selected, onToggle }: QuickProps) {
      return (
        <KiChipGroup label={filter.label} type="filter">
          {filter.options.map(({ value, label }) => (
            <KiChip
              key={value}
              value={value}
              size="sm"
              selected={isSelected(selected, value)}
              onKiChange={(detail) => {
                onToggle(value, detail.selected);
              }}
            >
              {label}
            </KiChip>
          ))}
        </KiChipGroup>
      );
    },
  };
});

export function KiFilterBar(props: KiFilterBarProps): ReactElement {
  const options = resolveKiFilterBarProps(props);
  const text = useLocalizer('ki-filter-bar');
  const { tokens, typography, direction } = useComponentTheme('ki-filter-bar');
  const [picked, setPicked] = useState<{ source: string | undefined; value: KiFilterValue }>();
  const [menuKey, setMenuKey] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const search = useRef<ComponentRef<typeof TextInput>>(null);
  const returnKey = useRef<string>(null);
  const buttons = useRef(new Map<string, ComponentRef<typeof View>>());
  const pending = useRef<KiFilterState>(null);
  const appliedActions = useRef(new Map<string, ComponentRef<typeof View>>());
  const removed = useRef<{ key: string; index: number }>(null);
  const menus = readFilters(options.filters ?? options.filtersJson);
  const ranges = readOptions(options.timeRanges ?? options.timeRangesJson);
  const state = normalizeFilterState(
    options.value ??
      (picked?.source === options.valueJson ? picked?.value : undefined) ??
      options.valueJson,
    menus,
    ranges,
  );
  const largeRangeList = ranges.length > SEGMENT_LIMIT;
  const menu =
    menuKey === 'timeRange' && largeRangeList
      ? {
          key: 'timeRange',
          label: text('timeRangeLabel', options.timeRangeLabel),
          options: ranges,
          multiple: false,
        }
      : menus.find(({ key }) => key === menuKey);
  const presentation = usePickerPresentation(menu?.key);
  const count = options.results;
  const results =
    typeof count === 'number' && Number.isFinite(count) && count >= 0
      ? text('resultsLabel', options.resultsLabel).replaceAll('{count}', String(Math.floor(count)))
      : undefined;
  useAnnouncement(results);

  useLayoutEffect(() => {
    if (!pending.current) return;
    const value = pending.current;
    pending.current = null;
    options.onKiFilterChange?.({ value });
  });

  useLayoutEffect(() => {
    if (menuKey !== undefined && menu === undefined) setMenuKey(undefined);
  }, [menu, menuKey]);

  function write(next: KiFilterValue) {
    const changed = normalizeFilterState(next, menus, ranges);
    if (JSON.stringify(changed) === JSON.stringify(state)) return;
    pending.current = changed;
    setPicked({ source: options.valueJson, value: changed });
  }

  function current(key: string) {
    return Object.hasOwn(state, key) ? state[key] : undefined;
  }

  const applied: AppliedFilter[] = (options.quick ? [] : menus).flatMap(
    ({ key, label, options: values }) =>
      values
        .filter(({ value }) => isSelected(current(key), value))
        .map((item) => ({
          key,
          value: item.value,
          label: `${label}: ${item.label}`,
        })),
  );
  if (state.search && !options.quick)
    applied.unshift({ key: 'search', label: state.search, value: state.search });
  const selectedRange = ranges.find(({ value }) => value === state.timeRange);
  if (selectedRange && selectedRange !== ranges[0])
    applied.push({ key: 'timeRange', ...selectedRange });
  const target = tokens['ki-control-size-touch'];

  useLayoutEffect(() => {
    const request = removed.current;
    if (!request) return;
    const keys = applied.map(({ key, value }) => JSON.stringify([key, value]));
    if (keys.includes(request.key)) return;
    removed.current = null;
    const successor = keys[request.index] ?? keys[request.index - 1];
    const target = successor === undefined ? undefined : appliedActions.current.get(successor);
    focusOverlayField(target ?? search.current);
  });

  function remove({ key, value }: AppliedFilter, focused: boolean) {
    if (menu && !presentation.active()) return;
    if (focused) {
      removed.current = {
        key: JSON.stringify([key, value]),
        index: applied.findIndex((item) => item.key === key && item.value === value),
      };
    }
    const selected = current(key);
    write({
      ...state,
      [key]: typeof selected === 'string' ? '' : (selected?.filter((item) => item !== value) ?? []),
    });
  }

  function dismiss() {
    if (!presentation.active()) return;
    presentation.retire();
    setMenuKey(undefined);
  }

  function activate(key: string) {
    if (!buttons.current.has(key)) return;
    returnKey.current = key;
    setMenuKey(key);
  }

  function button(
    key: string,
    label: string,
    onActivate: () => void,
    end?: ReactNode,
    accessibleLabel = label,
  ) {
    return (
      <Pressable
        key={key}
        ref={(node) => {
          if (node) buttons.current.set(key, node);
          else buttons.current.delete(key);
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibleLabel}
        accessibilityState={end ? { expanded: menuKey === key } : undefined}
        onFocus={() => {
          setFocused(key);
        }}
        onBlur={() => {
          setFocused(undefined);
        }}
        onPress={onActivate}
        onAccessibilityTap={onActivate}
        style={({ pressed }) => ({
          alignSelf: 'flex-start',
          flexShrink: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: target,
          minWidth: target,
          paddingStart: tokens['ki-layout-spacing-sm'],
          paddingEnd: tokens['ki-layout-spacing-sm'],
          gap: tokens['ki-filter-bar-gap'],
          borderWidth: tokens['ki-control-border-width'],
          borderRadius: tokens['ki-control-radius-item'],
          borderColor: tokens['ki-outline-control'],
          backgroundColor: pressed ? tokens['ki-surface-s2'] : undefined,
          outlineColor: focused === key ? tokens['ki-focus-ring-color'] : undefined,
          outlineWidth: focused === key ? tokens['ki-focus-ring-width'] : undefined,
          outlineOffset: focused === key ? tokens['ki-focus-ring-offset'] : undefined,
        })}
      >
        <Text style={{ ...typography['body-1'], flexShrink: 1, color: tokens['ki-filter-bar-fg'] }}>
          {label}
        </Text>
        {end}
      </Pressable>
    );
  }

  function icon(name: string) {
    return (
      <DecorativeGlyph
        name={name}
        size={tokens['ki-glyph-size-sm']}
        ink={tokens['ki-filter-bar-fg']}
        strokeWidth={tokens['ki-control-border-width']}
      />
    );
  }

  return (
    <View
      testID={options.testID}
      role="region"
      accessibilityLabel={text('label', options.label)}
      style={{
        direction,
        backgroundColor: tokens['ki-filter-bar-bg'],
        paddingStart: tokens['ki-filter-bar-padding-inline'],
        paddingEnd: tokens['ki-filter-bar-padding-inline'],
        paddingTop: tokens['ki-filter-bar-padding-block'],
        paddingBottom: tokens['ki-filter-bar-padding-block'],
        borderRadius: tokens['ki-filter-bar-radius'],
        gap: tokens['ki-filter-bar-gap'],
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: tokens['ki-filter-bar-gap'],
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flexGrow: 1,
            gap: tokens['ki-filter-bar-gap'],
          }}
        >
          {icon('search')}
          <TextInput
            ref={search}
            role="searchbox"
            accessibilityLabel={text('searchLabel', options.searchLabel)}
            placeholder={text('searchLabel', options.searchLabel)}
            value={state.search}
            onFocus={() => {
              setFocused('search');
            }}
            onBlur={() => {
              setFocused(undefined);
            }}
            onChangeText={(value) => {
              write({ ...state, search: value });
            }}
            style={{
              ...typography['body-1'],
              minWidth: target,
              minHeight: target,
              flexGrow: 1,
              flexShrink: 1,
              color: tokens['ki-filter-bar-fg'],
              outlineColor: focused === 'search' ? tokens['ki-focus-ring-color'] : undefined,
              outlineWidth: focused === 'search' ? tokens['ki-focus-ring-width'] : undefined,
              outlineOffset: focused === 'search' ? tokens['ki-focus-ring-offset'] : undefined,
              ...singleLineInput(),
            }}
          />
        </View>
        {menus.map((filter) =>
          options.quick ? (
            <Suspense key={filter.key} fallback={null}>
              <QuickChips
                filter={filter}
                selected={current(filter.key)}
                onToggle={(value, selected) => {
                  const previous = current(filter.key);
                  const items = typeof previous === 'string' ? [previous] : (previous ?? []);
                  write({
                    ...state,
                    [filter.key]: filter.multiple
                      ? selected
                        ? [...items, value]
                        : items.filter((item) => item !== value)
                      : selected
                        ? value
                        : '',
                  });
                }}
              />
            </Suspense>
          ) : (
            button(
              filter.key,
              filter.label,
              () => {
                activate(filter.key);
              },
              icon('chevron-down'),
            )
          ),
        )}
        {largeRangeList &&
          button(
            'timeRange',
            selectedRange?.label ?? text('timeRangeLabel', options.timeRangeLabel),
            () => {
              activate('timeRange');
            },
            icon('chevron-down'),
            text('timeRangeLabel', options.timeRangeLabel),
          )}
        {!largeRangeList && ranges.length > 0 && (
          <Suspense fallback={null}>
            <SegmentedRange
              label={text('timeRangeLabel', options.timeRangeLabel)}
              value={state.timeRange}
              ranges={ranges}
              onChange={({ value }) => {
                write({ ...state, timeRange: value });
              }}
            />
          </Suspense>
        )}
        {options.actions && <View style={{ marginStart: 'auto' }}>{options.actions}</View>}
      </View>
      {applied.length > 0 && (
        <View
          style={{
            borderTopColor: formInk(
              tokens,
              tokens['ki-filter-bar-divider-color'],
              tokens['ki-filter-bar-bg'],
            ),
            borderTopWidth: tokens['ki-control-border-width'],
            paddingTop: tokens['ki-filter-bar-gap'],
            gap: tokens['ki-filter-bar-gap'],
          }}
        >
          <Suspense fallback={null}>
            <Applied
              applied={applied}
              label={text('appliedLabel', options.appliedLabel)}
              removeLabel={text('removeLabel', options.removeLabel)}
              actions={appliedActions.current}
              onRemove={remove}
            />
          </Suspense>
          {button('clear', text('clearLabel', options.clearLabel), () => {
            focusOverlayField(search.current);
            write({});
          })}
        </View>
      )}
      {results !== undefined && (
        <Text role="status" style={{ ...typography['body-1'], color: tokens['ki-filter-bar-fg'] }}>
          {results}
        </Text>
      )}
      <PickerModal
        open={menu !== undefined}
        label={menu?.label ?? text('label', options.label)}
        closeLabel={text('closeLabel', options.closeLabel)}
        restoreFocus={() => {
          if (returnKey.current !== null) focusOverlayField(buttons.current.get(returnKey.current));
        }}
        onClose={dismiss}
      >
        {menu?.options.map(({ value, label }) => {
          const selected = isSelected(current(menu.key), value);
          return (
            <ChoiceRow
              key={value}
              label={label}
              selected={selected}
              onActivate={() => {
                if (!presentation.active()) return;
                if (!menu.multiple) dismiss();
                const previous = current(menu.key);
                const items = typeof previous === 'string' ? [previous] : (previous ?? []);
                write({
                  ...state,
                  [menu.key]: menu.multiple
                    ? selected
                      ? items.filter((item) => item !== value)
                      : [...items, value]
                    : value,
                });
              }}
            />
          );
        })}
      </PickerModal>
    </View>
  );
}
