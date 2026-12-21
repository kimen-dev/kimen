import { refusedImageSource } from '#kimen-shared/ki-image-presentation';
import {
  accountAvatar,
  accountSelection,
  accountThemes,
  plainAccountItem,
} from '#kimen-shared/ki-user-menu-selection';
import { cloneElement, isValidElement, lazy } from 'react';
import type { ComponentType } from 'react';

import { useDeferredMenuSurface } from './deferred-menu-surface.js';
import { feedbackText } from './feedback-announcement.js';
import { canonicalGenUiViews } from './genui-registry.js';
import type { KiMenuSelectDetail } from './generated/ki-menu.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { resolveKiUserMenuProps } from './generated/ki-user-menu.js';
import type { KiUserMenuProps } from './generated/ki-user-menu.js';
import { KiAvatar } from './ki-avatar.js';
import { useLocalizer } from './locale-text.js';
import { MenuAnchor, menuAnchorAction } from './menu-anchor.js';
import { MenuHostChecked } from './menu-selection.js';
import { overlayTextRuns } from './overlay-text.js';
import { useOverlayValue } from './overlay-value.js';
import { SheetFocusOnMount } from './sheet-entry-focus.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiUserMenuProps, KiUserMenuSelectDetail } from './generated/ki-user-menu.js';

const AccountContent = lazy(async () => ({
  default: (await import('./account-menu-content.js')).AccountMenuContent,
}));

export function KiUserMenu(props: KiUserMenuProps) {
  const {
    avatar,
    avatarInitials,
    avatarSrc,
    children,
    closeLabel: authoredCloseLabel,
    darkLabel: authoredDarkLabel,
    email,
    lightLabel: authoredLightLabel,
    menuLabel: authoredMenuLabel,
    name,
    onKiSelect,
    open,
    portal,
    provided,
    signOutLabel: authoredSignOutLabel,
    systemLabel: authoredSystemLabel,
    theme: requestedTheme,
    themeLabel: authoredThemeLabel,
    triggerLabel: authoredTriggerLabel,
    workspace,
    testID,
  } = resolveKiUserMenuProps(props);
  const localized = useLocalizer('ki-user-menu');
  const closeLabel = localized('closeLabel', authoredCloseLabel);
  const darkLabel = localized('darkLabel', authoredDarkLabel);
  const lightLabel = localized('lightLabel', authoredLightLabel);
  const menuLabel = localized('menuLabel', authoredMenuLabel);
  const signOutLabel = localized('signOutLabel', authoredSignOutLabel);
  const systemLabel = localized('systemLabel', authoredSystemLabel);
  const themeLabel = localized('themeLabel', authoredThemeLabel);
  const triggerLabel = localized('triggerLabel', authoredTriggerLabel);
  const { tokens } = useComponentTheme('ki-user-menu', 'ki-avatar', 'ki-menu');
  const nativeTheme = useThemeContext();
  const [expanded, setExpanded] = useOverlayValue(open, provided.open);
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
        'ki-menu-min-inline-size': tokens['ki-user-menu-panel-width'],
      },
    },
  };
  const plainItems = overlayTextRuns(children).flatMap((run) =>
    typeof run !== 'string' &&
    isValidElement<KiMenuItemProps>(run.node) &&
    canonicalGenUiViews.get(run.node.type as ComponentType<never>) === 'ki-menu-item' &&
    plainAccountItem(run.node.props.type)
      ? [cloneElement(run.node, { key: `slot:${run.key}` })]
      : [],
  );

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
          <AccountMenu
            {...{
              portal,
              anchor: (
                <MenuAnchor
                  testID={testID}
                  accessibilityLabel={initials ? `${triggerName}, ${initials}` : triggerName}
                  fill={tokens['ki-surface-s0']}
                  ink={tokens['ki-text-high-em']}
                  compact={tokens['ki-layout-spacing-xs']}
                  onAccessibilityTap={menuAnchorAction}
                >
                  <KiAvatar size="sm" {...(src ? { src } : {})} initials={initials} />
                </MenuAnchor>
              ),
              label: menuLabel.trim() ? menuLabel : undefined,
              closeLabel,
              placement: 'bottom-end',
              open: expanded,
              setOpen: setExpanded,
              firstAction: true,
              onSelect: report,
              loading: [
                name,
                email,
                workspace,
                ...(theme ? [themeLabel, ...accountThemes.map(({ value }) => labels[value])] : []),
                ...plainItems.map((item) => feedbackText(item.props.children)),
                signOutLabel,
              ].filter(Boolean),
              children: (entry) => (
                <AccountContent
                  entry={entry}
                  name={name}
                  email={email}
                  initials={initials}
                  src={src}
                  workspace={workspace}
                  theme={theme}
                  themeLabel={themeLabel}
                  labels={labels}
                  plainItems={plainItems}
                  signOutLabel={signOutLabel}
                />
              ),
            }}
          />
        </MenuHostChecked.Provider>
      </Theme.Provider>
    </SheetFocusOnMount.Provider>
  );
}

function AccountMenu(menu: Parameters<typeof useDeferredMenuSurface>[0]) {
  return useDeferredMenuSurface(menu);
}
