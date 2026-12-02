import { use } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { resolveKiTabPanelProps } from './generated/ki-tab-panel.js';
import type { KiTabPanelProps } from './generated/ki-tab-panel.js';
import { TabPanelContext } from './tab-context.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTabPanelProps } from './generated/ki-tab-panel.js';

export function KiTabPanel(props: KiTabPanelProps): ReactElement {
  const { children } = resolveKiTabPanelProps(props);
  const panel = use(TabPanelContext);
  const { tokens, direction } = useComponentTheme('ki-tab-panel');
  const visible = panel?.visible ?? true;
  return (
    <View
      role="tabpanel"
      accessibilityLabel={panel?.label}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={{
        direction,
        display: visible ? 'flex' : 'none',
        backgroundColor: tokens['ki-tab-panel-bg'],
        paddingBlock: tokens['ki-tab-panel-padding-block'],
        paddingInline: tokens['ki-tab-panel-padding-inline'],
      }}
    >
      <TabPanelContext.Provider value={null}>
        {typeof children === 'string' || typeof children === 'number' ? (
          <Text style={{ color: tokens['ki-tab-panel-fg'] }}>{children}</Text>
        ) : (
          children
        )}
      </TabPanelContext.Provider>
    </View>
  );
}
