import '#kimen-glyph/check';
import {
  appointmentFormats,
  appointmentLabels,
  readSlots,
  schedule,
  supportedZone,
} from '#kimen-shared/ki-time-slot-picker-schedule';
import {
  appointmentDay,
  appointmentFocus,
  appointmentSelection,
  selectedAppointment,
} from '#kimen-shared/ki-time-slot-picker-selection';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef, ReactElement } from 'react';
import { Text, View } from 'react-native';
import { useAnnouncement } from './activity.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { FieldMessage, fieldHint } from './field-ui.js';
import { useKiFormField } from './form-controller.js';
import { resolveKiTimeSlotPickerProps } from './generated/ki-time-slot-picker.js';
import type { KiTimeSlotPickerProps } from './generated/ki-time-slot-picker.js';
import { markInteractive } from './interactive-mark.js';
import { useLocalizer } from './locale-text.js';
import { PickerChoice } from './picker-choice.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTimeSlot, KiTimeSlotPickerProps } from './generated/ki-time-slot-picker.js';

const { confirmLabel: defaultConfirmLabel, invalidLabel: defaultInvalidLabel } =
  resolveKiTimeSlotPickerProps({});

function supportedLocale(locale: string | undefined): string | undefined {
  try {
    return locale ? Intl.getCanonicalLocales(locale)[0] : undefined;
  } catch {
    return undefined;
  }
}

/** Chooses and confirms an available appointment in the displayed time zone. */
export function KiTimeSlotPicker(props: KiTimeSlotPickerProps): ReactElement {
  const options = resolveKiTimeSlotPickerProps(props);
  const localized = useLocalizer('ki-time-slot-picker');
  const { tokens, typography, direction } = useComponentTheme('ki-time-slot-picker', 'ki-button');
  const target = useRef<ComponentRef<typeof View>>(null);
  const firstSlot = useRef<ComponentRef<typeof View>>(null);
  const controlled = options.provided.value ? options.value : undefined;
  const initial = useRef(options.value);
  const [previous, setPrevious] = useState(controlled);
  const [local, setLocal] = useState(options.value);
  const [browsing, setBrowsing] = useState<string>();
  const [zoneChoice, setZoneChoice] = useState<string>();
  const [previousZone, setPreviousZone] = useState(options.timeZone);
  const [pending, setPending] = useState<{ value: string }>();
  const lastChange = useRef<typeof pending>(undefined);
  if (previous !== controlled) {
    setPrevious(controlled);
    if (controlled === undefined) setLocal(previous ?? initial.current);
    setBrowsing(undefined);
  }
  if (previousZone !== options.timeZone) {
    setPreviousZone(options.timeZone);
    setZoneChoice(undefined);
    setBrowsing(undefined);
  }

  const zone = supportedZone(options.timeZone) ? options.timeZone : 'UTC';
  const zones = [
    ...new Set([
      zone,
      ...options.timeZones
        .split(',')
        .map((item) => item.trim())
        .filter(supportedZone),
    ]),
  ];
  const timeZone = zones.find((item) => item === zoneChoice) ?? zone;
  const locale = supportedLocale(options.locale);
  const days = useMemo(
    () =>
      schedule(options.slots ?? readSlots(options.slotsJson), options.duration, locale, timeZone),
    [options.slots, options.slotsJson, options.duration, locale, timeZone],
  );
  const formats = useMemo(() => appointmentFormats(locale, timeZone), [locale, timeZone]);
  const value = controlled ?? local;
  const selected = selectedAppointment(days, value);
  const selectedDay = selected && days.find(({ slots }) => slots.includes(selected));
  const browsed = days.find(({ id }) => id === browsing);
  const day = browsed ?? appointmentDay(days, value, undefined);
  const slots = day?.slots ?? [];
  const labels = appointmentLabels(slots, formats);
  const first = appointmentFocus(slots, -1, 'first');
  const invalid =
    !selected && (options.required || value)
      ? localized('invalidLabel', fieldHint(options.invalidLabel) ?? defaultInvalidLabel)
      : undefined;
  const { error, onLayout } = useKiFormField({
    name: options.name ?? '',
    label: localized('label', options.label),
    value: selected?.start,
    disabled: options.disabled,
    layoutTarget: target,
    target: first ? firstSlot : target,
    validate: () => invalid,
    reset: () => {
      if (controlled === undefined) setLocal(initial.current);
      setBrowsing(undefined);
    },
  });
  const summary =
    selected && selectedDay
      ? `${selectedDay.name} · ${formats.range(selected, selectedDay.slots)} ${timeZone}`
      : first
        ? undefined
        : localized('emptyLabel', options.emptyLabel);
  useAnnouncement(summary);

  useLayoutEffect(() => {
    if (!pending || pending !== lastChange.current) return;
    lastChange.current = undefined;
    options.onKiChange?.(pending);
  }, [pending, options.onKiChange]);

  const text = { ...typography['body-1'], color: tokens['ki-text-high-em'] };
  const zoneDescription = [localized('timeZoneLabel', options.timeZoneLabel), timeZone].join(': ');
  const gap = tokens['ki-time-slot-picker-gap'];
  const row = { direction, flexDirection: 'row', flexWrap: 'wrap', gap } as const;
  const fill = tokens['ki-surface-primary-med-em'];
  const ink = tokens['ki-text-primary-on-primary'];
  const mark = (selected: boolean) =>
    selected ? (
      <DecorativeGlyph
        name="check"
        size={tokens['ki-glyph-size-sm']}
        ink={ink}
        strokeWidth={tokens['ki-glyph-stroke-width']}
      />
    ) : undefined;

  function select(start: string) {
    const next = appointmentSelection(days, start, value);
    if (options.disabled || !next || lastChange.current?.value === start) return;
    if (controlled === undefined) setLocal(start);
    const detail = { value: start };
    lastChange.current = detail;
    setPending(detail);
  }

  return (
    <View
      testID={options.testID}
      ref={target}
      collapsable={false}
      onLayout={onLayout}
      style={{ direction, gap }}
    >
      <Text accessibilityRole="header" style={text}>
        {localized('label', options.label)}
      </Text>
      {zones.length > 1 ? (
        <View
          role="group"
          accessibilityLabel={localized('timeZoneLabel', options.timeZoneLabel)}
          style={row}
        >
          {zones.map((item) => (
            <PickerChoice
              key={item}
              label={item}
              disabled={options.disabled}
              selected={item === timeZone}
              selectedFill={fill}
              selectedInk={ink}
              mark={mark(item === timeZone)}
              onSelect={() => {
                setZoneChoice(item);
                setBrowsing(undefined);
              }}
            />
          ))}
        </View>
      ) : (
        <Text style={text}>{zoneDescription}</Text>
      )}
      {days.length > 1 && (
        <View role="group" accessibilityLabel={localized('dayLabel', options.dayLabel)} style={row}>
          {days.map((item) => (
            <PickerChoice
              key={item.id}
              label={item.shortName}
              name={item.name}
              selected={item === day}
              disabled={options.disabled}
              selectedFill={fill}
              selectedInk={ink}
              mark={mark(item === day)}
              onSelect={() => {
                setBrowsing(item.id);
              }}
            />
          ))}
        </View>
      )}
      <View
        role="group"
        accessibilityLabel={
          day
            ? localized('slotsLabel', options.slotsLabel).replaceAll('{date}', () => day.name)
            : localized('emptyLabel', options.emptyLabel)
        }
        style={row}
      >
        {slots.map((slot, index) => {
          const label = labels[index] ?? '';
          return (
            <PickerChoice
              key={slot.start}
              label={label}
              name={`${label}, ${day?.name ?? ''}`}
              selected={slot === selected}
              disabled={options.disabled || !slot.available}
              selectedFill={fill}
              selectedInk={ink}
              mark={mark(slot === selected)}
              target={slot === first ? firstSlot : null}
              onSelect={() => {
                select(slot.start);
              }}
            />
          );
        })}
      </View>
      {summary && <Text style={text}>{summary}</Text>}
      <FieldMessage error={invalid && error !== undefined ? invalid : undefined} />
      <PickerChoice
        label={localized('confirmLabel', options.confirmLabel)}
        fallbackName={localized('confirmLabel', defaultConfirmLabel)}
        filled={!options.disabled && selected !== undefined}
        disabled={options.disabled || selected === undefined}
        selectedFill={tokens['ki-button-primary-neutral-rest-bg']}
        selectedInk={tokens['ki-button-primary-neutral-rest-fg']}
        onSelect={() => {
          if (selected) options.onKiConfirm?.({ value: selected.start });
        }}
      />
    </View>
  );
}

markInteractive(KiTimeSlotPicker);
