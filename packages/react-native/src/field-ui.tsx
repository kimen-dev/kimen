import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { useAnnouncement } from './activity.js';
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

export function fieldFocusStyle(focused: boolean, color: string, width: number, offset: number) {
  return {
    outlineColor: focused ? color : undefined,
    outlineWidth: focused ? width : undefined,
    outlineOffset: focused ? offset : undefined,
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

export function fieldName(label: string, instruction: string | undefined): string {
  return instruction ? `${label} ${instruction}` : label;
}

export function FieldMessage({
  help,
  error,
}: {
  readonly help?: string | undefined;
  readonly error?: string | undefined;
}): ReactElement | null {
  const { tokens, boldText, typography } = useComponentTheme();
  const text = fieldHint(error) ?? fieldHint(help);
  useAnnouncement(error?.trim());
  return text ? (
    <Text
      style={{
        ...typography['body-1'],
        color: error ? tokens['ki-text-danger-high-em'] : tokens['ki-text-med-em'],
        fontWeight: boldText
          ? tokens['ki-typography-weight-body-bold']
          : typography['body-1'].fontWeight,
        flexShrink: 1,
      }}
    >
      {text}
    </Text>
  ) : null;
}

export function FieldGroupLabel({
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
  readonly role: 'group' | 'radiogroup';
  readonly label: string;
  readonly hidden: boolean;
  readonly disabled: boolean;
  readonly hint?: string | undefined;
  readonly labelDetail?: ReactElement | undefined;
  readonly labelDetailGap?: number;
  readonly style?: TextStyle;
}): ReactElement {
  // On Android, accessible also makes a View hardware-focusable. Keep the
  // heading in TalkBack with an explicit importance instead.
  return (
    <View
      accessible={Platform.OS !== 'android'}
      importantForAccessibility="yes"
      role={role}
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={hint}
      focusable={false}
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

export function FieldAffix({ children }: { readonly children: ReactNode }): ReactElement | null {
  const { tokens, typography } = useComponentTheme();
  if (children === null || children === undefined || children === false) return null;
  return (
    <View style={{ flexShrink: 1 }}>
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text style={{ ...typography['body-1'], color: tokens['ki-text-med-em'] }}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );
}
