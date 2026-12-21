import '#kimen-glyph/circle-alert';
import { DecorativeGlyph } from './decorative-glyph.js';
import { useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode, RefObject } from 'react';
import { Platform, Text, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { useAnnouncement } from './activity.js';
import { fieldPassiveFocus } from './passive-focus.js';
import { useComponentTheme } from './theme-context.js';

export function useFieldError(customError: string | undefined) {
  const [withdrawn, setWithdrawn] = useState<string>();
  const [previous, setPrevious] = useState(customError);
  if (previous !== customError) {
    setPrevious(customError);
    setWithdrawn(undefined);
  }
  return {
    error: customError !== withdrawn ? fieldHint(customError) : undefined,
    withdraw: () => {
      setWithdrawn(customError);
    },
  };
}

export function fieldHint(...parts: (string | undefined)[]): string | undefined {
  return (
    parts
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(' · ') || undefined
  );
}

export function fieldName(
  label: string,
  instruction: string | undefined,
  question?: string,
): string {
  const prompt = question?.trim();
  const name = prompt ? [prompt, label.trim()].filter(Boolean).join(' ') : label;
  return instruction ? `${name} ${instruction}` : name;
}

export function FieldMessage({
  help,
  error,
  count,
  over = false,
}: {
  readonly help?: string | undefined;
  readonly error?: string | undefined;
  readonly count?: string | undefined;
  readonly over?: boolean;
}): ReactElement | null {
  const { tokens, boldText, typography } = useComponentTheme();
  const text = fieldHint(error) ?? fieldHint(help);
  useAnnouncement(error?.trim());
  const ink = tokens[error ? 'ki-text-danger-high-em' : 'ki-text-supporting'];
  return text || count ? (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: tokens['ki-layout-spacing-xs'],
      }}
    >
      {error && text && (
        <DecorativeGlyph
          name="circle-alert"
          size={tokens['ki-glyph-size-sm']}
          ink={ink}
          strokeWidth={tokens['ki-glyph-stroke-width']}
        />
      )}
      {text && (
        <Text
          style={{
            ...typography['body-1'],
            color: ink,
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : typography['body-1'].fontWeight,
            flexShrink: 1,
            flexGrow: 1,
          }}
        >
          {text}
        </Text>
      )}
      {count && (
        <Text
          style={{
            ...typography['caption-1'],
            marginStart: 'auto',
            flexShrink: 1,
            color: tokens[over ? 'ki-text-danger-high-em' : 'ki-text-supporting'],
          }}
        >
          {count}
        </Text>
      )}
    </View>
  ) : null;
}

export function FieldGroupLabel({
  target,
  role,
  label,
  accessibilityLabel = label,
  hidden,
  disabled,
  hint,
  labelDetail,
  labelDetailGap,
  style,
}: {
  readonly accessibilityLabel?: string;
  readonly target?: RefObject<ComponentRef<typeof View> | null>;
  readonly role: 'group' | 'radiogroup';
  readonly label: string;
  readonly hidden: boolean;
  readonly disabled: boolean;
  readonly hint?: string | undefined;
  readonly labelDetail?: ReactElement | undefined;
  readonly labelDetailGap?: number;
  readonly style?: TextStyle;
}): ReactElement {
  return (
    <View
      ref={target}
      {...fieldPassiveFocus(Platform.OS)}
      role={role}
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={hint}
      style={
        !hidden && labelDetail
          ? { flexDirection: 'row', flexWrap: 'wrap', gap: labelDetailGap }
          : undefined
      }
    >
      {!hidden && (
        <Text accessible={false} importantForAccessibility="no" style={style}>
          {label}
        </Text>
      )}
      {!hidden && labelDetail}
    </View>
  );
}

export function FieldAffix({
  children,
  style,
}: {
  readonly children: ReactNode;
  readonly style?: ViewStyle | undefined;
}): ReactElement | null {
  const { tokens, typography } = useComponentTheme();
  if (children === null || children === undefined || children === false) return null;
  return (
    <View style={{ flexShrink: 1, ...style }}>
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text style={{ ...typography['body-1'], color: tokens['ki-text-med-em'] }}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );
}
