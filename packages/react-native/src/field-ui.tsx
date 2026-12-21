import { useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode, RefObject } from 'react';
import { Platform, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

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
  errorMark,
}: {
  readonly errorMark?: ReactNode;
  readonly help?: string | undefined;
  readonly error?: string | undefined;
}): ReactElement | null {
  const { tokens, boldText, typography } = useComponentTheme();
  const text = fieldHint(error) ?? fieldHint(help);
  useAnnouncement(error?.trim());
  if (!text) return null;
  const message = (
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
  );
  return error && errorMark ? (
    <View
      style={{
        flexDirection: 'row',
        flexShrink: 1,
        alignItems: 'center',
        gap: tokens['ki-layout-spacing-xs'],
      }}
    >
      {errorMark}
      {message}
    </View>
  ) : (
    message
  );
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
