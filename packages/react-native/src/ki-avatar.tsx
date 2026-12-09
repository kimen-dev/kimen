import '#kimen-glyph/user';

import { avatarPresentation } from '#kimen-shared/ki-avatar-presentation';
import { isValidElement, useState } from 'react';
import type { ReactElement } from 'react';
import { Image, Text, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { accessibleGraphic } from './accessible-graphic.js';
import { avatarSize } from './avatar-layout.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiAvatarProps } from './generated/ki-avatar.js';
import type { KiAvatarProps } from './generated/ki-avatar.js';
import { useComponentTheme } from './theme-context.js';

export type { KiAvatarProps } from './generated/ki-avatar.js';

function AvatarContent({
  src,
  size,
  initials,
}: Pick<KiAvatarProps, 'src' | 'initials'> & {
  readonly size: NonNullable<KiAvatarProps['size']>;
}): ReactElement {
  const { tokens, boldText } = useComponentTheme('ki-avatar');
  const [failed, setFailed] = useState(false);
  const [portraitSrc, fallbackInitials] = avatarPresentation(src, initials, failed);
  const extent = tokens[`ki-avatar-${size}-size`];
  const ink = tokens['ki-avatar-fg'];
  return portraitSrc ? (
    <Image
      source={{ uri: portraitSrc }}
      onError={() => {
        setFailed(true);
      }}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      resizeMode="cover"
      style={{
        width: extent,
        height: extent,
        position: 'absolute',
        borderRadius: tokens['ki-avatar-radius'],
        overflow: 'hidden',
      }}
    />
  ) : fallbackInitials ? (
    <Text
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      allowFontScaling
      style={{
        position: 'absolute',
        color: ink,
        fontFamily: tokens['ki-avatar-font-family'],
        fontSize: tokens[`ki-avatar-${size}-font-size`],
        fontWeight: boldText
          ? tokens['ki-typography-weight-body-bold']
          : tokens['ki-avatar-font-weight'],
      }}
    >
      {fallbackInitials}
    </Text>
  ) : (
    <DecorativeGlyph
      name="user"
      size={tokens[`ki-avatar-${size}-icon-size`]}
      ink={ink}
      strokeWidth={tokens['ki-glyph-stroke-width']}
    />
  );
}

/** Displays a portrait, supplied initials, or the generic person glyph. */
export function KiAvatar(props: KiAvatarProps): ReactElement {
  const { src, initials, label, size, counter, status, testID } = resolveKiAvatarProps(props);
  const { direction, tokens } = useComponentTheme('ki-avatar');
  const step = avatarSize(size);
  const extent = tokens[`ki-avatar-${step}-size`];
  const radius = tokens['ki-avatar-radius'];
  const zero = tokens['ki-layout-spacing-zero'];
  const dot = isValidElement<{ readonly dot?: boolean }>(counter) && counter.props.dot === true;
  const presenceInset = (diameter: number) =>
    radius > zero ? Math.min(radius, extent / 2) * (1 - Math.SQRT1_2) - diameter / 2 : zero;
  const counterInset = dot ? presenceInset(tokens['ki-counter-dot-size']) : zero;
  const statusInset = status == null ? zero : presenceInset(tokens['ki-status-size']);

  return (
    <View
      testID={testID}
      style={{ direction, alignSelf: 'flex-start', position: 'relative' }}
      focusable={false}
    >
      <View
        {...accessibleGraphic(label)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          width: extent,
          height: extent,
          borderRadius: tokens['ki-avatar-radius'],
          borderColor: tokens['ki-avatar-border-color'],
          borderWidth: tokens['ki-avatar-border-width'],
          backgroundColor: tokens['ki-avatar-bg'],
          overflow: 'visible',
        }}
      >
        <AvatarContent key={src} src={src} initials={initials} size={step} />
      </View>
      {counter != null && (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: dot ? undefined : zero,
            bottom: dot ? counterInset : undefined,
            end: counterInset,
          }}
        >
          {counter}
        </View>
      )}
      {status != null && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', bottom: statusInset, end: statusInset }}
        >
          {status}
        </View>
      )}
    </View>
  );
}

canonicalGenUiViews.set(KiAvatar, 'ki-avatar');
