import '#kimen-glyph/check';
import { menuKeepsOpen, menuSelection } from '#kimen-shared/ki-menu-selection';
import { use, useId } from 'react';
import type { JSX } from 'react';
import { Text, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { resolveKiMenuItemProps } from './generated/ki-menu-item.js';
import { menuItemType } from './menu-item-type.js';
import { MenuActions, MenuEntry, MenuHostChecked, MenuRadios, MenuRow } from './menu-selection.js';
import { OverlayContent } from './overlay-content.js';
import { useOverlayValue } from './overlay-value.js';
import { useComponentTheme } from './theme-context.js';

export function useMenuItem(
  options: ReturnType<typeof resolveKiMenuItemProps>,
  name: string,
): JSX.Element {
  const { checked, children, disabled, onClick, provided, shortcut, start, tone, type, value } =
    options;
  const { tokens } = useComponentTheme('ki-menu');
  const report = use(MenuActions);
  const row = use(MenuRow);
  const hostChecked = use(MenuHostChecked);
  const entry = use(MenuEntry);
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
  const toneInk = tone === 'danger' ? tokens['ki-menu-item-danger-fg'] : tokens['ki-menu-item-fg'];
  const toneFill = tone === 'danger' ? tokens['ki-menu-item-danger-bg'] : tokens['ki-menu-item-bg'];

  return (
    <CompositeAction
      label={name}
      controlRef={entry}
      accessibilityRole={role}
      accessibilityState={checkable ? { checked: selected } : undefined}
      onActivate={activate}
      disabled={disabled}
      paint={{
        fill: selected ? tokens['ki-surface-primary-low-em'] : toneFill,
        ink: disabled
          ? tokens['ki-menu-item-disabled-fg']
          : selected
            ? tokens['ki-text-primary-on-primary-light']
            : toneInk,
      }}
      radius={tokens['ki-menu-item-radius']}
      style={{
        justifyContent: 'flex-start',
        minHeight: tokens['ki-menu-touch-target'],
        paddingHorizontal: tokens['ki-menu-item-padding'],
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
            <OverlayContent
              style={{
                color: ink,
                fontFamily: tokens['ki-menu-font-family'],
                fontSize: tokens['ki-menu-font-size'],
                lineHeight: tokens['ki-menu-line-height'],
              }}
            >
              {children}
            </OverlayContent>
          </View>
          {!!shortcut && (
            <Text
              accessible={false}
              importantForAccessibility="no"
              style={{
                color: ink,
                fontSize: tokens['ki-menu-meta-font-size'],
              }}
            >
              {shortcut}
            </Text>
          )}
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

/** Renders a generated menu item whose caller already has its caption. */
export function NamedMenuItem(props: KiMenuItemProps & { children: string }) {
  return useMenuItem(resolveKiMenuItemProps(props), props.children.trim());
}

(NamedMenuItem as unknown as Record<symbol, boolean>)[menuItemType] = true;
