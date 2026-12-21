import '#kimen-glyph/check';
import '#kimen-glyph/x';
import { chipActivation, chipType } from '#kimen-shared/ki-chip-activation';
import { use, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { ChipGroupItemContext } from './chip-group-context.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { FormFocusRing } from './form-focus-ring.js';
import type { resolveKiChipProps } from './generated/ki-chip.js';
import { useLocalizer } from './locale-text.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';

export function ChipControl({
  options,
  label,
}: {
  options: ReturnType<typeof resolveKiChipProps>;
  label: string;
}): ReactElement | null {
  const { tokens, direction, boldText, reducedMotion, fontScale } = useComponentTheme('ki-chip');
  const localized = useLocalizer('ki-chip');
  const group = use(ChipGroupItemContext);
  const [picked, setPicked] = useState(options.selected);
  const [removed, setRemoved] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState<'pill' | 'remove'>();
  const kind = chipType(options.type ?? group?.type);
  const input = kind === 'input';
  const selected = kind === 'filter' && (options.provided.selected ? options.selected : picked);
  const removable = input && options.removable;
  const target = tokens['ki-control-size-touch'];
  const disabled = options.disabled;
  const Grip = group?.Grip;
  const small = options.size === 'sm';
  const height = tokens[small ? 'ki-chip-height-sm' : 'ki-chip-height'];
  const lineHeight = tokens[small ? 'ki-chip-line-height-sm' : 'ki-chip-line-height'];
  const zero = tokens['ki-layout-spacing-zero'];
  const inline = tokens[small ? 'ki-chip-inset-sm' : 'ki-chip-inset'];
  const radius = tokens[selected ? 'ki-chip-selected-radius' : 'ki-chip-radius'];
  const border = input ? zero : tokens['ki-chip-border-width'];
  const paintHeight = Math.max(height, lineHeight * fontScale + 2 * border);
  // Larger text uses the spare touch-target space before increasing the row height.
  const inset = Math.max(zero, (target - paintHeight) / 2);
  const ink =
    tokens[
      disabled
        ? 'ki-chip-disabled-ink'
        : pressed
          ? 'ki-chip-pressed-fg'
          : input
            ? 'ki-chip-input-fg'
            : selected
              ? 'ki-chip-selected-fg'
              : 'ki-chip-fg'
    ];
  const feedback = {
    onPressIn: () => {
      if (!disabled) setPressed(true);
    },
    onPressOut: () => {
      setPressed(false);
    },
  };
  const pending = useRef<{ selected: boolean }>(null);
  useLayoutEffect(() => {
    const detail = pending.current;
    pending.current = null;
    if (detail) options.onKiChange?.(detail);
  });

  function activate(): void {
    const intent = chipActivation(kind, disabled, selected);
    if (intent?.kind === 'change') {
      const detail = { selected: intent.selected };
      if (options.provided.selected) options.onKiChange?.(detail);
      else {
        pending.current = detail;
        setPicked(intent.selected);
      }
    } else if (intent) {
      options.onKiActivate?.({ value: options.value });
    }
  }

  function remove(): void {
    if (!disabled && options.onKiRemove?.({ value: options.value }) !== false) {
      setRemoved(true);
      group?.removed();
    }
  }

  function focusRing(control: typeof focused, radius: number) {
    return focused === control && !disabled ? (
      <FormFocusRing tokens={tokens} radius={radius} />
    ) : null;
  }

  function glyph(name: string, ink: string) {
    return (
      <DecorativeGlyph
        name={name}
        size={tokens['ki-chip-icon-size']}
        ink={ink}
        strokeWidth={tokens['ki-control-border-width']}
      />
    );
  }

  function content(ink: string) {
    return (
      <>
        {selected ? (
          glyph('check', ink)
        ) : options.start == null ? null : (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {overlayTextRuns(options.start).map((run, index) =>
              typeof run === 'string' ? <Text key={index}>{run}</Text> : run.node,
            )}
          </View>
        )}
        <Text
          style={{
            color: ink,
            flexShrink: 1,
            fontFamily: tokens['ki-chip-font-family'],
            fontSize: tokens[small ? 'ki-chip-font-size-sm' : 'ki-chip-font-size'],
            lineHeight,
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-chip-font-weight'],
          }}
        >
          {options.children ?? options.label}
        </Text>
      </>
    );
  }

  if (removed) return null;
  const layout = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexShrink: 1,
    minHeight: Math.max(target, paintHeight),
  };
  const paint = {
    borderWidth: border,
    borderRadius: radius,
    borderColor:
      tokens[
        disabled
          ? 'ki-chip-disabled-border'
          : selected
            ? 'ki-chip-selected-border'
            : 'ki-chip-border'
      ],
    backgroundColor:
      tokens[
        pressed && !disabled
          ? 'ki-chip-pressed-bg'
          : input
            ? 'ki-chip-input-bg'
            : selected
              ? 'ki-chip-selected-bg'
              : 'ki-chip-bg'
      ],
    transform:
      pressed && !disabled && !reducedMotion
        ? [{ scale: tokens['ki-motion-scale-pressed'] }]
        : undefined,
  };
  // Grip and remove actions share the compact surface but each keeps its own target.
  const joined = Grip !== undefined || removable;
  const targetStyle = {
    ...layout,
    minWidth: input ? undefined : target,
    paddingVertical: inset,
    paddingStart: joined ? (Grip ? border : inline + border) : undefined,
    paddingEnd: joined ? (removable ? border : inline + border) : undefined,
  };
  const pillStyle = {
    ...layout,
    minHeight: joined ? undefined : paintHeight,
    minWidth: joined || input ? undefined : target,
    gap: tokens['ki-chip-gap'],
    paddingStart: joined ? undefined : inline,
    paddingEnd: joined ? undefined : inline,
    ...(joined ? { backgroundColor: paint.backgroundColor } : paint),
  };
  const pill = <View style={pillStyle}>{content(ink)}</View>;
  return (
    <View testID={options.testID} style={{ direction, ...layout, alignSelf: 'flex-start' }}>
      {joined && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: inset,
            bottom: inset,
            start: zero,
            end: zero,
            ...paint,
          }}
        />
      )}
      {Grip && (
        <Grip
          label={label}
          reorderLabel={localized('reorderLabel', options.reorderLabel)}
          reorderHelp={localized('reorderHelp', options.reorderHelp)}
          actionRef={input && !removable ? group.actionRef : undefined}
          onPressedChange={setPressed}
        />
      )}
      {input ? (
        <View style={targetStyle}>{pill}</View>
      ) : (
        <Pressable
          ref={group?.actionRef}
          accessible={Platform.OS !== 'android' || !disabled}
          screenReaderFocusable={disabled && Platform.OS === 'android'}
          importantForAccessibility="yes"
          focusable={!disabled}
          accessibilityRole={kind === 'filter' ? 'togglebutton' : 'button'}
          accessibilityState={{ disabled, checked: kind === 'filter' ? selected : undefined }}
          accessibilityLabel={label}
          disabled={disabled}
          onPress={activate}
          onAccessibilityTap={activate}
          {...feedback}
          onFocus={() => {
            setFocused('pill');
          }}
          onBlur={() => {
            setFocused(undefined);
          }}
          style={targetStyle}
        >
          {pill}
          {focusRing('pill', radius)}
        </Pressable>
      )}
      {removable && (
        <Pressable
          ref={group?.actionRef}
          accessible={Platform.OS !== 'android' || !disabled}
          screenReaderFocusable={disabled && Platform.OS === 'android'}
          importantForAccessibility="yes"
          focusable={!disabled}
          accessibilityRole="button"
          accessibilityLabel={
            options.removeAriaLabel ??
            `${localized('removeLabel', options.removeLabel)} ${label}`.trim()
          }
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={remove}
          {...feedback}
          onAccessibilityTap={remove}
          onFocus={() => {
            setFocused('remove');
          }}
          onBlur={() => {
            setFocused(undefined);
          }}
          style={{
            minWidth: target,
            minHeight: target,
            borderRadius: radius,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {glyph(
            'x',
            tokens[
              disabled
                ? 'ki-chip-disabled-ink'
                : pressed
                  ? 'ki-chip-pressed-fg'
                  : 'ki-chip-remove-fg'
            ],
          )}
          {focusRing('remove', radius)}
        </Pressable>
      )}
    </View>
  );
}
