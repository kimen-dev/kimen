import '#kimen-glyph/check';
import { useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import type { TextProps } from 'react-native';

import { formInk, formPressed } from './form-contrast.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { overlayTextRuns, plainSlotText } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';

interface ChoiceRowProps {
  testID?: string | undefined;
  readonly label?: string | undefined;
  readonly description?: string | undefined;
  readonly leading?: ReactNode;
  /** Status content after the label. It is spoken as the row's hint, never as its name. */
  readonly trailing?: ReactNode;
  readonly children?: ReactNode;
  readonly hideCaption?: boolean | undefined;
  readonly renderCaption?: ((props: TextProps) => ReactElement) | undefined;
  readonly selected?: boolean;
  readonly highlighted?: boolean;
  readonly disabled?: boolean;
  readonly surface?: string | undefined;
  readonly pressedFill?: string | undefined;
  readonly selectedFill?: string | undefined;
  readonly selectedInk?: string | undefined;
  readonly target?: Ref<OverlayFocusTarget> | undefined;
  readonly onActivate: () => void;
}

export function ChoiceRow({
  label,
  description,
  leading,
  trailing,
  children,
  hideCaption,
  renderCaption,
  selected = false,
  highlighted = false,
  disabled = false,
  surface,
  pressedFill,
  selectedFill,
  selectedInk,
  target,
  onActivate,
  testID,
}: ChoiceRowProps): ReactElement {
  const { tokens, typography, direction, boldText } = useComponentTheme();
  const [focused, setFocused] = useState(false);
  const panel = surface ?? tokens['ki-surface-raised'];
  const rest = tokens['ki-surface-transparent'];
  const active = tokens['ki-surface-s2'];
  const resting = highlighted
    ? active
    : ((selected && !disabled ? selectedFill : undefined) ?? rest);
  const press = formPressed(tokens, resting, pressedFill ?? active, panel);
  const marks = formInk(tokens, tokens['ki-text-high-em'], [panel, active, press]);
  const indicator = formInk(tokens, tokens['ki-focus-ring-color'], [panel, active, press]);
  const activate = () => {
    if (!disabled) onActivate();
  };

  const trailingText = trailing == null ? '' : plainSlotText(trailing).trim();
  const hint = trailingText ? [description, trailingText].filter(Boolean).join('. ') : description;

  const captionProps = {
    accessibilityElementsHidden: hideCaption,
    importantForAccessibility: hideCaption ? ('no-hide-descendants' as const) : undefined,
    style: {
      ...typography['body-1'],
      fontWeight: boldText
        ? tokens['ki-typography-weight-body-bold']
        : typography['body-1'].fontWeight,
      color: disabled
        ? tokens['ki-text-base-em']
        : ((selected ? selectedInk : undefined) ?? tokens['ki-text-high-em']),
    },
    children: children ?? label,
  };

  return (
    <Pressable
      testID={testID}
      ref={target}
      accessible={Platform.OS !== 'android' || !disabled}
      screenReaderFocusable={disabled && Platform.OS === 'android'}
      importantForAccessibility="yes"
      focusable={!disabled}
      role="option"
      accessibilityLabel={label}
      accessibilityHint={hint}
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
        backgroundColor: pressed ? press : resting,
        borderStartWidth: tokens['ki-focus-ring-width'],
        borderStartColor: highlighted ? indicator : rest,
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
        {renderCaption ? renderCaption(captionProps) : <Text {...captionProps} />}
        {description && (
          <Text style={{ ...typography['caption-1'], color: tokens['ki-text-med-em'] }}>
            {description}
          </Text>
        )}
      </View>
      {trailing != null && (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {trailing}
        </View>
      )}
      {selected && (
        <DecorativeGlyph
          name="check"
          size={tokens['ki-glyph-size-sm']}
          ink={marks}
          strokeWidth={tokens['ki-control-border-width']}
        />
      )}
    </Pressable>
  );
}
