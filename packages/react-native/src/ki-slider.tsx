import type { ComponentRef } from 'react';
import { useAuthoredField, useFormDisabled } from './form-controller.js';
import {
  formatSlider,
  moveBySteps,
  normalizeScale,
  readSelection,
  scaleFraction,
  snapValue,
} from '#kimen-shared/ki-slider-math';
import type { SliderSelection } from '#kimen-shared/ki-slider-math';
import {
  beginSliderDrag,
  serializeSlider,
  sliderChanged,
  sliderDragCandidate,
  updateSliderThumb,
} from '#kimen-shared/ki-slider-transition';
import type { SliderThumb } from '#kimen-shared/ki-slider-transition';
import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, Text, View } from 'react-native';
import type { GestureResponderEvent, LayoutChangeEvent, ViewStyle } from 'react-native';

import { adjustableValue } from './adjustable-value.js';
import { FieldMessage } from './field-ui.js';
import { formContrast, formInk } from './form-contrast.js';
import { FormFocusRing } from './form-focus-ring.js';
import { resolveKiSliderProps } from './generated/ki-slider.js';
import type { KiSliderProps } from './generated/ki-slider.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSliderProps } from './generated/ki-slider.js';

type Drag = ReturnType<typeof beginSliderDrag> & {
  origin: number;
  position: number;
  current: SliderSelection;
  hostValue: KiSliderProps['value'];
};

const percent = (fraction: number): `${number}%` => `${String(fraction * 100)}%` as `${number}%`;
const defaults = resolveKiSliderProps({});

export function KiSlider(props: KiSliderProps): ReactElement {
  const options = resolveKiSliderProps(props);
  const { tokens, direction, typography } = useComponentTheme('ki-slider');
  const localized = useLocalizer('ki-slider');
  const disabled = useFormDisabled(options.disabled);
  const initial = useRef(options.defaultValue);
  const formTarget = useRef<ComponentRef<typeof View>>(null);
  const [picked, setPicked] = useState(initial.current);
  const [draft, setDraft] = useState<Drag>();
  const [focused, setFocused] = useState<SliderThumb>();
  const length = useRef(0);
  const drag = useRef<Drag>(null);
  const scale = normalizeScale(options.min, options.max, options.step);
  const vertical = options.orientation === 'vertical';
  const backwards = vertical || direction === 'rtl';
  const source = options.value ?? picked;
  const authored = readSelection(source, options.range, scale);
  const followsGesture = (active: Drag) =>
    active.hostValue === options.value ||
    (options.value !== undefined && !sliderChanged(authored, active.current));
  const selection = draft && followsGesture(draft) ? draft.current : authored;
  useLayoutEffect(() => {
    if (drag.current && (disabled || !followsGesture(drag.current))) {
      drag.current = null;
      setDraft(undefined);
    }
  });
  const formatter = formatSlider(options.lang, options.format, options.currency);
  const zero = tokens['ki-layout-spacing-zero'];
  const target = Math.max(tokens['ki-slider-coarse-target'], tokens['ki-control-size-touch']);
  const thumbSize = tokens['ki-slider-thumb-size'];
  const rail = tokens['ki-slider-track-height'];
  const authoredLabel = options.label?.trim() ?? '';
  const label = localized(
    'label',
    authoredLabel.length > 0 ? authoredLabel : (defaults.label ?? ''),
  );
  const low = scaleFraction(selection[0], scale);
  const high = scaleFraction(selection[1], scale);
  const centered = options.centered && !options.range;
  const start = options.range ? low : centered ? Math.min(low, 0.5) : 0;
  const end = centered ? Math.max(low, 0.5) : high;
  const span = scale.min === scale.max ? zero : end - start;
  const marks = Number.isFinite(options.marks)
    ? Math.max(0, Math.min(100, Math.floor(options.marks)))
    : 0;

  const track = tokens['ki-slider-track-bg'];
  const fill = disabled ? track : tokens['ki-slider-fill-bg'];
  const pageSurface = tokens['ki-surface-s0'];
  const railSurfaces = [
    pageSurface,
    tokens['ki-surface-s1'],
    tokens['ki-surface-s2'],
    tokens['ki-surface-raised'],
  ];
  const trackEdge =
    disabled || railSurfaces.every((surface) => formContrast(track, surface, pageSurface) >= 3)
      ? undefined
      : formInk(tokens, tokens['ki-outline-control'], [track, ...railSurfaces]);
  const fillEdge = disabled ? undefined : formInk(tokens, fill, track);

  function markInk(position: number): string {
    return formInk(
      tokens,
      tokens['ki-slider-mark-bg'],
      position >= start && position <= end ? fill : track,
    );
  }

  const pending = useRef<{ value: ReturnType<typeof serializeSlider> }>(null);
  const field = useAuthoredField({
    name: options.name,
    label,
    target: formTarget,
    disabled,
    value: serializeSlider(selection, options.range),
    reset: () => {
      pending.current = null;
      drag.current = null;
      setDraft(undefined);
      if (options.value === undefined) setPicked(initial.current);
    },
  });
  useLayoutEffect(() => {
    const detail = pending.current;
    pending.current = null;
    if (detail) options.onChange?.(detail);
  });

  function emitInput(next: SliderSelection) {
    options.onInput?.({ value: serializeSlider(next, options.range) });
  }

  function commit(next: SliderSelection) {
    const value = serializeSlider(next, options.range);
    if (options.value !== undefined) options.onChange?.({ value });
    else {
      pending.current = { value };
      setPicked(value);
    }
  }

  function preview(active: Drag, position: number) {
    const candidate = sliderDragCandidate(position, active.offset, scale);
    if (active.chooseDirection && snapValue(candidate, scale) !== active.start[0]) {
      active.thumb = candidate < active.start[0] ? 0 : 1;
      active.chooseDirection = false;
    }
    const next = updateSliderThumb(active.current, active.thumb, candidate, options.range, scale);
    if (!sliderChanged(active.current, next)) return;
    active.current = options.range ? next : [next[0], next[0]];
    setDraft({ ...active });
    emitInput(active.current);
  }

  function page(event: GestureResponderEvent) {
    return vertical ? event.nativeEvent.pageY : event.nativeEvent.pageX;
  }

  function grant(event: GestureResponderEvent, thumb?: SliderThumb) {
    if (disabled || length.current <= 0 || drag.current) return;
    const local = vertical ? event.nativeEvent.locationY : event.nativeEvent.locationX;
    const ratio = local / length.current;
    const position =
      thumb === undefined
        ? backwards
          ? 1 - ratio
          : ratio
        : scaleFraction(selection[thumb], scale);
    const state = beginSliderDrag(selection, position, thumb !== undefined, options.range, scale);
    const active: Drag = {
      ...state,
      thumb: thumb ?? state.thumb,
      origin: page(event),
      position,
      current: selection,
      hostValue: options.value,
    };
    drag.current = active;
    setDraft({ ...active });
    if (thumb === undefined) preview(active, position);
  }

  function move(event: GestureResponderEvent) {
    const active = drag.current;
    if (!active || !followsGesture(active) || disabled || length.current <= 0) return;
    const distance = (page(event) - active.origin) / length.current;
    preview(active, active.position + (backwards ? -distance : distance));
  }

  function endDrag(cancelled: boolean) {
    const active = drag.current;
    drag.current = null;
    setDraft(undefined);
    if (active === null || !followsGesture(active) || !sliderChanged(active.start, active.current))
      return;
    if (cancelled || disabled) emitInput(active.start);
    else commit(active.current);
  }

  function adjust(thumb: SliderThumb, steps: number) {
    if (disabled || drag.current) return;
    const next = updateSliderThumb(
      selection,
      thumb,
      moveBySteps(selection[thumb], steps, scale),
      options.range,
      scale,
    );
    if (!sliderChanged(selection, next)) return;
    emitInput(next);
    commit(next);
  }

  function responder(thumb?: SliderThumb) {
    return {
      onStartShouldSetResponder: () => !disabled,
      onResponderGrant: (event: GestureResponderEvent) => {
        grant(event, thumb);
      },
      onResponderMove: move,
      onResponderRelease: () => {
        endDrag(false);
      },
      onResponderTerminate: () => {
        endDrag(true);
      },
    };
  }

  function place(position: number): ViewStyle {
    return vertical ? { bottom: percent(position) } : { start: percent(position) };
  }

  function thumb(index: SliderThumb) {
    const value = selection[index];
    const pressed = draft?.thumb === index;
    const grip =
      tokens[
        disabled ? 'ki-slider-thumb-disabled-bg' : pressed ? 'ki-surface-s2' : 'ki-slider-thumb-bg'
      ];
    const border = disabled
      ? tokens['ki-slider-thumb-disabled-border']
      : formInk(tokens, tokens['ki-slider-thumb-border'], grip);

    const authoredSuffix =
      (index === 0 ? options.minimumLabel : options.maximumLabel)?.trim() ?? '';
    const defaultSuffix = index === 0 ? defaults.minimumLabel : defaults.maximumLabel;
    const suffix = localized(
      index === 0 ? 'minimumLabel' : 'maximumLabel',
      authoredSuffix.length > 0 ? authoredSuffix : (defaultSuffix ?? ''),
    );

    return (
      <View
        ref={index === 0 ? formTarget : undefined}
        onLayout={index === 0 ? field.onLayout : undefined}
        {...responder(index)}
        accessible={Platform.OS !== 'android' || !disabled}
        screenReaderFocusable={disabled && Platform.OS === 'android'}
        importantForAccessibility="yes"
        focusable={!disabled}
        accessibilityRole="adjustable"
        accessibilityLabel={options.range ? `${label} ${suffix}` : label}
        accessibilityHint={options.helpText}
        accessibilityState={{ disabled: disabled }}
        accessibilityValue={adjustableValue(
          {
            min: index === 1 ? selection[0] : scale.min,
            max: options.range && index === 0 ? selection[1] : scale.max,
            now: value,
            text: formatter.format(value),
          },
          scale,
        )}
        accessibilityActions={disabled ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'increment') adjust(index, 1);
          if (actionName === 'decrement') adjust(index, -1);
        }}
        onFocus={() => {
          setFocused(index);
        }}
        onBlur={() => {
          setFocused(undefined);
        }}
        style={{
          ...place(scaleFraction(value, scale)),
          position: 'absolute',
          width: target,
          height: target,
          marginStart: vertical ? zero : -target / 2,
          marginBottom: vertical ? -target / 2 : zero,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          pointerEvents="none"
          style={{
            width: thumbSize,
            height: thumbSize,
            borderRadius: tokens['ki-slider-thumb-radius'],
            borderWidth: tokens['ki-slider-thumb-border-width'],
            backgroundColor: grip,
            borderColor: border,
            boxShadow:
              disabled || (Platform.OS === 'android' && Platform.Version < 28)
                ? undefined
                : [...tokens['ki-slider-thumb-shadow']],
          }}
        >
          {focused === index && !disabled && (
            <FormFocusRing tokens={tokens} radius={tokens['ki-slider-thumb-radius']} />
          )}
        </View>
      </View>
    );
  }

  return (
    <View testID={options.testID} style={{ direction, gap: tokens['ki-slider-gap'] }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: tokens['ki-slider-gap'],
        }}
      >
        <Text
          accessibilityState={disabled ? { disabled } : undefined}
          style={{
            ...typography['body-1'],
            color: tokens[disabled ? 'ki-text-base-em' : 'ki-slider-label-fg'],
            flexShrink: 1,
          }}
        >
          {label}
        </Text>
        <Text
          accessibilityState={disabled ? { disabled } : undefined}
          style={{
            ...typography['body-1'],
            color: tokens[disabled ? 'ki-text-base-em' : 'ki-slider-text-fg'],
            flexShrink: 1,
          }}
        >
          {options.range
            ? `${formatter.format(selection[0])} – ${formatter.format(selection[1])}`
            : formatter.format(selection[0])}
        </Text>
      </View>
      <View
        onLayout={({ nativeEvent }: LayoutChangeEvent) => {
          length.current = vertical ? nativeEvent.layout.height : nativeEvent.layout.width;
        }}
        style={{
          width: vertical ? target : undefined,
          height: vertical ? tokens['ki-slider-vertical-length'] : target,
          marginStart: vertical ? zero : target / 2,
          marginEnd: vertical ? zero : target / 2,
          marginTop: vertical ? target / 2 : zero,
          marginBottom: vertical ? target / 2 : zero,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          {...responder()}
          style={{
            position: 'absolute',
            top: zero,
            bottom: zero,
            start: zero,
            end: zero,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            pointerEvents="none"
            style={{
              width: vertical ? rail : percent(1),
              height: vertical ? percent(1) : rail,
              borderRadius: tokens['ki-slider-radius'],
              backgroundColor: track,
              borderColor: trackEdge,
              borderWidth: trackEdge ? tokens['ki-control-border-width'] : undefined,
            }}
          >
            <View
              style={{
                ...place(start),
                position: 'absolute',
                width: vertical ? rail : percent(span),
                height: vertical ? percent(span) : rail,
                borderRadius: tokens['ki-slider-radius'],
                backgroundColor: fill,
                borderColor: fillEdge,
                borderWidth:
                  !fillEdge || fillEdge === fill || span === zero
                    ? undefined
                    : tokens['ki-control-border-width'],
              }}
            />
            {Array.from({ length: marks > 0 ? marks + 1 : 0 }, (_, index) => (
              <View
                key={index}
                style={{
                  ...place(index / marks),
                  ...(vertical
                    ? { start: rail + tokens['ki-slider-mark-width'] * 2 }
                    : { top: rail + tokens['ki-slider-mark-width'] * 2 }),
                  position: 'absolute',
                  width: vertical ? rail : tokens['ki-slider-mark-width'],
                  height: vertical ? tokens['ki-slider-mark-width'] : rail,
                  backgroundColor: formInk(tokens, tokens['ki-slider-mark-bg'], railSurfaces),
                }}
              />
            ))}
            {centered && (
              <View
                style={{
                  ...place(0.5),
                  position: 'absolute',
                  width: vertical ? rail : tokens['ki-slider-mark-width'],
                  height: vertical ? tokens['ki-slider-mark-width'] : rail,
                  backgroundColor: markInk(0.5),
                }}
              />
            )}
          </View>
        </View>
        {thumb(0)}
        {options.range && thumb(1)}
      </View>
      <FieldMessage help={options.helpText} />
    </View>
  );
}
