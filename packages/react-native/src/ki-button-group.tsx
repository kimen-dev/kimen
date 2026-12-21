import { groupButtonOverrides } from '#kimen-shared/button-group-presentation';
import { Children, Fragment, cloneElement, isValidElement, use } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';

import { GroupedAnchorPresentation, groupedAnchorSlot } from './grouped-anchor.js';
import type { GroupedAnchorProps } from './grouped-anchor.js';
import { GroupedControl } from './grouped-control.js';
import { resolveKiButtonGroupProps } from './generated/ki-button-group.js';
import type { KiButtonGroupProps } from './generated/ki-button-group.js';
import type { KiButtonProps } from './ki-button.js';
import type { KiIconButtonProps } from './ki-icon-button.js';
import { isOverlayControl } from './overlay-control.js';
import { NavigationName, disabledAndroidFocus } from './navigation-accessibility.js';
import { useComponentTheme } from './theme-context.js';

export type { KiButtonGroupProps } from './generated/ki-button-group.js';

function isGroupButton(child: ReactNode): child is ReactElement<KiButtonProps | KiIconButtonProps> {
  return isValidElement(child) && isOverlayControl(child.type);
}

function groupAction(child: ReactNode) {
  if (isGroupButton(child)) return { button: child };
  if (!isValidElement<GroupedAnchorProps>(child)) return undefined;
  const slot = groupedAnchorSlot(child.type, child.props);
  if (!slot) return undefined;
  const anchor = child.props[slot];
  if (isGroupButton(anchor)) return { button: anchor, overlay: child, slot };
  return undefined;
}

export function KiButtonGroup(props: KiButtonGroupProps): ReactElement {
  const { attached, children, label, size, toolbar, testID } = resolveKiButtonGroupProps(props);
  const { tokens, direction } = useComponentTheme('ki-button-group');
  const inherited = use(GroupedControl);
  const items = Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? Children.toArray(child.props.children)
      : [child],
  );
  const actions = items.map(groupAction);
  const first = actions.find((action) => action !== undefined);
  const square = tokens['ki-layout-spacing-zero'];
  const gap = attached
    ? tokens['ki-button-group-attached-gap']
    : toolbar
      ? tokens['ki-button-group-toolbar-gap']
      : tokens['ki-button-group-gap'];
  return (
    <View
      testID={testID}
      style={{
        direction,
        gap,
        flexDirection: 'row',
        flexWrap: attached ? 'nowrap' : 'wrap',
        alignItems: attached ? 'stretch' : 'center',
        alignSelf: attached ? 'flex-start' : undefined,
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
        const action = actions[index];
        if (action) {
          const { button, overlay, slot } = action;
          const overrides = groupButtonOverrides({
            attached,
            first: action === first,
            firstSize: first?.button.props.size,
            firstVariant: first?.button.props.variant,
            size,
          });
          const start = attached && actions[index - 1] !== undefined;
          const end = attached && actions[index + 1] !== undefined;
          const trigger = cloneElement(button, {
            ...(overrides.size === undefined ? {} : { size: overrides.size }),
            ...(overrides.variant === undefined ? {} : { variant: overrides.variant }),
          });
          const presentation = {
            ...inherited,
            host: disabledAndroidFocus(button.props.disabled === true),
            joined: start || end,
            startBorder: start ? square : undefined,
            corners: {
              borderTopStartRadius: start ? square : undefined,
              borderBottomStartRadius: start ? square : undefined,
              borderTopEndRadius: end ? square : undefined,
              borderBottomEndRadius: end ? square : undefined,
            },
          };
          return (
            <View
              style={{
                flexDirection: attached ? 'row' : undefined,
                flexShrink: 1,
                marginStart: start && gap !== 0 ? -gap : undefined,
              }}
            >
              {overlay ? (
                <GroupedAnchorPresentation.Provider value={{ anchor: trigger, presentation }}>
                  {cloneElement(overlay, { [slot]: trigger })}
                </GroupedAnchorPresentation.Provider>
              ) : (
                <GroupedControl.Provider value={presentation}>{trigger}</GroupedControl.Provider>
              )}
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
