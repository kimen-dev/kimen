import {
  calendarAnchor,
  calendarEventSeries,
  calendarEventTiming,
  calendarPeriod,
  calendarView,
  calendarViews,
  changeCalendarPeriod,
  eventsInDay,
  monthEventLimit,
  parseCalendarEvent,
} from '#kimen-shared/ki-calendar-dates';
import {
  calendarFormats,
  calendarLocale,
  firstWeekday,
  fromIso,
  supportedCalendarLocale,
  todayDate,
  weekdayDates,
} from '#kimen-shared/ki-date-picker-dates';
import { nativeFirstWeekday } from '#kimen-shared/ki-date-picker-week-data';
import { Children, isValidElement, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Control } from './control.js';
import { disclosureActions } from './disclosure-actions.js';
import { resolveKiCalendarEventProps } from './generated/ki-calendar-event.js';
import type { KiCalendarEventProps } from './generated/ki-calendar-event.js';
import { resolveKiCalendarProps } from './generated/ki-calendar.js';
import type {
  KiCalendarEventData,
  KiCalendarProps,
  KiCalendarRange,
} from './generated/ki-calendar.js';
import { KiCalendarEvent } from './ki-calendar-event.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type {
  KiCalendarProps,
  KiCalendarEventData,
  KiCalendarRange,
} from './generated/ki-calendar.js';

type CalendarProps = ReturnType<typeof resolveKiCalendarProps>;
type FormattedDates = ReturnType<typeof calendarFormats>;
type ParsedEvent = NonNullable<ReturnType<typeof parseCalendarEvent<KiCalendarEventData>>>;

function declaredEvents(children: KiCalendarProps['children']) {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<KiCalendarEventProps>(child) || child.type !== KiCalendarEvent) return [];
    const { eventId, heading, start, end, calendar } = resolveKiCalendarEventProps(child.props);
    return eventId ? [{ id: eventId, title: heading, start, end, calendar }] : [];
  });
}

const calendarAction = {
  role: 'button',
  variant: 'quaternary',
  tone: 'neutral',
  size: 'sm',
} as const;

interface DayProps {
  day: string;
  today: boolean;
  selected: boolean;
  month: boolean;
  events: ParsedEvent[];
  formats: FormattedDates;
  time: Intl.DateTimeFormat;
  number: Intl.NumberFormat;
  calendar: CalendarProps;
  select: (day: string) => void;
}

function CalendarDay({
  day,
  today,
  selected,
  month,
  events,
  formats,
  time,
  number,
  calendar,
  select,
}: DayProps) {
  const themeContext = useThemeContext();
  const { tokens, typography, direction, boldText, theme, scheme, increasedContrast } =
    useComponentTheme('ki-calendar');
  const [expanded, setExpanded] = useState(false);
  const [focused, setFocused] = useState(false);
  const date = fromIso(day);
  const name = formats.full.format(date);
  const fill = selected
    ? tokens['ki-surface-primary-med-em']
    : today
      ? tokens['ki-calendar-today-bg']
      : tokens['ki-calendar-bg'];
  const ink = selected
    ? tokens['ki-text-primary-on-primary']
    : today
      ? tokens['ki-calendar-today-fg']
      : tokens['ki-calendar-fg'];
  const text = {
    ...typography['body-1'],
    fontWeight:
      tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-normal'],
  };
  const hairline = tokens['ki-control-border-width'];
  const ringWidth = tokens['ki-focus-ring-width'];
  const ringOffset = tokens['ki-focus-ring-offset'];
  // The outer stroke meets the gap and the inner stroke meets the fill where
  // the primary palette cannot separate both surfaces with one color.
  const innerFocus =
    focused && selected && scheme === 'light' && (theme === 'material3' || increasedContrast);
  const ringColor = !selected
    ? tokens['ki-focus-ring-color']
    : theme === 'material3'
      ? tokens[scheme === 'dark' ? 'ki-surface-warning-low-em' : 'ki-outline-black']
      : tokens[scheme === 'light' && !increasedContrast ? 'ki-outline-control' : 'ki-surface-tint'];
  const eventTheme =
    theme === 'material3' && scheme === 'dark'
      ? {
          ...themeContext,
          value: {
            ...themeContext.value,
            tokens: {
              ...tokens,
              'ki-button-quaternary-neutral-active-bg': tokens['ki-state-layer-pressed'],
            },
          },
        }
      : themeContext;
  const moreCount = month ? Math.max(0, events.length - monthEventLimit) : 0;
  const visible = moreCount ? events.slice(0, monthEventLimit) : events;
  const overflow = expanded && moreCount ? events.slice(monthEventLimit) : [];
  const activate = () => {
    select(day);
  };
  const more = calendar.moreLabel.replaceAll('{count}', number.format(moreCount));
  const renderEvent = (event: ParsedEvent) => {
    const label = [
      event.title,
      calendarEventTiming(event, day, time, calendar),
      event.calendar?.trim(),
    ]
      .filter(Boolean)
      .join(', ');
    const series =
      (
        [
          'ki-calendar-series-1',
          'ki-calendar-series-2',
          'ki-calendar-series-3',
          'ki-calendar-series-4',
        ] as const
      )[calendarEventSeries(event.calendar)] ?? 'ki-calendar-series-1';
    return (
      <Theme.Provider key={event.id} value={eventTheme}>
        <Control
          {...calendarAction}
          label={label}
          onActivate={() => {
            if (expanded) setExpanded(false);
            calendar.onKiEventActivate?.({ id: event.id });
          }}
        >
          {(color) => (
            <>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  backgroundColor: tokens[series],
                  width: tokens['ki-calendar-event-mark-size'],
                  height: tokens['ki-calendar-event-mark-size'],
                  borderRadius: tokens['ki-calendar-event-mark-size'] / 2,
                }}
              />
              <Text style={{ ...text, color, flexShrink: 1 }}>{label}</Text>
            </>
          )}
        </Control>
      </Theme.Provider>
    );
  };
  return (
    <View
      role="cell"
      style={{
        flexGrow: 1,
        flexBasis: tokens['ki-calendar-cell-min-block'],
        minWidth: tokens['ki-calendar-cell-min-block'],
        minHeight: tokens['ki-calendar-cell-min-block'],
        borderWidth: hairline,
        borderColor: tokens['ki-calendar-line-color'],
        gap: tokens['ki-layout-spacing-xs'],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={today ? [name, calendar.todayLabel].join(', ') : name}
        accessibilityState={{ selected, disabled: false }}
        onAccessibilityTap={activate}
        onPress={activate}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        style={({ pressed }) => ({
          direction,
          backgroundColor:
            pressed && !selected ? tokens['ki-button-quaternary-neutral-active-bg'] : fill,
          minHeight: tokens['ki-control-size-touch'],
          margin: ringWidth + ringOffset,
          justifyContent: 'center',
          alignItems: 'center',
          ...((today || innerFocus) && {
            borderWidth: innerFocus ? ringWidth : hairline,
            borderColor: selected ? ink : tokens['ki-outline-primary-high-em'],
          }),
          ...(focused && {
            outlineWidth: ringWidth,
            outlineOffset: ringOffset,
            outlineColor: ringColor,
          }),
        })}
      >
        {({ pressed }) => (
          <>
            {pressed && selected && (
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: tokens['ki-state-layer-pressed'] },
                ]}
              />
            )}
            <Text style={{ ...text, color: ink }}>{formats.day.format(date)}</Text>
          </>
        )}
      </Pressable>
      {visible.map(renderEvent)}
      {moreCount > 0 && (
        <Control
          {...calendarAction}
          label={more}
          state={{ expanded }}
          disclosure={disclosureActions(expanded, false, setExpanded)}
          onActivate={() => {
            setExpanded((open) => !open);
          }}
        >
          {(color) => <Text style={{ ...text, color, flexShrink: 1 }}>{more}</Text>}
        </Control>
      )}
      {overflow.map(renderEvent)}
    </View>
  );
}

/** Browses a local month, week or day and activates scheduled events. */
export function KiCalendar(props: KiCalendarProps): ReactElement {
  const calendar = resolveKiCalendarProps(props);
  const { date, view, locale, firstDayOfWeek, events, children, onKiRangeChange } = calendar;
  const { tokens, typography, direction } = useComponentTheme(
    'ki-calendar',
    'ki-button',
    'ki-spinner',
  );
  const input = {
    fromDate: date,
    fromView: view,
    dateDeclared: Object.hasOwn(props, 'date'),
    viewDeclared: Object.hasOwn(props, 'view'),
  };
  const [period, setPeriod] = useState(() => ({ ...input, date, view }));
  const sameDate = date === period.fromDate && input.dateDeclared === period.dateDeclared;
  const sameView = view === period.fromView && input.viewDeclared === period.viewDeclared;
  const shownDate = sameDate ? period.date : date;
  const shownView = sameView ? period.view : view;
  if (!sameDate || !sameView) {
    setPeriod({ ...input, date: shownDate, view: shownView });
  }

  const anchor = calendarAnchor(shownDate);
  const today = todayDate();
  const mode = calendarView(shownView);
  const supported = supportedCalendarLocale(locale);
  const language = supported ?? calendarLocale();
  // Canonicalization can erase M49 or Unicode keywords from a supported input.
  const first = firstWeekday(language, firstDayOfWeek, () =>
    nativeFirstWeekday(supported ? (locale ?? supported) : language),
  );
  const formats = calendarFormats(language);
  const time = new Intl.DateTimeFormat(language, { timeStyle: 'short' });
  const number = new Intl.NumberFormat(language);
  const {
    rows,
    range: { start, end },
  } = calendarPeriod(anchor, mode, first);
  const previousRange = useRef<KiCalendarRange | undefined>(undefined);
  useEffect(() => {
    if (previousRange.current?.start === start && previousRange.current.end === end) return;
    const range = { start, end };
    previousRange.current = range;
    onKiRangeChange?.(range);
  }, [start, end, onKiRangeChange]);

  const title = (mode === 'month' ? formats.month : formats.full).format(fromIso(anchor));
  const parsed = (events ?? declaredEvents(children)).flatMap(
    (event) => parseCalendarEvent(event) ?? [],
  );
  const viewLabels = {
    month: calendar.monthLabel,
    week: calendar.weekLabel,
    day: calendar.dayLabel,
  };
  const select = (day: string) => {
    setPeriod({ ...input, date: day, view: mode });
  };
  const text = { ...typography['body-1'], color: tokens['ki-calendar-fg'] };
  const gap = tokens['ki-layout-spacing-xs'];
  const dayWidth = tokens['ki-calendar-cell-min-block'];
  const borderColor = tokens['ki-calendar-line-color'];
  const borderWidth = tokens['ki-control-border-width'];
  const gridWidth = (mode === 'day' ? 1 : 7) * dayWidth;

  return (
    <View
      style={{
        direction,
        gap: tokens['ki-layout-spacing-md'],
        padding: tokens['ki-calendar-padding'],
        backgroundColor: tokens['ki-calendar-bg'],
        borderRadius: tokens['ki-calendar-radius'],
        borderColor,
        borderWidth,
      }}
    >
      <Text accessibilityRole="header" style={{ ...typography['title-1'], color: text.color }}>
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {(
          [
            ['today', calendar.todayLabel, today, 'outline'],
            [
              'previous',
              calendar.previousLabel,
              changeCalendarPeriod(anchor, mode, -1),
              'quaternary',
            ],
            ['next', calendar.nextLabel, changeCalendarPeriod(anchor, mode, 1), 'quaternary'],
          ] as const
        ).map(([key, label, day, variant]) => (
          <Control
            {...calendarAction}
            key={key}
            label={label}
            variant={variant}
            onActivate={() => {
              select(day);
            }}
          >
            {(ink) => <Text style={{ ...text, color: ink, flexShrink: 1 }}>{label}</Text>}
          </Control>
        ))}
      </View>
      <View
        role="group"
        accessibilityLabel={calendar.viewLabel}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}
      >
        {calendarViews.map((option) => (
          <Control
            {...calendarAction}
            key={option}
            label={viewLabels[option]}
            state={{ selected: option === mode }}
            selected={option === mode}
            onActivate={() => {
              setPeriod({ ...input, date: anchor, view: option });
            }}
          >
            {(ink) => (
              <Text style={{ ...text, color: ink, flexShrink: 1 }}>{viewLabels[option]}</Text>
            )}
          </Control>
        ))}
      </View>
      <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
        <View
          accessibilityRole="grid"
          accessibilityLabel={title}
          style={{ direction, minWidth: gridWidth, flexGrow: 1 }}
        >
          {mode !== 'day' && (
            <View role="row" style={{ flexDirection: 'row' }}>
              {weekdayDates(first).map((weekday) => (
                <Text
                  key={weekday.getUTCDay()}
                  role="columnheader"
                  accessibilityLabel={formats.weekday.format(weekday)}
                  style={{ ...text, flexBasis: dayWidth, flexGrow: 1, textAlign: 'center' }}
                >
                  {formats.weekdayShort.format(weekday)}
                </Text>
              ))}
            </View>
          )}
          {rows.map((row) => (
            <View key={row.find(Boolean) ?? anchor} role="row" style={{ flexDirection: 'row' }}>
              {row.map((day, column) =>
                day === undefined ? (
                  <View
                    key={weekdayDates(first)[column]?.getUTCDay()}
                    style={{ flexBasis: dayWidth, flexGrow: 1, borderWidth, borderColor }}
                  />
                ) : (
                  <CalendarDay
                    key={day}
                    day={day}
                    today={day === today}
                    selected={day === anchor}
                    month={mode === 'month'}
                    events={eventsInDay(parsed, day)}
                    formats={formats}
                    time={time}
                    number={number}
                    calendar={calendar}
                    select={select}
                  />
                ),
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
