import { resolveIconLayout } from '#kimen-shared/tabs-presentation';
import { buildPairing, resolveTabSelectionState } from '#kimen-shared/tabs-selection';
import { findFocusableIndex, rovingFocusIndex } from '#kimen-shared/roving-focus';
import { Children, isValidElement, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { directions, useDirectionalFocus } from './directional-focus.js';
import { resolveKiTabPanelProps } from './generated/ki-tab-panel.js';
import { resolveKiTabProps } from './generated/ki-tab.js';
import { resolveKiTabsProps } from './generated/ki-tabs.js';
import type { KiTabsProps } from './generated/ki-tabs.js';
import { KiTabPanel } from './ki-tab-panel.js';
import type { KiTabPanelProps } from './ki-tab-panel.js';
import { KiTab } from './ki-tab.js';
import type { KiTabProps } from './ki-tab.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { TabPanelContext, TabPresentationContext } from './tab-context.js';
import { tabName } from './tab-name.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTabsProps } from './generated/ki-tabs.js';

const panelFocusKey = 'active-panel';

function isTab(child: ReactNode): child is ReactElement<KiTabProps> {
  return isValidElement(child) && child.type === KiTab;
}

function isPanel(child: ReactNode): child is ReactElement<KiTabPanelProps> {
  return isValidElement(child) && child.type === KiTabPanel;
}

export function KiTabs(props: KiTabsProps): ReactElement {
  const {
    children,
    iconLayout,
    label,
    onKiChange,
    provided,
    size: requestedSize,
    value,
    variant,
    testID,
  } = resolveKiTabsProps(props);
  const { direction, tokens } = useComponentTheme('ki-tabs', 'ki-tab', 'ki-tab-panel');
  const [selection, setSelection] = useState({
    propValue: undefined as string | undefined,
    value: '',
    pendingValue: '',
    key: null as string | null,
  });
  const activation = useRef<string | undefined>(undefined);
  const committed = useRef<string | undefined>(undefined);
  const { targets, record } = useDirectionalFocus();
  const panelFocusRef = useCallback(
    (target: OverlayFocusTarget | null) => {
      record(panelFocusKey, target);
    },
    [record],
  );
  const authoredValue = provided.value ? value : undefined;
  const hostChanged = selection.propValue !== authoredValue;
  const items = Children.toArray(children);
  const seen = new Set<string>();
  const tabs = items.filter(isTab).map((node) => {
    const tab = resolveKiTabProps(node.props);
    const { label, unlabeledIcon } = tabName(tab);
    const duplicate = unlabeledIcon || seen.has(tab.value);
    if (!unlabeledIcon) seen.add(tab.value);
    return { node, label, duplicate, value: tab.value, disabled: tab.disabled };
  });
  const panels = items.filter(isPanel).map((node) => ({
    node,
    value: resolveKiTabPanelProps(node.props).value,
  }));
  const owned = buildPairing(tabs, panels);
  const previousIndex =
    selection.key === null ? undefined : tabs.findIndex(({ node }) => node.key === selection.key);
  const resolved = resolveTabSelectionState(
    tabs,
    {
      ...selection,
      pendingValue: hostChanged && authoredValue === undefined ? '' : selection.pendingValue,
      previousIndex,
    },
    hostChanged && authoredValue !== undefined ? value : undefined,
  );
  const current = resolved.index === null ? undefined : tabs[resolved.index];
  const pairing = current && owned.find((pair) => pair.value === current.value);
  const currentValue = current?.value ?? '';
  const currentKey = current?.node.key?.includes('$') ? current.node.key : null;
  if (
    hostChanged ||
    selection.value !== currentValue ||
    selection.pendingValue !== resolved.pendingValue ||
    selection.key !== currentKey
  ) {
    setSelection({
      propValue: authoredValue,
      value: currentValue,
      pendingValue: resolved.pendingValue,
      key: currentKey,
    });
  }
  useLayoutEffect(() => {
    const requested = activation.current;
    activation.current = undefined;
    const previous = committed.current;
    committed.current = currentValue;
    if (requested === currentValue && previous !== currentValue) {
      onKiChange?.({ value: currentValue });
    }
  });

  const resolvedVariant = variant === 'secondary' ? 'secondary' : 'primary';
  const layout = resolveIconLayout(resolvedVariant, iconLayout);
  const size =
    requestedSize === 'xs' ||
    requestedSize === 'sm' ||
    requestedSize === 'lg' ||
    requestedSize === 'xl'
      ? requestedSize
      : 'md';
  const tabGap = size === 'md' ? tokens['ki-tabs-gap'] : tokens[`ki-tabs-${size}-gap`];

  return (
    <View testID={testID} style={{ direction }}>
      <View
        role="tablist"
        accessibilityLabel={label}
        style={{
          direction,
          borderBottomColor: tokens['ki-tabs-divider-color'],
          borderBottomWidth: tokens['ki-tabs-divider-width'],
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ direction, flexDirection: 'row', gap: tabGap }}
        >
          {tabs.map((tab, index) => {
            const isFocusable = (item: (typeof tabs)[number]) => !item.disabled && !item.duplicate;
            const focusable = findFocusableIndex(tabs, index, 1, isFocusable) === index;
            const adjacent = (intent: 'previous' | 'next') => {
              const next = rovingFocusIndex(tabs, index, intent, { isFocusable, wrap: true });
              const key = next === null ? null : tabs[next]?.node.key;
              return key && key !== tab.node.key ? targets.get(key) : undefined;
            };
            return (
              <TabPresentationContext.Provider
                key={tab.node.key}
                value={{
                  label: tab.label,
                  variant: resolvedVariant,
                  size,
                  iconLayout: layout,
                  focusable,
                  targetKey: String(tab.node.key),
                  recordTarget: record,
                  navigation: {
                    ...directions(
                      adjacent('previous'),
                      adjacent('next'),
                      direction === 'rtl',
                      false,
                    ),
                    nextFocusForward:
                      tab === current && pairing ? targets.get(panelFocusKey) : undefined,
                  },
                  selected: tab === current,
                  onActivate: () => {
                    if (!focusable) return;
                    const requested = activation.current;
                    const latest = requested ?? currentValue;
                    if (tab.value === latest && (requested !== undefined || !resolved.pendingValue))
                      return;
                    activation.current = tab.value;
                    setSelection({
                      propValue: authoredValue,
                      value: tab.value,
                      pendingValue: '',
                      key: tab.node.key,
                    });
                  },
                }}
              >
                {tab.node}
              </TabPresentationContext.Provider>
            );
          })}
        </ScrollView>
      </View>
      {panels.map(({ node }, index) => (
        <TabPanelContext.Provider
          key={node.key}
          value={{
            label: current?.label ?? '',
            visible: pairing?.panelIndex === index,
            focusRef: panelFocusRef,
          }}
        >
          {node}
        </TabPanelContext.Provider>
      ))}
    </View>
  );
}
