import { avatarVisibleCount } from '#kimen-shared/ki-avatar-group-roster';
import { Children, cloneElement, isValidElement } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { avatarSize } from './avatar-layout.js';
import { resolveKiAvatarGroupProps } from './generated/ki-avatar-group.js';
import type { KiAvatarGroupProps } from './generated/ki-avatar-group.js';
import { KiAvatar } from './ki-avatar.js';
import type { KiAvatarProps } from './ki-avatar.js';
import { useComponentTheme } from './theme-context.js';

export type { KiAvatarGroupProps } from './generated/ki-avatar-group.js';

/** Stacks a capped roster of avatars with an accessible count of the remainder. */
export function KiAvatarGroup(props: KiAvatarGroupProps): ReactElement {
  const { children, max, size, testID } = resolveKiAvatarGroupProps(props);
  const { boldText, direction, tokens } = useComponentTheme('ki-avatar-group', 'ki-avatar');
  const members = Children.toArray(children).filter(
    (child): child is ReactElement<KiAvatarProps> =>
      isValidElement<KiAvatarProps>(child) && child.type === KiAvatar,
  );
  const visible = avatarVisibleCount(members.length, max);
  const remainder = members.length - visible;
  const step = avatarSize(size);
  const extent = tokens[`ki-avatar-${step}-size`];
  const overlap = tokens[`ki-avatar-group-${step}-overlap`];
  const padding = tokens[`ki-avatar-group-${step}-counter-padding-inline`];
  const zero = tokens['ki-layout-spacing-zero'];
  const weight = boldText
    ? tokens['ki-typography-weight-body-bold']
    : tokens['ki-avatar-font-weight'];

  return (
    <View
      testID={testID}
      focusable={false}
      style={{ direction, flexDirection: 'row', alignItems: 'center' }}
    >
      {members.slice(0, visible).map((member, index) => (
        <View
          key={member.key}
          style={{
            marginStart: index === 0 ? zero : -overlap,
            zIndex: visible - index,
            borderRadius: tokens['ki-avatar-radius'],
            boxShadow: [
              {
                offsetX: zero,
                offsetY: zero,
                blurRadius: zero,
                spreadDistance: tokens['ki-avatar-group-ring-width'],
                color: tokens['ki-avatar-group-ring-color'],
              },
            ],
          }}
        >
          {cloneElement(member, { size: step })}
        </View>
      ))}
      {remainder > 0 && (
        <View
          style={{
            marginStart: -overlap,
            justifyContent: 'center',
            alignItems: 'center',
            minWidth: extent,
            minHeight: extent,
            paddingStart: padding,
            paddingEnd: padding,
            borderWidth: tokens['ki-avatar-group-counter-border-width'],
            borderColor: tokens['ki-avatar-group-counter-border-color'],
            borderRadius: tokens['ki-avatar-group-counter-radius'],
            backgroundColor: tokens['ki-avatar-group-counter-bg'],
            boxShadow: tokens['ki-avatar-group-counter-shadow'],
          }}
        >
          <Text
            allowFontScaling
            style={{
              color: tokens['ki-avatar-group-counter-fg'],
              fontFamily: tokens['ki-avatar-font-family'],
              fontSize: tokens[`ki-avatar-group-${step}-counter-font-size`],
              fontWeight: weight,
            }}
          >
            {`+${String(remainder)}`}
          </Text>
        </View>
      )}
    </View>
  );
}
