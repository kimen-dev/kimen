import '#kimen-glyph/user';

import { avatarPresentation } from '#kimen-shared/ki-avatar-presentation';
import { isValidElement, useState } from 'react';
import type { ReactElement } from 'react';
import { Image, Text, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { accessibleGraphic } from './accessible-graphic.js';
import { avatarExtent, avatarSize } from './avatar-layout.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiAvatarProps } from './generated/ki-avatar.js';
import type { KiAvatarProps } from './generated/ki-avatar.js';
import { useComponentTheme } from './theme-context.js';
import type { KimenTheme } from './theme-context.js';

export type { KiAvatarProps } from './generated/ki-avatar.js';

const hidden = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

function AvatarContent({
  src,
  initials,
  size,
  extent,
}: Pick<KiAvatarProps, 'src' | 'initials'> & {
  size: NonNullable<KiAvatarProps['size']>;
  extent: number;
}): ReactElement {
  const { tokens, boldText } = useComponentTheme('ki-avatar');
  const [failed, setFailed] = useState(false);
  const [portraitSrc, fallbackInitials] = avatarPresentation(src, initials, failed);
  return portraitSrc ? (
    <Image
      source={{ uri: portraitSrc }}
      onError={() => {
        setFailed(true);
      }}
      accessible={false}
      {...hidden}
      resizeMode="cover"
      style={{ width: extent, height: extent }}
    />
  ) : fallbackInitials ? (
    <Text
      {...hidden}
      allowFontScaling
      adjustsFontSizeToFit
      numberOfLines={1}
      style={{
        maxWidth: extent * Math.SQRT1_2,
        maxHeight: extent * Math.SQRT1_2,
        includeFontPadding: false,
        color: tokens['ki-avatar-fg'],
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
      ink={tokens['ki-avatar-fg']}
      strokeWidth={tokens['ki-glyph-stroke-width']}
    />
  );
}

/** Displays a portrait, supplied initials, or the generic person glyph. */
export function KiAvatar(props: KiAvatarProps): ReactElement {
  const { src, initials, label, size, counter, status, testID } = resolveKiAvatarProps(props);
  const theme = useComponentTheme('ki-avatar');
  const { direction, tokens } = theme;
  const step = avatarSize(size);
  const extent = avatarExtent(step, theme);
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
      style={{
        direction,
        alignSelf: 'flex-start',
        alignItems: 'flex-end',
        flexDirection: 'column-reverse',
      }}
      focusable={false}
    >
      <View
        {...accessibleGraphic(label)}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          width: extent,
          height: extent,
          borderRadius: tokens['ki-avatar-radius'],
          borderColor: tokens['ki-avatar-border-color'],
          borderWidth: tokens['ki-avatar-border-width'],
          backgroundColor: tokens['ki-avatar-bg'],
          overflow: 'hidden',
        }}
      >
        <AvatarContent key={src} src={src} initials={initials} size={step} extent={extent} />
      </View>
      {counter != null && (
        <View
          pointerEvents="none"
          {...hidden}
          style={{
            position: dot ? 'absolute' : undefined,
            bottom: dot ? counterInset : undefined,
            end: dot ? counterInset : undefined,
            marginBottom: dot
              ? undefined
              : -Math.max(
                  zero,
                  (extent * (1 - Math.SQRT1_2)) / 2 -
                    ((theme as KimenTheme).tokens['ki-counter-ring-width'] ?? zero),
                ),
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
