import { groupButtonOverrides } from '#kimen-shared/button-group-presentation';
import { Children, Fragment, cloneElement, isValidElement, use } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';

import { GroupedControl } from './grouped-control.js';
import { resolveKiButtonGroupProps } from './generated/ki-button-group.js';
import type { KiButtonGroupProps } from './generated/ki-button-group.js';
import { KiButton } from './ki-button.js';
import type { KiButtonProps } from './ki-button.js';
import { KiIconButton } from './ki-icon-button.js';
import type { KiIconButtonProps } from './ki-icon-button.js';
import { NavigationName, disabledAndroidFocus } from './navigation-accessibility.js';
import { useComponentTheme } from './theme-context.js';

export type { KiButtonGroupProps } from './generated/ki-button-group.js';

function isGroupButton(child: ReactNode): child is ReactElement<KiButtonProps | KiIconButtonProps> {
  return isValidElement(child) && (child.type === KiButton || child.type === KiIconButton);
}

export function KiButtonGroup(props: KiButtonGroupProps): ReactElement {
  const { attached, children, label, size, toolbar } = resolveKiButtonGroupProps(props);
  const { tokens, direction } = useComponentTheme('ki-button-group');
  const inherited = use(GroupedControl);
  const items = Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? Children.toArray(child.props.children)
      : [child],
  );
  const first = items.find(isGroupButton);
  const square = tokens['ki-layout-spacing-zero'];
  const gap = attached
    ? tokens['ki-button-group-attached-gap']
    : toolbar
      ? tokens['ki-button-group-toolbar-gap']
      : tokens['ki-button-group-gap'];
  return (
    <View
      style={{
        direction,
        gap,
        flexDirection: 'row',
        flexWrap: attached ? 'nowrap' : 'wrap',
        alignItems: attached ? 'stretch' : 'center',
        ...(toolbar && {
          backgroundColor: tokens['ki-button-group-bg'],
          borderColor: tokens['ki-button-group-border-color'],
          borderWidth: tokens['ki-button-group-border-width'],
          borderRadius: tokens['ki-button-group-radius'],
          padding: tokens['ki-button-group-padding'],
        }),
      }}
    >
      {label && <NavigationName label={label} role={toolbar ? 'toolbar' : 'group'} />}
      {Children.map(items, (child, index) => {
        if (isGroupButton(child)) {
          const overrides = groupButtonOverrides({
            attached,
            first: child === first,
            firstSize: first?.props.size,
            firstVariant: first?.props.variant,
            size,
          });
          const start = attached && isGroupButton(items[index - 1]);
          const end = attached && isGroupButton(items[index + 1]);
          return (
            <View
              style={{
                flexShrink: attached ? 0 : 1,
                marginStart: start && gap !== 0 ? -gap : undefined,
              }}
            >
              <GroupedControl.Provider
                value={{
                  ...inherited,
                  focus: disabledAndroidFocus(child.props.disabled === true),
                  joined: start || end,
                  startBorder: start ? square : undefined,
                  corners: {
                    borderTopStartRadius: start ? square : undefined,
                    borderBottomStartRadius: start ? square : undefined,
                    borderTopEndRadius: end ? square : undefined,
                    borderBottomEndRadius: end ? square : undefined,
                  },
                }}
              >
                {cloneElement(child, {
                  ...(overrides.size === undefined ? {} : { size: overrides.size }),
                  ...(overrides.variant === undefined ? {} : { variant: overrides.variant }),
                })}
              </GroupedControl.Provider>
            </View>
          );
        }
        if (
          toolbar &&
          isValidElement<{ role?: string }>(child) &&
          child.props.role === 'separator'
        ) {
          return (
            <View
              style={{
                width: tokens['ki-button-group-border-width'],
                height: tokens['ki-button-group-divider-size'],
                marginInline: tokens['ki-button-group-padding'],
                backgroundColor: tokens['ki-button-group-divider'],
              }}
            >
              {child}
            </View>
          );
        }
        return child;
      })}
    </View>
  );
}
