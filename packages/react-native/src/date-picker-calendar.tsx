import { calendarPeriod, changeCalendarPeriod } from '#kimen-shared/ki-calendar-dates';
import {
  calendarFormats,
  clampDate,
  fromIso,
  inBounds,
  todayDate,
  weekdayDates,
} from '#kimen-shared/ki-date-picker-dates';
import { firstWeekday } from '#kimen-shared/ki-date-picker-week-data';
import { useMemo, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useAnnouncement } from './activity.js';
import { FormFocusRing } from './form-focus-ring.js';
import { resolveKiCalendarProps } from './generated/ki-calendar.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { PickerChoice } from './picker-choice.js';
import { useComponentTheme } from './theme-context.js';

interface DatePickerCalendarProps {
  readonly active: string;
  readonly initialFocus: OverlayOpenerRef;
  readonly columnGap: number;
  readonly gridRef: RefObject<ComponentRef<typeof ScrollView> | null>;
  readonly draft: string;
  readonly locale: string;
  readonly localeSource: string;
  readonly firstDayOfWeek?: number | undefined;
  readonly min: string | undefined;
  readonly max: string | undefined;
  readonly previousLabel: string;
  readonly nextLabel: string;
  readonly onNavigate: (date: string) => void;
  readonly onSelect: (date: string) => void;
}

const { todayLabel } = resolveKiCalendarProps({});

function DateChoice({
  title,
  day,
  today,
  selected,
  interior,
  disabled,
  target,
  activate,
}: {
  readonly title: string;
  readonly day: string;
  readonly today: boolean;
  readonly selected: boolean;
  readonly interior: boolean;
  readonly disabled: boolean;
  readonly target?: OverlayOpenerRef | undefined;
  readonly activate: () => void;
}) {
  const { tokens, typography, direction, boldText } = useComponentTheme();
  const [focused, setFocused] = useState(false);
  const radius = tokens['ki-date-picker-day-radius'];
  const disabledAndroid = disabled && Platform.OS === 'android';
  const fill =
    tokens[
      selected
        ? 'ki-date-picker-selected-bg'
        : interior
          ? 'ki-date-picker-range-bg'
          : 'ki-surface-transparent'
    ];
  const ink =
    tokens[
      disabled
        ? 'ki-text-base-em'
        : selected
          ? 'ki-date-picker-selected-fg'
          : interior
            ? 'ki-date-picker-range-fg'
            : 'ki-text-high-em'
    ];
  function select() {
    if (!disabled) activate();
  }
  return (
    <Pressable
      ref={target}
      accessible={!disabledAndroid}
      screenReaderFocusable={disabledAndroid}
      importantForAccessibility="yes"
      accessibilityRole="button"
      accessibilityLabel={today ? `${title}, ${todayLabel}` : title}
      accessibilityState={{ disabled, selected: selected || interior }}
      focusable={!disabled}
      disabled={disabled}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPress={select}
      onAccessibilityTap={Platform.OS === 'ios' ? select : undefined}
      style={({ pressed }) => ({
        direction,
        flex: 1,
        minWidth: tokens['ki-control-size-touch'],
        minHeight: tokens['ki-control-size-touch'],
        backgroundColor: fill,
        borderRadius: radius,
        borderWidth: tokens['ki-control-border-width'],
        borderColor:
          (pressed && !disabled) || (today && (selected || interior))
            ? ink
            : today
              ? tokens['ki-date-picker-today-border']
              : tokens['ki-surface-transparent'],
        justifyContent: 'center',
        alignItems: 'center',
      })}
    >
      {focused && !disabled && <FormFocusRing tokens={tokens} radius={radius} />}
      <Text
        style={{
          ...typography['body-1'],
          color: ink,
          fontWeight:
            tokens[
              boldText || selected
                ? 'ki-typography-weight-body-bold'
                : 'ki-typography-weight-body-normal'
            ],
          textDecorationLine: disabled
            ? 'line-through'
            : today || selected || interior
              ? 'underline'
              : undefined,
        }}
      >
        {day}
      </Text>
    </Pressable>
  );
}

export function DatePickerCalendar({
  active,
  initialFocus,
  gridRef,
  columnGap,
  draft,
  locale,
  localeSource,
  firstDayOfWeek,
  min,
  max,
  previousLabel,
  nextLabel,
  onNavigate,
  onSelect,
}: DatePickerCalendarProps) {
  const { tokens, typography, direction } = useComponentTheme('ki-date-picker');
  const formats = useMemo(() => calendarFormats(locale), [locale]);
  const first = firstWeekday(locale, firstDayOfWeek, localeSource);
  const { rows } = calendarPeriod(active, 'month', first);
  const today = todayDate();
  const title = formats.month.format(fromIso(active));
  const [start = '', end = start] = draft.split('/');
  const gap = tokens['ki-layout-spacing-xs'];
  const daySize = Math.max(tokens['ki-control-size-touch'], tokens['ki-date-picker-day-size']);
  const month = active.slice(0, 7);
  const focusDay = start.startsWith(month)
    ? start
    : rows.flat().find((day) => day && inBounds(day, min, max));
  useAnnouncement(title);

  return (
    <View style={{ direction, gap }}>
      <Text
        accessibilityRole="header"
        style={{ ...typography['title-1'], color: tokens['ki-text-high-em'] }}
      >
        {title}
      </Text>
      <View style={{ direction, flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {(
          [
            [-1, previousLabel],
            [1, nextLabel],
          ] as const
        ).map(([step, label]) => {
          const candidate = clampDate(changeCalendarPeriod(active, 'month', step), min, max);
          return (
            <PickerChoice
              key={step}
              label={label}
              disabledInk={tokens['ki-date-picker-nav-disabled-fg']}
              disabled={candidate.startsWith(month)}
              onSelect={() => {
                onNavigate(candidate);
              }}
            />
          );
        })}
      </View>
      <ScrollView
        ref={gridRef}
        horizontal
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View
          accessibilityRole="grid"
          accessibilityLabel={title}
          style={{ direction, flexGrow: 1, minWidth: 7 * daySize + 6 * columnGap, gap }}
        >
          <View role="row" style={{ flexDirection: 'row', gap: columnGap }}>
            {weekdayDates(first).map((weekday) => (
              <Text
                key={weekday.getUTCDay()}
                role="columnheader"
                accessibilityLabel={formats.weekday.format(weekday)}
                style={{
                  ...typography['caption-1'],
                  color: tokens['ki-date-picker-weekday-fg'],
                  flex: 1,
                  minWidth: daySize,
                  textAlign: 'center',
                }}
              >
                {formats.weekdayShort.format(weekday)}
              </Text>
            ))}
          </View>
          {rows.map((week) => (
            <View
              role="row"
              key={week.find(Boolean)}
              style={{ flexDirection: 'row', gap: columnGap }}
            >
              {week.map((date, index) => {
                if (!date) return <View key={index} style={{ flex: 1, minWidth: daySize }} />;
                const value = fromIso(date);
                return (
                  <DateChoice
                    key={date}
                    target={date === focusDay ? initialFocus : undefined}
                    title={formats.full.format(value)}
                    day={formats.day.format(value)}
                    today={today === date}
                    selected={date === start || date === end}
                    interior={date > start && date < end}
                    disabled={!inBounds(date, min, max)}
                    activate={() => {
                      onSelect(date);
                    }}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
