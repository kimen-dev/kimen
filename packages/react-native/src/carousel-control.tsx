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
  onActivate: (shownLabel: string) => void;
  pause: () => void;
}) {
  const { reducedMotion, tokens } = useComponentTheme('ki-carousel');
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const pressedLabel = useRef<string | null>(null);
  const target = Math.max(tokens['ki-carousel-control-size'], tokens['ki-layout-touch-target']);
  const ink = tokens['ki-carousel-control-fg'];
  function activate(shownLabel: string) {
    if (!disabled) onActivate(shownLabel);
  }
  return (
    <Pressable
      {...disabledAndroidFocus(disabled)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onAccessibilityTap={() => {
        activate(label);
      }}
      onPress={() => {
        const shownLabel = pressedLabel.current ?? label;
        pressedLabel.current = null;
        activate(shownLabel);
      }}
      onPressIn={() => {
        pressedLabel.current = label;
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
          tokens[pressed ? 'ki-carousel-control-active-border' : 'ki-carousel-control-border'];
        return {
          minHeight: target,
          minWidth: target,
          alignItems: 'center',
          justifyContent: 'center',
          paddingInline: tokens['ki-layout-spacing-xs'],
          backgroundColor: tokens['ki-carousel-control-bg'],
          borderRadius: tokens['ki-carousel-control-radius'],
          borderColor: hovered ? tokens['ki-outline-control'] : border,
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
              ink={ink}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          </View>
        ) : (
          <Text style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>{label}</Text>
        )
      }
    </Pressable>
  );
}
