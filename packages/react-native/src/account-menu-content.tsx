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
  const { direction, tokens, typography } = useComponentTheme('ki-menu', 'ki-avatar');
  const panelInk = tokens['ki-menu-fg'];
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
  ];
  const first = actions
    .flatMap((action) => ('items' in action ? action.items : [action]))
    .find((item) => !item.props.disabled);
  function row(item: ReactElement<KiMenuItemProps>, index: number) {
    return (
      <MenuEntry.Provider key={item.key ?? index} value={item === first ? entry : undefined}>
        {item}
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
          {!!name && <Text style={{ ...typography['body-1'], color: panelInk }}>{name}</Text>}
          {!!email && (
            <Text style={{ ...typography['caption-1'], color: tokens['ki-menu-meta-fg'] }}>
              {email}
            </Text>
          )}
        </View>
      </View>
      {actions.map((action, index) =>
        'items' in action ? (
          <KiMenuGroup key="group" label={action.label}>
            {action.items.map(row)}
          </KiMenuGroup>
        ) : (
          row(action, index)
        ),
      )}
    </>
  );
}
