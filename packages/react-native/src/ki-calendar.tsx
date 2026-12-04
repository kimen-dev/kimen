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
import { useDisclosurePresentation } from './disclosure-presentation.js';
import {
  formComposite,
  formContrast,
  formFocusInk,
  formOpaqueBase,
  formTextInk,
} from './form-contrast.js';
import { resolveKiCalendarEventProps } from './generated/ki-calendar-event.js';
import type { KiCalendarEventProps } from './generated/ki-calendar-event.js';
import { resolveKiCalendarProps } from './generated/ki-calendar.js';
import type {
  KiCalendarEventData,
  KiCalendarProps,
  KiCalendarRange,
} from './generated/ki-calendar.js';
import type { NativeTokens } from './generated/theme-types.js';
import { GroupedControl } from './grouped-control.js';
import { KiCalendarEvent } from './ki-calendar-event.js';
import { useComponentTheme } from './theme-context.js';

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

function eventMarkPaint(tokens: NativeTokens, mark: string, fill: string, surface: string) {
  const contrast = (ink: string) => formContrast(ink, fill, surface);
  if (contrast(mark) >= 3) return { color: mark, keylines: [] };

  // The farther opaque endpoint from the row always clears 3:1.
  const light = tokens['ki-surface-white'];
  const dark = tokens['ki-surface-black'];
  const [keyline, opposite] = contrast(dark) >= contrast(light) ? [dark, light] : [light, dark];
  if (formContrast(mark, keyline, keyline) >= 3) return { color: mark, keylines: [keyline] };
  if (formContrast(mark, opposite, opposite) >= 3)
    return { color: mark, keylines: [keyline, opposite] };
  return { color: formComposite(fill, surface), keylines: [keyline] };
}

function CalendarEventMark({
  tokens,
  color,
  fill,
  surface,
}: {
  readonly tokens: NativeTokens;
  readonly color: string;
  readonly fill: string;
  readonly surface: string;
}): ReactElement {
  const size = tokens['ki-calendar-event-mark-size'];
  const band = tokens['ki-control-border-width'];
  const paint = eventMarkPaint(tokens, color, fill, surface);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ width: size, height: size }}
    >
      {paint.keylines.map((backgroundColor, index) => {
        const outset = band * (paint.keylines.length - index);
        return (
          <View
            key={backgroundColor}
            style={{
              position: 'absolute',
              top: -outset,
              bottom: -outset,
              start: -outset,
              end: -outset,
              borderRadius: size / 2 + outset,
              backgroundColor,
            }}
          />
        );
      })}
      <View
        style={[StyleSheet.absoluteFill, { borderRadius: size / 2, backgroundColor: paint.color }]}
      />
    </View>
  );
}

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
  surface: string;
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
  surface,
  select,
}: DayProps) {
  const { tokens, typography, direction, boldText } = useComponentTheme('ki-calendar');
  const [expanded, setExpanded] = useState(false);
  const disclosure = useDisclosurePresentation(expanded, setExpanded);
  const [focused, setFocused] = useState(false);
  const date = fromIso(day);
  const name = formats.full.format(date);
  const fill = selected
    ? tokens['ki-surface-primary-med-em']
    : today
      ? tokens['ki-calendar-today-bg']
      : surface;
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
  const pressLayer = tokens['ki-state-layer-pressed'];
  const pressedFill = tokens['ki-button-quaternary-neutral-active-bg'];
  const moreCount = month ? Math.max(0, events.length - monthEventLimit) : 0;
  const visible = moreCount ? events.slice(0, monthEventLimit) : events;
  const overflow = expanded && moreCount ? events.slice(monthEventLimit) : [];
  const activate = () => {
    select(day);
  };
  const more = calendar.moreLabel.replaceAll('{count}', number.format(moreCount));
  const minimumDaySize = tokens['ki-calendar-cell-min-block'];
  const renderEvent = (event: ParsedEvent) => {
    const label = [
      event.title,
      calendarEventTiming(event, day, time, calendar),
      event.calendar?.trim(),
    ]
      .filter(Boolean)
      .join(', ');
    const series = String(calendarEventSeries(event.calendar) + 1) as '1' | '2' | '3' | '4';
    return (
      <Control
        {...calendarAction}
        key={event.id}
        label={label}
        onActivate={() => {
          if (expanded) setExpanded(false);
          calendar.onKiEventActivate?.({ id: event.id });
        }}
      >
        {(color, eventFill) => (
          <>
            <CalendarEventMark
              tokens={tokens}
              color={tokens[`ki-calendar-series-${series}`]}
              fill={eventFill}
              surface={surface}
            />
            <Text
              style={{
                ...text,
                color: formTextInk(tokens, color, surface, eventFill),
                flexShrink: 1,
              }}
            >
              {label}
            </Text>
          </>
        )}
      </Control>
    );
  };
  return (
    <View
      role="cell"
      style={{
        flexGrow: 1,
        flexBasis: minimumDaySize,
        minWidth: minimumDaySize,
        minHeight: minimumDaySize,
        borderWidth: hairline,
        borderColor: tokens['ki-calendar-line-color'],
        gap: tokens['ki-layout-spacing-xs'],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={today ? `${name}, ${calendar.todayLabel}` : name}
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
          backgroundColor: pressed && !selected ? pressedFill : fill,
          minHeight: tokens['ki-control-size-touch'],
          margin: ringWidth + ringOffset,
          justifyContent: 'center',
          alignItems: 'center',
          ...(focused && {
            outlineWidth: ringWidth,
            outlineOffset: ringOffset,
            outlineColor: formFocusInk(tokens, tokens['ki-focus-ring-color'], surface),
          }),
        })}
      >
        {({ pressed }) => {
          // Each band meets its own background. The inner band overlays the
          // press paint without adding a border to the day control's layout.
          const paintedFill = formComposite(pressed && !selected ? pressedFill : fill, surface);
          const backdrop =
            pressed && selected ? formComposite(pressLayer, paintedFill) : paintedFill;
          const innerBand = focused && selected ? formFocusInk(tokens, ink, backdrop) : undefined;
          return (
            <>
              {pressed && selected && (
                <View
                  pointerEvents="none"
                  style={[StyleSheet.absoluteFill, { backgroundColor: pressLayer }]}
                />
              )}
              {innerBand && (
                <View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    { borderWidth: ringWidth, borderColor: innerBand },
                  ]}
                />
              )}
              <Text
                style={{
                  ...text,
                  color: formTextInk(tokens, ink, backdrop),
                  textDecorationLine: today ? 'underline' : undefined,
                }}
              >
                {formats.day.format(date)}
              </Text>
            </>
          );
        }}
      </Pressable>
      {visible.map(renderEvent)}
      {!!moreCount && (
        <GroupedControl.Provider value={disclosure}>
          <Control
            {...calendarAction}
            label={more}
            state={{ expanded }}
            onActivate={() => {
              setExpanded((open) => !open);
            }}
          >
            {(color, background) => (
              <Text
                style={{
                  ...text,
                  color: formTextInk(tokens, color, surface, background),
                  flexShrink: 1,
                }}
              >
                {more}
              </Text>
            )}
          </Control>
        </GroupedControl.Provider>
      )}
      {overflow.map(renderEvent)}
    </View>
  );
}

/** Browses a local month, week or day and activates scheduled events. */
export function KiCalendar(props: KiCalendarProps): ReactElement {
  const calendar = resolveKiCalendarProps(props);
  const { date, view, locale, firstDayOfWeek, events, children, onKiRangeChange } = calendar;
  const { tokens, typography, direction, scheme } = useComponentTheme(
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
  // The original region preserves the M49 fallback when Intl canonicalizes it.
  const first = nativeFirstWeekday(
    language,
    supported ? (locale ?? supported) : language,
    firstDayOfWeek,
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
  const select = (day: string, view = mode) => {
    setPeriod({ ...input, date: day, view });
  };
  const gap = tokens['ki-layout-spacing-xs'];
  const dayWidth = tokens['ki-calendar-cell-min-block'];
  const borderColor = tokens['ki-calendar-line-color'];
  const borderWidth = tokens['ki-control-border-width'];
  const gridWidth = (mode === 'day' ? 1 : 7) * dayWidth;
  // The title, weekday headers, and calendar rows share an opaque backing.
  const base = formOpaqueBase(tokens['ki-surface-base'], scheme);
  const surface = formComposite(tokens['ki-calendar-bg'], base);
  const color = formTextInk(tokens, tokens['ki-calendar-fg'], surface);
  const text = { ...typography['body-1'], color };

  return (
    <View
      style={{
        direction,
        gap: tokens['ki-layout-spacing-md'],
        padding: tokens['ki-calendar-padding'],
        backgroundColor: surface,
        borderRadius: tokens['ki-calendar-radius'],
        borderColor,
        borderWidth,
      }}
    >
      <Text accessibilityRole="header" style={{ ...typography['title-1'], color }}>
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
            {(ink, fill) => (
              <Text
                style={{ ...text, color: formTextInk(tokens, ink, surface, fill), flexShrink: 1 }}
              >
                {label}
              </Text>
            )}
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
              select(anchor, option);
            }}
          >
            {(ink, fill) => (
              <Text
                style={{ ...text, color: formTextInk(tokens, ink, surface, fill), flexShrink: 1 }}
              >
                {viewLabels[option]}
              </Text>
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
                    key={column}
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
                    surface={surface}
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
