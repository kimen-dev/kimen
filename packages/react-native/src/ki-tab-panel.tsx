import { use } from 'react';
import type { ReactElement } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { countAuthoredControls } from './authored-interaction.js';
import { focusOutline } from './content-focus.js';
import { resolveKiTabPanelProps } from './generated/ki-tab-panel.js';
import type { KiTabPanelProps } from './generated/ki-tab-panel.js';
import { TabPanelContext } from './tab-context.js';
import { textSegments } from './text-segments.js';
import { NavigationName } from './navigation-accessibility.js';
import { useNativeFocus } from './native-focus.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTabPanelProps } from './generated/ki-tab-panel.js';

export function KiTabPanel(props: KiTabPanelProps): ReactElement {
  const { children, testID } = resolveKiTabPanelProps(props);
  const panel = use(TabPanelContext);
  const { tokens, direction } = useComponentTheme('ki-tab-panel');
  const visible = panel?.visible ?? true;
  const focusProxy = visible && Platform.OS === 'android' && countAuthoredControls(children) === 0;
  const { focused, focusEvents } = useNativeFocus(focusProxy);
  return (
    <View
      testID={testID}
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
      {visible &&
        panel?.label &&
        (focusProxy ? (
          <View
            ref={panel.focusRef}
            accessible
            focusable
            screenReaderFocusable
            collapsable={false}
            accessibilityLabel={panel.label}
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, focusOutline(tokens, focused)]}
            {...focusEvents}
          />
        ) : (
          <NavigationName role="heading" label={panel.label} />
        ))}
      <TabPanelContext.Provider value={null}>
        {textSegments(children, {
          color: tokens['ki-tab-panel-fg'],
          fontFamily: tokens['ki-typography-family-body'],
          fontSize: tokens['ki-typography-size-body-1'],
          lineHeight: tokens['ki-typography-line-height-body-1'],
        })}
      </TabPanelContext.Provider>
    </View>
  );
}

canonicalGenUiViews.set(KiTabPanel, 'ki-tab-panel');
