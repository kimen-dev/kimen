import { resolveIconLayout } from '#kimen-shared/tabs-presentation';
import { buildPairing, resolveTabSelectionState } from '#kimen-shared/tabs-selection';
import { findFocusableIndex } from '#kimen-shared/roving-focus';
import { Children, isValidElement, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { resolveKiTabPanelProps } from './generated/ki-tab-panel.js';
import { resolveKiTabProps } from './generated/ki-tab.js';
import { resolveKiTabsProps } from './generated/ki-tabs.js';
import type { KiTabsProps } from './generated/ki-tabs.js';
import { KiTabPanel } from './ki-tab-panel.js';
import type { KiTabPanelProps } from './ki-tab-panel.js';
import { KiTab } from './ki-tab.js';
import type { KiTabProps } from './ki-tab.js';
import { TabPanelContext, TabPresentationContext } from './tab-context.js';
import { textContent } from './text-content.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTabsProps } from './generated/ki-tabs.js';

function isTab(child: ReactNode): child is ReactElement<KiTabProps> {
  return isValidElement(child) && child.type === KiTab;
}

function isPanel(child: ReactNode): child is ReactElement<KiTabPanelProps> {
  return isValidElement(child) && child.type === KiTabPanel;
}

export function KiTabs(props: KiTabsProps): ReactElement {
  const { children, iconLayout, label, onKiChange, size, value, variant } =
    resolveKiTabsProps(props);
  const { direction, tokens } = useComponentTheme('ki-tabs', 'ki-tab', 'ki-tab-panel');
  const [selection, setSelection] = useState({
    propValue: undefined as string | undefined,
    value: '',
    pendingValue: '',
    key: null as string | null,
  });
  const items = Children.toArray(children);
  const seen = new Set<string>();
  const tabs = items.filter(isTab).map((node) => {
    const tab = resolveKiTabProps(node.props);
    const label = textContent(tab.children);
    const unlabelled = tab.icon != null && !label;
    const duplicate = unlabelled || seen.has(tab.value);
    if (!unlabelled) seen.add(tab.value);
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
    { ...selection, previousIndex },
    selection.propValue === value ? undefined : value,
  );
  const current = resolved.index === null ? undefined : tabs[resolved.index];
  const pairing = current && owned.find((pair) => pair.value === current.value);
  const currentValue = current?.value ?? '';
  const currentKey = current?.node.key?.includes('$') ? current.node.key : null;
  if (
    selection.propValue !== value ||
    selection.value !== currentValue ||
    selection.pendingValue !== resolved.pendingValue ||
    selection.key !== currentKey
  ) {
    setSelection({
      propValue: value,
      value: currentValue,
      pendingValue: resolved.pendingValue,
      key: currentKey,
    });
  }
  const resolvedVariant = variant === 'secondary' ? 'secondary' : 'primary';
  const layout = resolveIconLayout(resolvedVariant, iconLayout);
  const tabGap = size === 'md' ? tokens['ki-tabs-gap'] : tokens[`ki-tabs-${size}-gap`];

  return (
    <View style={{ direction }}>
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
            const focusable =
              findFocusableIndex(tabs, index, 1, (item) => !item.disabled && !item.duplicate) ===
              index;
            return (
              <TabPresentationContext.Provider
                key={tab.node.key}
                value={{
                  label: tab.label,
                  variant: resolvedVariant,
                  size,
                  iconLayout: layout,
                  focusable,
                  selected: tab === current,
                  onActivate: () => {
                    if (!focusable || tab === current) return;
                    setSelection({
                      propValue: value,
                      value: tab.value,
                      pendingValue: '',
                      key: tab.node.key,
                    });
                    if (tab.value !== currentValue) onKiChange?.({ value: tab.value });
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
          }}
        >
          {node}
        </TabPanelContext.Provider>
      ))}
    </View>
  );
}
