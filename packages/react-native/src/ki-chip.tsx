import '#kimen-glyph/check';
import '#kimen-glyph/x';
import '#kimen-glyph/grip-vertical';
import { chipActivation, chipType } from '#kimen-shared/ki-chip-activation';
import { use, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { readAccessibleContent } from './accessible-name.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { ChipGroupItemContext } from './chip-group-context.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { FormFocusRing } from './form-focus-ring.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import type { KiChipProps } from './generated/ki-chip.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiChipProps } from './generated/ki-chip.js';

export function KiChip(props: KiChipProps): ReactElement | null {
  const options = resolveKiChipProps(props);
  const { tokens, direction, boldText } = useComponentTheme('ki-chip');
  const group = use(ChipGroupItemContext);
  const [picked, setPicked] = useState(options.selected);
  const [removed, setRemoved] = useState(false);
  const [focused, setFocused] = useState<'pill' | 'remove' | 'move'>();
  const kind = chipType(options.type ?? group?.type);
  const input = kind === 'input';
  const selected = kind === 'filter' && (options.provided.selected ? options.selected : picked);
  const removable = input && options.removable;
  const label = readAccessibleContent(options.children).text || options.value;
  const target = tokens['ki-control-size-touch'];
  const disabled = options.disabled;
  const actions = [
    ...(group?.moveEarlierLabel ? [{ name: 'previous', label: group.moveEarlierLabel }] : []),
    ...(group?.moveLaterLabel ? [{ name: 'next', label: group.moveLaterLabel }] : []),
  ];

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
            fontSize: tokens[options.size === 'sm' ? 'ki-chip-font-size-sm' : 'ki-chip-font-size'],
            lineHeight:
              tokens[options.size === 'sm' ? 'ki-chip-line-height-sm' : 'ki-chip-line-height'],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-chip-font-weight'],
          }}
        >
          {options.children}
        </Text>
      </>
    );
  }

  if (removed) return null;
  const paint: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: tokens['ki-chip-gap'],
    paddingInline: tokens[options.size === 'sm' ? 'ki-chip-inset-sm' : 'ki-chip-inset'],
    borderWidth: tokens['ki-chip-border-width'],
    borderRadius: tokens[selected ? 'ki-chip-selected-radius' : 'ki-chip-radius'],
    borderColor:
      tokens[
        disabled
          ? 'ki-chip-disabled-border'
          : selected
            ? 'ki-chip-selected-border'
            : 'ki-chip-border'
      ],
    minHeight: target,
  };
  return (
    <View style={{ direction, flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
      {actions.length > 0 && !disabled && (
        <Pressable
          ref={input && !removable ? group?.actionRef : undefined}
          accessibilityRole="button"
          accessibilityLabel={`${options.reorderLabel} ${label}`}
          accessibilityHint={options.reorderHelp}
          accessibilityActions={actions}
          onAccessibilityAction={({ nativeEvent: { actionName } }) => {
            if (actionName === 'next' || actionName === 'previous') group?.move(actionName, label);
          }}
          onFocus={() => {
            setFocused('move');
          }}
          onBlur={() => {
            setFocused(undefined);
          }}
          style={{
            minWidth: target,
            minHeight: target,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {glyph('grip-vertical', tokens['ki-chip-fg'])}
          {focusRing('move', tokens['ki-chip-radius'])}
        </Pressable>
      )}
      {input ? (
        <View style={{ ...paint, backgroundColor: tokens['ki-chip-input-bg'] }}>
          {content(tokens[disabled ? 'ki-chip-disabled-ink' : 'ki-chip-input-fg'])}
        </View>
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
          onFocus={() => {
            setFocused('pill');
          }}
          onBlur={() => {
            setFocused(undefined);
          }}
          style={({ pressed }) => ({
            ...paint,
            minWidth: target,
            backgroundColor:
              tokens[
                pressed ? 'ki-chip-pressed-bg' : selected ? 'ki-chip-selected-bg' : 'ki-chip-bg'
              ],
          })}
        >
          {({ pressed }) => (
            <>
              {content(
                tokens[
                  disabled
                    ? 'ki-chip-disabled-ink'
                    : pressed
                      ? 'ki-chip-pressed-fg'
                      : selected
                        ? 'ki-chip-selected-fg'
                        : 'ki-chip-fg'
                ],
              )}
              {focusRing('pill', tokens[selected ? 'ki-chip-selected-radius' : 'ki-chip-radius'])}
            </>
          )}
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
          accessibilityLabel={options.removeAriaLabel ?? `${options.removeLabel} ${label}`.trim()}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={remove}
          onAccessibilityTap={remove}
          onFocus={() => {
            setFocused('remove');
          }}
          onBlur={() => {
            setFocused(undefined);
          }}
          style={({ pressed }) => ({
            minWidth: target,
            minHeight: target,
            borderRadius: tokens['ki-chip-radius'],
            backgroundColor: tokens[pressed ? 'ki-chip-pressed-bg' : 'ki-chip-remove-bg'],
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          {({ pressed }) => (
            <>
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
              {focusRing('remove', tokens['ki-chip-radius'])}
            </>
          )}
        </Pressable>
      )}
    </View>
  );
}

canonicalGenUiViews.set(KiChip, 'ki-chip');
