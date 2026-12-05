import '#kimen-glyph/chevrons-up-down';
import '#kimen-glyph/log-out';
import '#kimen-glyph/monitor';
import '#kimen-glyph/moon';
import '#kimen-glyph/sun';

import { refusedImageSource } from '#kimen-shared/ki-image-presentation';
import {
  accountAvatar,
  accountSelection,
  accountThemes,
  plainAccountItem,
} from '#kimen-shared/ki-user-menu-selection';
import { cloneElement, isValidElement } from 'react';
import { Text, View } from 'react-native';

import { ActionMenu } from './action-menu.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiMenuSelectDetail } from './generated/ki-menu.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { resolveKiUserMenuProps } from './generated/ki-user-menu.js';
import type { KiUserMenuProps } from './generated/ki-user-menu.js';
import { KiAvatar } from './ki-avatar.js';
import { KiMenuItem } from './ki-menu-item.js';
import { MenuAnchor, menuAnchorAction } from './menu-anchor.js';
import { MenuHostChecked } from './menu-selection.js';
import { overlayTextRuns } from './overlay-text.js';
import { useOverlayValue } from './overlay-value.js';
import { SheetFocusOnMount } from './sheet-entry-focus.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiUserMenuProps, KiUserMenuSelectDetail } from './generated/ki-user-menu.js';

export function KiUserMenu(props: KiUserMenuProps) {
  const {
    avatar,
    avatarInitials,
    avatarSrc,
    children,
    closeLabel,
    darkLabel,
    email,
    lightLabel,
    menuLabel,
    name,
    onKiSelect,
    open,
    provided,
    signOutLabel,
    systemLabel,
    theme: requestedTheme,
    themeLabel,
    triggerLabel,
    workspace,
  } = resolveKiUserMenuProps(props);
  const { direction, tokens, typography } = useComponentTheme(
    'ki-user-menu',
    'ki-avatar',
    'ki-menu',
  );
  const nativeTheme = useThemeContext();
  const [theme, setTheme] = useOverlayValue(requestedTheme, requestedTheme !== undefined);
  const [portrait, initials] = accountAvatar(name, avatar, avatarSrc, avatarInitials);
  const source = portrait?.trim();
  const src =
    source && !refusedImageSource(source) && !source.startsWith('//') && !source.includes('\\')
      ? source
      : undefined;
  const triggerName = name ? triggerLabel.replaceAll('{name}', () => name) : menuLabel;
  const panelInk = tokens['ki-user-menu-panel-fg'];
  const labels = { light: lightLabel, dark: darkLabel, system: systemLabel };
  const themedMenu = {
    ...nativeTheme,
    value: {
      ...nativeTheme.value,
      tokens: {
        ...tokens,
        'ki-menu-bg': tokens['ki-user-menu-panel-bg'],
        'ki-menu-fg': panelInk,
        'ki-menu-max-inline-size': tokens['ki-user-menu-panel-width'],
      },
    },
  };
  const plainItems = overlayTextRuns(children).flatMap((run) =>
    typeof run !== 'string' &&
    isValidElement<KiMenuItemProps>(run.node) &&
    run.node.type === KiMenuItem &&
    plainAccountItem(run.node.props.type)
      ? [cloneElement(run.node, { key: `slot:${run.key}` })]
      : [],
  );

  function glyph(icon: string) {
    return (
      <DecorativeGlyph
        name={icon}
        size={tokens['ki-menu-item-icon-size']}
        ink={panelInk}
        strokeWidth={tokens['ki-glyph-stroke-width']}
      />
    );
  }

  function report({ value, checked }: KiMenuSelectDetail) {
    const choice =
      checked === undefined ? undefined : accountThemes.find((item) => item.value === value)?.value;
    const selection = accountSelection(theme, value, choice);
    if (!selection) return;
    if (choice) setTheme(choice);
    onKiSelect?.({ value: selection });
  }

  return (
    <SheetFocusOnMount.Provider value={false}>
      <Theme.Provider value={themedMenu}>
        <MenuHostChecked.Provider value>
          <ActionMenu
            closeLabel={closeLabel}
            label={menuLabel.trim() ? menuLabel : undefined}
            {...(provided.open ? { open } : {})}
            placement="bottom-end"
            onKiSelect={report}
            loadingHeader={[name, email].filter(Boolean)}
            anchor={
              <MenuAnchor
                accessibilityLabel={initials ? `${triggerName}, ${initials}` : triggerName}
                fill={tokens['ki-surface-s0']}
                ink={tokens['ki-text-high-em']}
                compact={tokens['ki-layout-spacing-xs']}
                onAccessibilityTap={menuAnchorAction}
              >
                <KiAvatar size="sm" {...(src ? { src } : {})} initials={initials} />
              </MenuAnchor>
            }
            header={
              <View
                style={{
                  direction,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: tokens['ki-layout-spacing-md'],
                  padding: tokens['ki-layout-spacing-md'],
                }}
              >
                <KiAvatar size="md" {...(src ? { src } : {})} initials={initials} />
                <View style={{ flex: 1 }}>
                  {!!name && (
                    <Text style={{ ...typography['body-1'], color: panelInk }}>{name}</Text>
                  )}
                  {!!email && (
                    <Text style={{ ...typography['caption-1'], color: tokens['ki-text-med-em'] }}>
                      {email}
                    </Text>
                  )}
                </View>
              </View>
            }
            actions={[
              ...(workspace
                ? [
                    <KiMenuItem key="workspace" value="workspace" start={glyph('chevrons-up-down')}>
                      {workspace}
                    </KiMenuItem>,
                  ]
                : []),
              ...(theme
                ? [
                    {
                      label: themeLabel,
                      items: accountThemes.map(({ value, icon }) => (
                        <KiMenuItem
                          key={value}
                          type="radio"
                          value={value}
                          checked={value === theme}
                          start={glyph(icon)}
                        >
                          {labels[value]}
                        </KiMenuItem>
                      )),
                    },
                  ]
                : []),
              ...plainItems,
              <KiMenuItem key="sign-out" value="sign-out" start={glyph('log-out')}>
                {signOutLabel}
              </KiMenuItem>,
            ]}
          />
        </MenuHostChecked.Provider>
      </Theme.Provider>
    </SheetFocusOnMount.Provider>
  );
}
