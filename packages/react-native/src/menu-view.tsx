import '#kimen-glyph/search';
import { DecorativeGlyph } from './decorative-glyph.js';
import { ActionFocusOrder, useDirectionalFocus } from './directional-focus.js';
import { rovingFocusIndex } from '#kimen-shared/roving-focus';
import { menuItemMatches } from '#kimen-shared/ki-menu-selection';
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
import type { ComponentRef, ComponentType, ReactNode, Ref } from 'react';
import { AccessibilityInfo, Text, TextInput, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { feedbackText } from './feedback-announcement.js';
import { canonicalGenUiViews } from './genui-registry.js';
import type { resolveKiMenuProps } from './generated/ki-menu.js';
import type { KiMenuGroupProps } from './generated/ki-menu-group.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import type { MenuRowState, RegisterMenuRow } from './menu-row-owner.js';
import { MenuRowOwner } from './menu-row-owner.js';
import { focusOverlayField } from './overlay-focus.js';
import { fullUsableExtent } from './overlay-insets.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { MenuEntry, MenuGroupedContent, MenuRow } from './menu-selection.js';
import { MenuSurface } from './menu-surface.js';
import type { MenuSurfaceProps } from './menu-surface.js';
import { OverlayContent } from './overlay-content.js';
import { useOverlayValue } from './overlay-value.js';
import { useLocalizer } from './locale-text.js';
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
  const eligible: boolean[] = [];
  const matching = new Set<number>();
  const filtering = Boolean(query.trim());
  let index = 0;
  let groups = 0;
  function adjacent(current: number, intent: 'previous' | 'next') {
    const index = rovingFocusIndex(eligible, current, intent, {
      wrap: true,
      isFocusable: (row) => row,
    });
    return index === current || index === null
      ? undefined
      : render?.focusOrder.targets.get(String(index));
  }

  function visit(content: ReactNode, parentGroup: number, first?: number): ReactNode {
    return Children.map(content, (node) => {
      const tag =
        isValidElement(node) && typeof node.type === 'function'
          ? canonicalGenUiViews.get(node.type as ComponentType<never>)
          : undefined;
      if (isValidElement<KiMenuItemProps>(node) && tag === 'ki-menu-item') {
        const current = index++;
        if (first === undefined) {
          const label = feedbackText(node.props.children);
          const matches = menuItemMatches(label, query);
          eligible.push(matches && !node.props.disabled);
          if (matches) matching.add(current);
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
        (tag === 'ki-menu-group' || node.type === Fragment)
      ) {
        const before = index;
        const nested = visit(
          node.props.children,
          tag === 'ki-menu-group' ? ++groups : parentGroup,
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
  const first = eligible.indexOf(true);
  index = 0;
  groups = 0;
  return {
    nodes: render ? visit(children, 0, first) : null,
    count: matching.size,
    owners,
    first,
  };
}

export function useMenuView(
  resolved: ReturnType<typeof resolveKiMenuProps>,
  Trigger?: MenuSurfaceProps['Trigger'],
  triggerName?: string,
) {
  const {
    anchor,
    accessibilityLabel,
    children,
    clearLabel: authoredClearLabel,
    closeLabel: authoredCloseLabel,
    filterLabel,
    filterResultsLabel: authoredFilterResultsLabel,
    header,
    label,
    onKiSelect,
    open: requested,
    placement,
    portal,
    provided,
  } = resolved;
  const { tokens } = useComponentTheme('ki-menu');
  const localized = useLocalizer('ki-menu');
  const clearLabel = localized('clearLabel', authoredClearLabel);
  const closeLabel = localized('closeLabel', authoredCloseLabel);
  const filterResultsLabel = localized('filterResultsLabel', authoredFilterResultsLabel);
  const [open, setOpen] = useOverlayValue(requested, provided.open);
  const [query, setQuery] = useState('');
  const [filterFocused, setFilterFocused] = useState(false);
  const [clearFocused, setClearFocused] = useState(false);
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
  const supportingInk = tokens['ki-menu-meta-fg'];
  const rowFocused = filterFocused || (clearFocused && Boolean(query));
  const ringSpace = tokens['ki-menu-focus-width'] + tokens['ki-focus-ring-offset'];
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
      setClearFocused(false);
    }
  }, [open]);

  function updateQuery(value: string) {
    setQuery(value);
    if (!value) setClearFocused(false);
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
        testID={resolved.testID}
        label={label?.trim() ? label : accessibilityLabel}
        Trigger={Trigger}
        triggerName={triggerName}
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
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: tokens['ki-menu-gap'],
                  margin: ringSpace,
                  paddingHorizontal: tokens['ki-menu-inline-padding'],
                  borderRadius: tokens['ki-menu-item-radius'],
                  borderColor: tokens['ki-outline-control'],
                  borderWidth: tokens['ki-menu-border-width'],
                  outlineColor: rowFocused ? tokens['ki-menu-focus-color'] : undefined,
                  outlineWidth: rowFocused ? tokens['ki-menu-focus-width'] : undefined,
                  outlineOffset: rowFocused ? tokens['ki-focus-ring-offset'] : undefined,
                  boxShadow: rowFocused ? [...tokens['ki-focus-primary']] : undefined,
                }}
              >
                <DecorativeGlyph
                  name="search"
                  size={tokens['ki-menu-filter-icon-size']}
                  ink={supportingInk}
                  strokeWidth={tokens['ki-glyph-stroke-width']}
                />
                <TextInput
                  ref={inputRef}
                  nextFocusDown={focusOrder.targets.get(String(actions.first))}
                  accessibilityLabel={filterLabel}
                  placeholder={filterLabel}
                  placeholderTextColor={supportingInk}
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
                    minWidth: tokens['ki-layout-touch-target'],
                    flex: 1,
                    paddingHorizontal: tokens['ki-menu-item-padding'],
                  }}
                />
                {!!query && (
                  <CompositeAction
                    label={clearLabel}
                    onFocus={() => {
                      setClearFocused(true);
                    }}
                    onBlur={() => {
                      setClearFocused(false);
                    }}
                    paint={{ fill: tokens['ki-menu-bg'], ink }}
                    style={{ maxWidth: fullUsableExtent }}
                    onActivate={() => {
                      updateQuery('');
                      focusFilter();
                    }}
                  >
                    {(color) => <Text style={{ ...text, color, flexShrink: 1 }}>{clearLabel}</Text>}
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
