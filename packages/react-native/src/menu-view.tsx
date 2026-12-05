import { ActionFocusOrder, useDirectionalFocus } from './directional-focus.js';
import { rovingFocusIndex } from '#kimen-shared/roving-focus';
import { menuItemMatches, menuNavigationIndex } from '#kimen-shared/ki-menu-selection';
import type { NavigationIntent } from '#kimen-shared/keyboard-intent';
import { typeaheadIndex } from '#kimen-shared/typeahead';
import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { AccessibilityInfo, Text, TextInput, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { feedbackText } from './feedback-announcement.js';
import type { KiMenuProps } from './generated/ki-menu.js';
import { resolveKiMenuProps } from './generated/ki-menu.js';
import type { KiMenuGroupProps } from './generated/ki-menu-group.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { KiMenuGroup } from './ki-menu-group.js';
import { KiMenuItem } from './ki-menu-item.js';
import type { MenuRowState, RegisterMenuRow } from './menu-row-owner.js';
import { MenuRowOwner } from './menu-row-owner.js';
import { focusOverlayField } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { MenuEntry, MenuGroupedContent, MenuRow } from './menu-selection.js';
import { MenuSurface } from './menu-surface.js';
import type { MenuSurfaceProps } from './menu-surface.js';
import { OverlayContent } from './overlay-content.js';
import { useOverlayValue } from './overlay-value.js';
import { useComponentTheme } from './theme-context.js';

function menuContent(
  children: ReactNode,
  query: string,
  render?: {
    entry: Ref<OverlayFocusTarget>;
    rows: ReadonlyMap<number, MenuRowState>;
    focusOrder: ReturnType<typeof useDirectionalFocus>;
  },
  register?: RegisterMenuRow,
) {
  const entries: { label: string; disabled?: boolean }[] = [];
  const matching = new Set<number>();
  const filtering = Boolean(query.trim());
  let index = 0;
  let groups = 0;
  function adjacent(current: number, intent: 'previous' | 'next') {
    const index = rovingFocusIndex(entries, current, intent, {
      wrap: true,
      isFocusable: ({ disabled, label }) => !disabled && menuItemMatches(label, query),
    });
    return index === current || index === null
      ? undefined
      : render?.focusOrder.targets.get(String(index));
  }

  function visit(content: ReactNode, parentGroup: number, first?: number): ReactNode {
    return Children.map(content, (node) => {
      if (isValidElement<KiMenuItemProps>(node) && node.type === KiMenuItem) {
        const current = index++;
        if (first === undefined) {
          const label = feedbackText(node.props.children);
          entries.push({ label, disabled: node.props.disabled ?? false });
          if (menuItemMatches(label, query)) matching.add(current);
          return register ? (
            <MenuRowOwner
              item={node.props}
              group={parentGroup}
              position={current}
              register={register}
            />
          ) : null;
        }
        const row = render?.rows.get(current);
        const binding = row && {
          checked: row.checked,
          select: (checked: boolean) => {
            if (row.type !== 'radio') row.setChecked(checked);
            else
              for (const option of render?.rows.values() ?? []) {
                if (option.type === 'radio' && option.group === row.group)
                  option.setChecked(option === row);
              }
          },
        };
        return (
          <View
            style={matching.has(current) ? undefined : { display: 'none' }}
            accessibilityElementsHidden={!matching.has(current)}
            importantForAccessibility={matching.has(current) ? 'auto' : 'no-hide-descendants'}
          >
            <MenuEntry.Provider value={first === current ? render?.entry : undefined}>
              <ActionFocusOrder.Provider
                value={
                  render && matching.has(current)
                    ? {
                        key: String(current),
                        record: render.focusOrder.record,
                        navigation: {
                          nextFocusUp: adjacent(current, 'previous'),
                          nextFocusDown: adjacent(current, 'next'),
                        },
                      }
                    : null
                }
              >
                <MenuRow.Provider value={binding ?? null}>{node}</MenuRow.Provider>
              </ActionFocusOrder.Provider>
            </MenuEntry.Provider>
          </View>
        );
      }
      if (
        isValidElement<KiMenuGroupProps>(node) &&
        (node.type === KiMenuGroup || node.type === Fragment)
      ) {
        const before = index;
        const nested = visit(
          node.props.children,
          node.type === KiMenuGroup ? ++groups : parentGroup,
          first,
        );
        if (first === undefined) return <>{nested}</>;
        const visible = !filtering || [...matching].some((item) => item >= before && item < index);
        if (node.type === Fragment) return cloneElement(node, undefined, nested);
        return (
          <View
            style={visible ? undefined : { display: 'none' }}
            accessibilityElementsHidden={!visible}
            importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
          >
            <MenuGroupedContent.Provider value={nested}>{node}</MenuGroupedContent.Provider>
          </View>
        );
      }
      return first !== undefined && !filtering ? node : null;
    });
  }

  const owners = visit(children, 0);
  const intent: NavigationIntent = 'first';
  const edge = menuNavigationIndex(intent, -1, entries.length);
  const first = typeaheadIndex(
    entries,
    '',
    edge - 1,
    (item) => !item.disabled && menuItemMatches(item.label, query),
  );
  index = 0;
  groups = 0;
  return {
    nodes: render ? visit(children, 0, first) : null,
    count: matching.size,
    owners,
    first,
  };
}

export function MenuView(props: KiMenuProps) {
  return useMenuView(resolveKiMenuProps(props));
}

export function useMenuView(
  resolved: ReturnType<typeof resolveKiMenuProps>,
  Trigger?: MenuSurfaceProps['Trigger'],
  anchorName?: string,
) {
  const {
    anchor,
    accessibilityLabel,
    children,
    clearLabel,
    closeLabel,
    filterLabel,
    filterResultsLabel,
    header,
    label,
    onKiSelect,
    open: requested,
    placement,
    portal,
    provided,
  } = resolved;
  const { tokens } = useComponentTheme('ki-menu');
  const [open, setOpen] = useOverlayValue(requested, provided.open);
  const [query, setQuery] = useState('');
  const [filterFocused, setFilterFocused] = useState(false);
  const [rows, setRows] = useState<ReadonlyMap<number, MenuRowState>>(() => new Map());
  const register = useCallback<RegisterMenuRow>((position, row) => {
    setRows((previous) => new Map(previous).set(position, row));
    return () => {
      setRows((previous) => {
        if (previous.get(position) !== row) return previous;
        const next = new Map(previous);
        next.delete(position);
        return next;
      });
    };
  }, []);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const focusOrder = useDirectionalFocus();
  const actions = menuContent(children, query, undefined, register);
  const ink = tokens['ki-menu-fg'];
  const text = {
    color: ink,
    fontSize: tokens['ki-menu-font-size'],
    fontFamily: tokens['ki-menu-font-family'],
  };

  function updateOpen(value: boolean) {
    setOpen(value);
    if (!value) setQuery('');
  }

  useLayoutEffect(() => {
    if (!open) {
      setQuery('');
      setFilterFocused(false);
    }
  }, [open]);

  function updateQuery(value: string) {
    setQuery(value);
    const count = menuContent(children, value).count;
    AccessibilityInfo.announceForAccessibility(
      filterResultsLabel.replaceAll('{count}', String(count)),
    );
  }

  function focusFilter() {
    focusOverlayField(inputRef.current);
  }

  return (
    <>
      {actions.owners}
      <MenuSurface
        label={label?.trim() ? label : (accessibilityLabel ?? anchorName)}
        Trigger={Trigger}
        open={open}
        setOpen={updateOpen}
        anchor={anchor}
        placement={placement}
        portal={portal}
        closeLabel={closeLabel}
        initialFocus={filterLabel ? focusFilter : undefined}
        firstAction={!filterLabel && actions.first !== -1}
        onSelect={onKiSelect}
        header={(closing) => (
          <>
            <OverlayContent style={text}>{header}</OverlayContent>
            {!!filterLabel && (
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: tokens['ki-menu-gap'] }}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: tokens['ki-menu-item-radius'],
                    outlineColor: filterFocused ? tokens['ki-menu-focus-color'] : undefined,
                    outlineWidth: filterFocused ? tokens['ki-menu-focus-width'] : undefined,
                    outlineOffset: filterFocused ? tokens['ki-focus-ring-offset'] : undefined,
                  }}
                >
                  <TextInput
                    ref={inputRef}
                    nextFocusDown={focusOrder.targets.get(String(actions.first))}
                    accessibilityLabel={filterLabel}
                    value={query}
                    onChangeText={(value) => {
                      if (!closing.current) updateQuery(value);
                    }}
                    onFocus={() => {
                      if (!closing.current) setFilterFocused(true);
                    }}
                    onBlur={() => {
                      if (!closing.current) setFilterFocused(false);
                    }}
                    style={{
                      ...text,
                      minHeight: tokens['ki-layout-touch-target'],
                      paddingHorizontal: tokens['ki-menu-inline-padding'],
                      borderColor: tokens['ki-outline-control'],
                      borderWidth: tokens['ki-menu-border-width'],
                      borderRadius: tokens['ki-menu-item-radius'],
                    }}
                  />
                </View>
                {!!query && (
                  <CompositeAction
                    label={clearLabel}
                    paint={{ fill: tokens['ki-menu-bg'], ink }}
                    onActivate={() => {
                      updateQuery('');
                      focusFilter();
                    }}
                  >
                    {(color) => <Text style={{ ...text, color }}>{clearLabel}</Text>}
                  </CompositeAction>
                )}
              </View>
            )}
          </>
        )}
      >
        {(entry) => (
          <OverlayContent style={text}>
            {menuContent(children, query, { entry, rows, focusOrder }).nodes}
          </OverlayContent>
        )}
      </MenuSurface>
    </>
  );
}
