import '#kimen-glyph/chevrons-up-down';
import '#kimen-glyph/log-out';
import '#kimen-glyph/monitor';
import '#kimen-glyph/moon';
import '#kimen-glyph/sun';

import { accountThemes } from '#kimen-shared/ki-user-menu-selection';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import type { KiUserMenuProps } from './generated/ki-user-menu.js';
import { KiAvatar } from './ki-avatar.js';
import { KiMenuGroup } from './ki-menu-group.js';
import { KiMenuItem } from './ki-menu-item.js';
import { MenuEntry } from './menu-selection.js';
import { MenuTrailing } from './menu-trailing.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

interface AccountMenuGroup {
  label: string;
  items: readonly ReactElement<KiMenuItemProps>[];
}

interface AccountMenuContentProps {
  entry: OverlayOpenerRef;
  name: string;
  email: string;
  initials: string;
  src: string | undefined;
  workspace: string;
  theme: KiUserMenuProps['theme'];
  themeLabel: string;
  labels: Record<(typeof accountThemes)[number]['value'], string>;
  plainItems: readonly ReactElement<KiMenuItemProps>[];
  signOutLabel: string;
}

export function AccountMenuContent({
  entry,
  name,
  email,
  initials,
  src,
  workspace,
  theme,
  themeLabel,
  labels,
  plainItems,
  signOutLabel,
}: AccountMenuContentProps) {
  const { direction, tokens, typography, boldText } = useComponentTheme('ki-menu', 'ki-avatar');
  const panelInk = tokens['ki-menu-fg'];
  const rule = {
    borderTopWidth: tokens['ki-menu-border-width'],
    borderColor: tokens['ki-menu-border'],
    marginBlockStart: tokens['ki-layout-spacing-xs'],
    paddingBlockStart: tokens['ki-layout-spacing-xs'],
  };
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

  const actions: (ReactElement<KiMenuItemProps> | AccountMenuGroup)[] = [
    ...(workspace
      ? [
          <KiMenuItem
            key="workspace"
            value="workspace"
            start={<KiAvatar size="sm" initials={workspace.trim().charAt(0)} />}
          >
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
  ];
  const first = actions
    .flatMap((action) => ('items' in action ? action.items : [action]))
    .find((item) => !item.props.disabled);
  function row(item: ReactElement<KiMenuItemProps>, index: number) {
    return (
      <MenuEntry.Provider key={item.key ?? index} value={item === first ? entry : undefined}>
        <MenuTrailing.Provider value={item.key === 'workspace' ? glyph('chevrons-up-down') : null}>
          {item}
        </MenuTrailing.Provider>
      </MenuEntry.Provider>
    );
  }
  return (
    <>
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
            <Text
              style={{
                ...typography['body-1'],
                color: panelInk,
                fontWeight: boldText
                  ? tokens['ki-typography-weight-body-bold']
                  : tokens['ki-typography-weight-body-semibold'],
              }}
            >
              {name}
            </Text>
          )}
          {!!email && (
            <Text style={{ ...typography['caption-1'], color: tokens['ki-menu-meta-fg'] }}>
              {email}
            </Text>
          )}
        </View>
      </View>
      {actions.map((action, index) =>
        'items' in action ? (
          <View
            key="group"
            style={{
              ...rule,
              borderBottomWidth: tokens['ki-menu-border-width'],
              marginBlockEnd: tokens['ki-layout-spacing-xs'],
              paddingBlockEnd: tokens['ki-layout-spacing-xs'],
            }}
          >
            <KiMenuGroup label={action.label}>{action.items.map(row)}</KiMenuGroup>
          </View>
        ) : action.key === 'sign-out' ? (
          <View key="sign-out" style={rule}>
            {row(action, index)}
          </View>
        ) : (
          row(action, index)
        ),
      )}
    </>
  );
}
