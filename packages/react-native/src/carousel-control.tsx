import { useRef, useState } from 'react';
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
  const pressedAction = useRef<(() => void) | null>(null);
  const target = Math.max(tokens['ki-carousel-control-size'], tokens['ki-layout-touch-target']);
  function activate(action: () => void) {
    if (!disabled) action();
  }
  return (
    <Pressable
      {...disabledAndroidFocus(disabled)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onAccessibilityTap={() => {
        activate(onActivate);
      }}
      onPress={() => {
        const action = pressedAction.current ?? onActivate;
        pressedAction.current = null;
        activate(action);
      }}
      onPressIn={() => {
        pressedAction.current = onActivate;
      }}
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
            pressed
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
              !pressed && hovered && theme !== 'material3'
                ? 'ki-surface-s1'
                : 'ki-carousel-control-bg'
            ],
          borderRadius: tokens['ki-carousel-control-radius'],
          borderColor: border,
          borderWidth: tokens['ki-layout-border-width'],
          boxShadow: [...tokens['ki-carousel-control-shadow']],
          outlineColor: focused || pressed ? tokens['ki-focus-ring-color'] : undefined,
          outlineWidth: focused || pressed ? tokens['ki-focus-ring-width'] : undefined,
          outlineOffset: focused || pressed ? tokens['ki-focus-ring-offset'] : undefined,
        };
      }}
    >
      {({ pressed }) =>
        glyph ? (
          <View
            style={{
              transform:
                pressed && !reducedMotion
                  ? [...tokens['ki-carousel-control-icon-press-transform']]
                  : undefined,
            }}
          >
            <DecorativeGlyph
              name={glyph}
              size={tokens['ki-carousel-control-icon-size']}
              ink={
                tokens[
                  !pressed && hovered && theme !== 'material3'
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
              color: tokens['ki-carousel-control-fg'],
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
