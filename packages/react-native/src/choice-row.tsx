import '#kimen-glyph/check';
import { useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';

interface ChoiceRowProps {
  readonly label: string;
  readonly description?: string | undefined;
  readonly leading?: ReactNode;
  readonly children?: ReactNode;
  readonly selected?: boolean;
  readonly highlighted?: boolean;
  readonly disabled?: boolean;
  readonly target?: Ref<OverlayFocusTarget> | undefined;
  readonly onActivate: () => void;
}

export function ChoiceRow({
  label,
  description,
  leading,
  children,
  selected = false,
  highlighted = false,
  disabled = false,
  target,
  onActivate,
}: ChoiceRowProps): ReactElement {
  const { tokens, typography, direction, boldText } = useComponentTheme();
  const [focused, setFocused] = useState(false);
  const activate = () => {
    if (!disabled) onActivate();
  };

  return (
    <Pressable
      ref={target}
      accessible={Platform.OS !== 'android' || !disabled}
      screenReaderFocusable={disabled && Platform.OS === 'android'}
      importantForAccessibility="yes"
      focusable={!disabled}
      role="option"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPress={activate}
      onAccessibilityTap={activate}
      style={({ pressed }) => ({
        direction,
        flexDirection: 'row',
        alignItems: 'center',
        gap: tokens['ki-layout-spacing-sm'],
        minHeight: tokens['ki-control-size-touch'],
        minWidth: tokens['ki-control-size-touch'],
        borderRadius: tokens['ki-control-radius-item'],
        paddingStart: tokens['ki-layout-spacing-sm'],
        paddingEnd: tokens['ki-layout-spacing-sm'],
        backgroundColor:
          tokens[pressed || highlighted ? 'ki-surface-s2' : 'ki-surface-transparent'],
        outlineColor: focused && !disabled ? tokens['ki-focus-ring-color'] : undefined,
        outlineWidth: focused && !disabled ? tokens['ki-focus-ring-width'] : undefined,
        outlineOffset: focused && !disabled ? tokens['ki-focus-ring-offset'] : undefined,
      })}
    >
      {leading != null && (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {overlayTextRuns(leading).map((run, index) =>
            typeof run === 'string' ? <Text key={index}>{run}</Text> : run.node,
          )}
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text
          style={{
            ...typography['body-1'],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : typography['body-1'].fontWeight,
            color: tokens[disabled ? 'ki-text-base-em' : 'ki-text-high-em'],
          }}
        >
          {children ?? label}
        </Text>
        {description && (
          <Text style={{ ...typography['caption-1'], color: tokens['ki-text-med-em'] }}>
            {description}
          </Text>
        )}
      </View>
      {selected && (
        <DecorativeGlyph
          name="check"
          size={tokens['ki-glyph-size-sm']}
          ink={tokens['ki-text-high-em']}
          strokeWidth={tokens['ki-control-border-width']}
        />
      )}
    </Pressable>
  );
}
