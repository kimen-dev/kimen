import { shortcutText } from '#kimen-shared/ki-kbd-shortcut';
import { useLocalizer } from './locale-text.js';
import '#kimen-glyph/check';
import { menuKeepsOpen, menuSelection } from '#kimen-shared/ki-menu-selection';
import { use, useId } from 'react';
import { Text, View, Platform } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { useActionFocusOrder } from './directional-focus.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { resolveKiMenuItemProps } from './generated/ki-menu-item.js';
import { inlineLabel } from './inline-label.js';
import { menuItemPresentation, menuItemTextStyle } from './menu-item-presentation.js';
import { MenuActions, MenuEntry, MenuHostChecked, MenuRadios, MenuRow } from './menu-selection.js';
import { MenuTrailing } from './menu-trailing.js';
import { OverlayContent } from './overlay-content.js';
import { useOverlayValue } from './overlay-value.js';
import { useComponentTheme } from './theme-context.js';

export type { KiMenuItemProps } from './generated/ki-menu-item.js';

export function KiMenuItem(props: KiMenuItemProps) {
  const {
    checked,
    children,
    disabled,
    onClick,
    provided,
    shortcut,
    start,
    tone,
    type,
    value,
    testID,
  } = resolveKiMenuItemProps(props);
  const { tokens } = useComponentTheme('ki-menu');
  const report = use(MenuActions);
  const row = use(MenuRow);
  const hostChecked = use(MenuHostChecked);
  const entry = use(MenuEntry);
  const trailing = use(MenuTrailing);
  const focusOrder = useActionFocusOrder(entry);
  const keyName = useLocalizer('ki-kbd');
  const radios = use(MenuRadios);
  const id = useId();
  const [localChecked, setChecked] = useOverlayValue(checked, provided.checked);
  const checkable = type !== 'item';
  const selected = hostChecked
    ? checked
    : (row?.checked ??
      (type === 'radio' && radios?.selected != null ? radios.selected === id : localChecked));
  const role = type === 'item' ? 'menuitem' : type;
  function activate() {
    const selection = menuSelection({ value, type, checked: selected, disabled });
    if (!selection) return;
    if (selection.checked !== undefined && !hostChecked) {
      if (row) row.select(selection.checked);
      else if (type === 'radio' && radios) radios.select(id);
      else setChecked(selection.checked);
    }
    report?.(
      hostChecked && checkable ? { value, checked: selected } : selection,
      !menuKeepsOpen(type),
    );
    onClick?.();
  }
  const presentation = menuItemPresentation(tokens, tone);
  return (
    <CompositeAction
      testID={testID}
      label={inlineLabel(children).trim() || value}
      {...focusOrder}
      accessibilityRole={role}
      accessibilityState={checkable ? { checked: selected } : undefined}
      onActivate={activate}
      disabled={disabled}
      {...presentation}
      paint={{
        fill: selected ? tokens['ki-menu-item-selected-bg'] : presentation.paint.fill,
        ink: disabled
          ? tokens['ki-menu-item-disabled-fg']
          : selected
            ? tokens['ki-menu-item-selected-fg']
            : presentation.paint.ink,
      }}
    >
      {(ink) => (
        <>
          {start != null && (
            <View
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              pointerEvents="none"
            >
              <OverlayContent style={{ color: ink }}>{start}</OverlayContent>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <OverlayContent style={menuItemTextStyle(tokens, ink)}>{children}</OverlayContent>
          </View>
          {!!shortcut && (
            <Text
              accessible={false}
              importantForAccessibility="no"
              style={{
                color: disabled ? ink : tokens['ki-menu-meta-fg'],
                fontSize: tokens['ki-menu-meta-font-size'],
              }}
            >
              {shortcutText(shortcut, Platform.OS === 'ios' || Platform.OS === 'macos', keyName)}
            </Text>
          )}
          {trailing}
          {checkable && selected && (
            <DecorativeGlyph
              name="check"
              size={tokens['ki-menu-item-icon-size']}
              ink={ink}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          )}
        </>
      )}
    </CompositeAction>
  );
}

canonicalGenUiViews.set(KiMenuItem, 'ki-menu-item');
