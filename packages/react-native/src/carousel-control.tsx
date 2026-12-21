import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { DecorativeGlyph } from './decorative-glyph.js';
import { disabledAndroidFocus } from './navigation-accessibility.js';
import { useComponentTheme } from './theme-context.js';

export function CarouselControl({
  label,
  glyph,
  disabled,
  onActivate,
  pause,
}: {
  label: string;
  glyph?: string;
  disabled: boolean;
  onActivate: () => void;
  pause: () => void;
}) {
  const { reducedMotion, theme, tokens } = useComponentTheme('ki-carousel');
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const target = Math.max(tokens['ki-carousel-control-size'], tokens['ki-layout-touch-target']);
  function activate() {
    if (!disabled) onActivate();
  }
  return (
    <Pressable
      {...disabledAndroidFocus(disabled)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onAccessibilityTap={activate}
      onPress={activate}
      onFocus={() => {
        setFocused(true);
        pause();
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onHoverIn={() => {
        setHovered(true);
      }}
      onHoverOut={() => {
        setHovered(false);
      }}
      style={({ pressed }) => {
        const border =
          tokens[
            disabled
              ? 'ki-surface-disabled-med-em'
              : pressed
                ? 'ki-carousel-control-active-border'
                : hovered
                  ? theme === 'material3'
                    ? 'ki-carousel-control-fg'
                    : 'ki-outline-control'
                  : 'ki-carousel-control-border'
          ];
        return {
          minHeight: target,
          minWidth: target,
          alignItems: 'center',
          justifyContent: 'center',
          paddingInline: tokens['ki-layout-spacing-xs'],
          backgroundColor:
            tokens[
              disabled
                ? 'ki-surface-disabled-low-em'
                : !pressed && hovered && theme !== 'material3'
                  ? 'ki-surface-s1'
                  : 'ki-carousel-control-bg'
            ],
          borderRadius: tokens['ki-carousel-control-radius'],
          borderColor: border,
          borderStyle: disabled ? 'dashed' : 'solid',
          borderWidth: tokens['ki-layout-border-width'],
          boxShadow: [
            ...tokens['ki-carousel-control-shadow'],
            ...(focused ? tokens['ki-focus-primary'] : []),
          ],
          transform:
            !disabled && pressed && !reducedMotion
              ? [...tokens['ki-carousel-control-press-transform']]
              : undefined,
          outlineColor:
            focused || (!disabled && pressed) ? tokens['ki-focus-ring-color'] : undefined,
          outlineWidth:
            focused || (!disabled && pressed) ? tokens['ki-focus-ring-width'] : undefined,
          outlineOffset:
            focused || (!disabled && pressed) ? tokens['ki-focus-ring-offset'] : undefined,
        };
      }}
    >
      {({ pressed }) =>
        glyph ? (
          <View
            style={{
              transform:
                !disabled && pressed && !reducedMotion
                  ? [...tokens['ki-carousel-control-icon-press-transform']]
                  : undefined,
            }}
          >
            <DecorativeGlyph
              name={glyph}
              size={tokens['ki-carousel-control-icon-size']}
              ink={
                tokens[
                  disabled
                    ? 'ki-text-base-em'
                    : !pressed && hovered && theme !== 'material3'
                      ? 'ki-text-high-em'
                      : 'ki-carousel-control-fg'
                ]
              }
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          </View>
        ) : (
          <Text
            style={{
              color: tokens[disabled ? 'ki-text-base-em' : 'ki-carousel-control-fg'],
              fontSize: tokens['ki-typography-size-body'],
            }}
          >
            {label}
          </Text>
        )
      }
    </Pressable>
  );
}
