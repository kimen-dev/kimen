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
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef, ReactElement } from 'react';
import { Text, View } from 'react-native';
import { useAnnouncement } from './activity.js';
import { FieldMessage, fieldHint } from './field-ui.js';
import { useFormDisabled, useKiFormField } from './form-controller.js';
import { resolveKiTimeSlotPickerProps } from './generated/ki-time-slot-picker.js';
import type { KiTimeSlotPickerProps } from './generated/ki-time-slot-picker.js';
import { KiSegmentedControl } from './ki-segmented-control.js';
import { KiSegment } from './ki-segment.js';
import { markInteractive } from './interactive-mark.js';
import { useLocalizer } from './locale-text.js';
import { PickerChoice } from './picker-choice.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTimeSlot, KiTimeSlotPickerProps } from './generated/ki-time-slot-picker.js';

const { confirmLabel: defaultConfirmLabel, invalidLabel: defaultInvalidLabel } =
  resolveKiTimeSlotPickerProps({});

const SlotZoneSelect = lazy(async () => ({
  default: (await import('./slot-zone-select.js')).SlotZoneSelect,
}));

const SlotConfirmButton = lazy(async () => ({
  default: (await import('./slot-confirm-button.js')).SlotConfirmButton,
}));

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
  const { tokens, typography, direction } = useComponentTheme(
    'ki-time-slot-picker',
    'ki-button',
    'ki-segmented-control',
  );
  const disabled = useFormDisabled(options.disabled);
  const target = useRef<ComponentRef<typeof View>>(null);
  const firstSlot = useRef<ComponentRef<typeof View>>(null);
  const controlled = options.provided.value ? options.value : undefined;
  const initial = useRef(options.value);
  const [previous, setPrevious] = useState(controlled);
  const [local, setLocal] = useState(options.value);
  const [browsing, setBrowsing] = useState<string>();
  const [slotGridWidth, setSlotGridWidth] = useState(0);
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
    disabled,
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
      : undefined;
  const availability = first ? undefined : localized('emptyLabel', options.emptyLabel);
  useAnnouncement(fieldHint(summary, availability));

  useLayoutEffect(() => {
    if (!pending || pending !== lastChange.current) return;
    lastChange.current = undefined;
    options.onKiChange?.(pending);
  }, [pending, options.onKiChange]);

  const text = { ...typography['body-1'], color: tokens['ki-text-high-em'] };
  const zoneDescription = [localized('timeZoneLabel', options.timeZoneLabel), timeZone].join(': ');
  const gap = tokens['ki-time-slot-picker-gap'];
  const minimumSlotWidth = Math.max(
    tokens['ki-time-slot-picker-slot-width'],
    tokens['ki-control-size-touch'],
  );
  const columns = Math.max(
    1,
    Math.min(slots.length, Math.floor((slotGridWidth + gap) / (minimumSlotWidth + gap))),
  );
  const slotWidth =
    slotGridWidth > 0
      ? Math.max(tokens['ki-control-size-touch'], (slotGridWidth - (columns - 1) * gap) / columns)
      : minimumSlotWidth;
  const row = { direction, flexDirection: 'row', flexWrap: 'wrap', gap } as const;
  function select(start: string) {
    const next = appointmentSelection(days, start, value);
    if (disabled || !next || lastChange.current?.value === start) return;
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
        <Suspense fallback={<Text style={text}>{zoneDescription}</Text>}>
          <SlotZoneSelect
            label={localized('timeZoneLabel', options.timeZoneLabel)}
            value={timeZone}
            disabled={disabled}
            zones={zones}
            onChange={(value) => {
              if (disabled) return;
              setZoneChoice(value);
              setBrowsing(undefined);
            }}
          />
        </Suspense>
      ) : (
        <Text style={text}>{zoneDescription}</Text>
      )}
      {days.length > 0 && (
        <KiSegmentedControl
          label={localized('dayLabel', options.dayLabel)}
          size="sm"
          fullWidth
          value={day?.id ?? ''}
          onKiChange={({ value }) => {
            if (!disabled) setBrowsing(value);
          }}
        >
          {days.map((item) => (
            <KiSegment
              key={item.id}
              value={item.id}
              accessibleLabel={item.name}
              disabled={disabled}
            >
              {item.shortName}
            </KiSegment>
          ))}
        </KiSegmentedControl>
      )}
      <View
        role="group"
        accessibilityLabel={
          day
            ? localized('slotsLabel', options.slotsLabel).replaceAll('{date}', () => day.name)
            : localized('emptyLabel', options.emptyLabel)
        }
        style={row}
        onLayout={({ nativeEvent }) => {
          setSlotGridWidth(nativeEvent.layout.width);
        }}
      >
        {slots.map((slot, index) => {
          const label = labels[index] ?? '';
          return (
            <PickerChoice
              key={slot.start}
              label={label}
              name={`${label}, ${day?.name ?? ''}`}
              selected={slot === selected}
              disabled={disabled || !slot.available}
              appointmentWidth={slotWidth}
              selectedFill={tokens['ki-button-outline-selected-bg']}
              selectedInk={tokens['ki-button-outline-selected-fg']}
              disabledInk={tokens['ki-button-secondary-neutral-disabled-fg']}
              target={slot === first ? firstSlot : null}
              onSelect={() => {
                select(slot.start);
              }}
            />
          );
        })}
      </View>
      {summary && <Text style={text}>{summary}</Text>}
      {availability && <Text style={text}>{availability}</Text>}
      <FieldMessage error={!disabled && invalid && error !== undefined ? invalid : undefined} />
      <Suspense fallback={null}>
        <SlotConfirmButton
          label={
            localized('confirmLabel', options.confirmLabel).trim() ||
            localized('confirmLabel', defaultConfirmLabel)
          }
          disabled={disabled || selected === undefined}
          onConfirm={() => {
            if (!disabled && selected) options.onKiConfirm?.({ value: selected.start });
          }}
        />
      </Suspense>
    </View>
  );
}

markInteractive(KiTimeSlotPicker);
