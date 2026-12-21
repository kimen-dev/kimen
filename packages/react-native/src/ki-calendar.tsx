import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';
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
import { firstWeekday } from '#kimen-shared/ki-date-picker-week-data';
import { Children, createContext, isValidElement, use, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  processColor,
  useWindowDimensions,
} from 'react-native';

import { Control } from './control.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { useDisclosurePresentation } from './disclosure-presentation.js';
import {
  formComposite,
  formContrast,
  formFillContrast,
  formOpaqueBase,
  formReadableInk,
} from './form-contrast.js';
import type { ContrastInk } from './form-contrast.js';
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
import { useLocalizer } from './locale-text.js';
import type { ResolveControlInk } from './grouped-control.js';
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

// A declared KiCalendarEvent has no view of its own: its testID goes to the
// action that paints it.
const EventTestIds = createContext<ReadonlyMap<string, string>>(new Map());

function eventTestIds(children: KiCalendarProps['children']): ReadonlyMap<string, string> {
  return new Map(
    Children.toArray(children).flatMap((child) => {
      if (!isValidElement<KiCalendarEventProps>(child) || child.type !== KiCalendarEvent) return [];
      const { eventId, testID } = child.props;
      return eventId && testID ? [[eventId, testID] as const] : [];
    }),
  );
}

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

function eventMarkPaint(contrastInk: ContrastInk, mark: string, fill: string) {
  const outer = contrastInk(mark, 3, fill);
  if (outer === mark) return { color: mark, keylines: [] };

  // Preserve the series ink with one or two bands when it clears the last boundary.
  const inner = contrastInk(mark, 3, fill, outer);
  if (inner === mark) return { color: mark, keylines: [outer] };
  if (contrastInk(mark, 3, fill, outer, inner) === mark) {
    return { color: mark, keylines: [outer, inner] };
  }
  return { color: inner, keylines: [outer] };
}

function CalendarEventMark({
  tokens,
  color,
  fill,
  contrastInk,
}: {
  readonly tokens: NativeTokens;
  readonly color: string;
  readonly fill: string;
  readonly contrastInk: ContrastInk;
}): ReactElement {
  const size = tokens['ki-calendar-event-mark-size'];
  const band = tokens['ki-control-border-width'];
  const paint = eventMarkPaint(contrastInk, color, fill);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      testID={`kimen-calendar-event-mark-${String(paint.keylines.length)}`}
      style={{ width: size, height: size }}
    >
      {paint.keylines.map((backgroundColor, index) => {
        const outset = band * (paint.keylines.length - index);
        return (
          <View
            key={outset}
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
  narrow: boolean;
  /** A month cell too narrow for the time and a readable title. */
  titleOnly: boolean;
  width: number;
  separated: boolean;
  events: ParsedEvent[];
  formats: FormattedDates;
  time: Intl.DateTimeFormat;
  number: Intl.NumberFormat;
  calendar: CalendarProps;
  surface: string;
  borderColor: string;
  contrastInk: ContrastInk;
  resolveInk: ResolveControlInk;
  select: (day: string) => void;
}

function CalendarDay({
  day,
  today,
  selected,
  month,
  narrow,
  titleOnly,
  width,
  separated,
  events,
  formats,
  time,
  number,
  calendar,
  surface,
  borderColor,
  contrastInk,
  resolveInk,
  select,
}: DayProps) {
  const { tokens, typography, direction, boldText } = useComponentTheme('ki-calendar');
  const testIds = use(EventTestIds);
  const [expanded, setExpanded] = useState(false);
  const disclosure = useDisclosurePresentation(expanded, setExpanded);
  const [focused, setFocused] = useState(false);
  const date = fromIso(day);
  const name = formats.full.format(date);
  const unselectedFill = today ? tokens['ki-calendar-today-bg'] : surface;
  const fill = selected ? tokens['ki-surface-primary-med-em'] : unselectedFill;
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
  const activeFill = tokens['ki-button-quaternary-neutral-active-bg'];
  const hasTint = selected || today;
  const wash = tokens['ki-state-layer-pressed'];
  const moreCount = month ? Math.max(0, events.length - monthEventLimit) : 0;
  const visible = moreCount ? events.slice(0, monthEventLimit) : events;
  const overflow = expanded && moreCount ? events.slice(monthEventLimit) : [];
  const activate = () => {
    select(day);
  };
  const count = number.format(moreCount);
  const more = calendar.moreLabel.replaceAll('{count}', count);
  const minimumDaySize = tokens['ki-calendar-cell-min-block'];
  const renderEvent = (event: ParsedEvent, compact: boolean) => {
    const timing = calendarEventTiming(event, day, time, calendar);
    const calendarName = event.calendar?.trim();
    const compactText = [timing, event.title].filter(Boolean).join(' ');
    const visible = compact
      ? titleOnly
        ? event.title
        : compactText
      : [event.title, timing, calendarName].filter(Boolean).join(', ');
    const label = [compact ? compactText : visible, compact ? calendarName : undefined, name]
      .filter(Boolean)
      .join(', ');
    const series = String(calendarEventSeries(event.calendar) + 1) as '1' | '2' | '3' | '4';
    return (
      <Control
        {...calendarAction}
        borderless
        stretch
        key={event.id}
        testID={testIds.get(event.id)}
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
              contrastInk={contrastInk}
            />
            {!(compact && narrow) && (
              <Text
                numberOfLines={compact ? 1 : undefined}
                ellipsizeMode={compact ? 'tail' : undefined}
                style={{
                  ...text,
                  color,
                  flexShrink: 1,
                }}
              >
                {visible}
              </Text>
            )}
          </>
        )}
      </Control>
    );
  };
  return (
    <View
      role="cell"
      style={{
        width,
        minHeight: minimumDaySize,
        borderStartWidth: separated ? hairline : undefined,
        borderStartColor: borderColor,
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
          backgroundColor: pressed && !hasTint ? activeFill : fill,
          minHeight: tokens['ki-control-size-touch'],
          margin: ringWidth + ringOffset,
          ...(focused && {
            outlineWidth: ringWidth,
            outlineOffset: ringOffset,
            outlineColor: contrastInk(tokens['ki-focus-ring-color'], 3),
          }),
        })}
      >
        {({ pressed }) => {
          const dayFill = pressed && !hasTint ? activeFill : fill;
          const overlay = pressed && hasTint ? wash : undefined;
          const innerBand = selected && (focused || pressed);
          const pressNeedsBand =
            pressed &&
            (hasTint
              ? formContrast(wash, fill, surface)
              : formFillContrast(activeFill, fill, surface)) < 3;
          const color = contrastInk(ink, 4.5, dayFill, overlay);
          const markSize = tokens['ki-calendar-event-mark-size'];
          return (
            <View
              style={{
                backgroundColor: overlay,
                flexGrow: 1,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              {innerBand && (
                <View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    { borderWidth: ringWidth, borderColor: contrastInk(ink, 3, dayFill, overlay) },
                  ]}
                />
              )}
              {pressNeedsBand && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    inset: ringWidth,
                    borderWidth: hairline,
                    borderColor: contrastInk(tokens['ki-outline-control'], 3, dayFill, overlay),
                  }}
                />
              )}
              <Text
                style={{
                  ...text,
                  color,
                  textDecorationLine: selected || today ? 'underline' : undefined,
                }}
              >
                {formats.day.format(date)}
              </Text>
              {today && (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  pointerEvents="none"
                  testID="kimen-calendar-today-mark"
                  style={{
                    width: markSize,
                    height: markSize,
                    borderRadius: markSize / 2,
                    backgroundColor: color,
                  }}
                />
              )}
            </View>
          );
        }}
      </Pressable>
      {visible.map((event) => renderEvent(event, month))}
      {!!moreCount && (
        <GroupedControl.Provider value={{ ...disclosure, resolveInk }}>
          <Control
            {...calendarAction}
            borderless
            stretch
            label={more}
            state={{ expanded }}
            onActivate={() => {
              setExpanded((open) => !open);
            }}
          >
            {(color) => (
              <Text
                style={{
                  ...text,
                  color,
                  flexShrink: 1,
                }}
              >
                {narrow ? count : more}
              </Text>
            )}
          </Control>
        </GroupedControl.Provider>
      )}
      {overflow.map((event) => renderEvent(event, false))}
    </View>
  );
}

/** Browses a local month, week or day and activates scheduled events. */
export function KiCalendar(props: KiCalendarProps): ReactElement {
  const resolved = resolveKiCalendarProps(props);
  const localized = useLocalizer('ki-calendar');
  const calendar = {
    ...resolved,
    allDayLabel: localized('allDayLabel', resolved.allDayLabel),
    continuesLabel: localized('continuesLabel', resolved.continuesLabel),
    continuesUntilLabel: localized('continuesUntilLabel', resolved.continuesUntilLabel),
    dayLabel: localized('dayLabel', resolved.dayLabel),
    monthLabel: localized('monthLabel', resolved.monthLabel),
    moreLabel: localized('moreLabel', resolved.moreLabel),
    nextLabel: localized('nextLabel', resolved.nextLabel),
    previousLabel: localized('previousLabel', resolved.previousLabel),
    todayLabel: localized('todayLabel', resolved.todayLabel),
    viewLabel: localized('viewLabel', resolved.viewLabel),
    weekLabel: localized('weekLabel', resolved.weekLabel),
  };
  const { date, view, locale, firstDayOfWeek, events, children, onKiRangeChange } = calendar;
  const { tokens, typography, direction, scheme, increasedContrast } = useComponentTheme(
    'ki-calendar',
    'ki-button',
    'ki-spinner',
  );
  const window = useWindowDimensions();
  const input = {
    fromDate: date,
    fromView: view,
    dateDeclared: Object.hasOwn(props, 'date'),
    viewDeclared: Object.hasOwn(props, 'view'),
  };
  const [measuredGridWidth, setMeasuredGridWidth] = useState<number>();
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
  const first = firstWeekday(language, firstDayOfWeek, supported && locale);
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
  const borderWidth = tokens['ki-control-border-width'];
  const dayInset = borderWidth + tokens['ki-focus-ring-width'] + tokens['ki-focus-ring-offset'];
  const minimumDayWidth = Math.max(
    tokens['ki-layout-touch-target'] + 2 * dayInset,
    mode === 'month' ? tokens['ki-layout-spacing-zero'] : tokens['ki-calendar-cell-min-block'],
  );
  const columns = mode === 'day' ? 1 : 7;
  const viewportWidth =
    measuredGridWidth ?? window.width - 2 * (tokens['ki-calendar-padding'] + borderWidth);
  const dayWidth = Math.max(minimumDayWidth, (viewportWidth - 2 * borderWidth) / columns);
  const gridWidth = columns * dayWidth + 2 * borderWidth;
  const narrowMonth =
    mode === 'month' &&
    measuredGridWidth !== undefined &&
    dayWidth < tokens['ki-calendar-cell-min-block'];
  // Below 12rem the time cut the title to a few letters, as on the web.
  const titleOnlyMonth = mode === 'month' && measuredGridWidth !== undefined && dayWidth < 192;
  // The title, weekday headers, and calendar rows share an opaque backing.
  const base = formOpaqueBase(tokens['ki-surface-base'], scheme);
  const surface = formComposite(tokens['ki-calendar-bg'], base);
  const contrastInk: ContrastInk = (preferred, minimum, ...fills) =>
    formReadableInk(tokens, preferred, surface, minimum, ...fills);
  const resolveInkFor =
    (backdrop: string): ResolveControlInk =>
    ([ink, fill, border, outline], overlay, press, insetShadow) => {
      // Keep an opaque native layer above the shadow and below the ink and press cue.
      const baseFill = insetShadow ? formComposite(fill, backdrop) : undefined;
      const backing = baseFill && overlay ? formComposite(overlay, baseFill) : baseFill;
      const contentFill = backing ?? fill;
      const wash = backing === undefined ? overlay : undefined;
      const inset = tokens['ki-focus-ring-width'];
      const pressCue =
        press && formFillContrast(contentFill, press[0], backdrop, wash) < 3 ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              inset,
              borderRadius: Math.max(0, press[1] - inset),
              borderWidth,
              borderColor: formReadableInk(
                tokens,
                tokens['ki-outline-control'],
                backdrop,
                3,
                contentFill,
                wash,
              ),
            }}
          />
        ) : undefined;
      return [
        formReadableInk(tokens, ink, backdrop, 4.5, contentFill, wash),
        Number(processColor(border)) >>> 24 === 0
          ? border
          : formReadableInk(tokens, border, backdrop, 3, fill),
        formReadableInk(tokens, outline, backdrop, 3),
        pressCue,
        backing,
      ];
    };
  const resolveInk = resolveInkFor(surface);
  const track = formComposite(tokens['ki-segmented-track-bg'], surface);
  const resolveViewInk = resolveInkFor(track);
  const unselectedViewFills = [
    tokens['ki-button-quaternary-neutral-rest-bg'],
    tokens['ki-button-quaternary-neutral-active-bg'],
  ];
  const color = contrastInk(tokens['ki-calendar-fg'], 4.5);
  const borderColor = increasedContrast
    ? contrastInk(tokens['ki-calendar-line-color'], 3)
    : tokens['ki-calendar-line-color'];
  const text = { ...typography['body-1'], color };

  const content = (
    <View
      testID={calendar.testID}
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
      <Text
        accessibilityRole="header"
        style={{
          ...typography['title-2'],
          fontFamily: tokens['ki-typography-family-display'],
          fontWeight: tokens['ki-typography-weight-display-normal'],
          color,
        }}
      >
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
            borderless={key !== 'today'}
            onActivate={() => {
              select(day);
            }}
          >
            {(ink) =>
              key === 'today' ? (
                <Text style={{ ...text, color: ink, flexShrink: 1 }}>{label}</Text>
              ) : (
                <DecorativeGlyph
                  name={
                    (key === 'previous') === (direction === 'ltr')
                      ? 'chevron-left'
                      : 'chevron-right'
                  }
                  size={tokens['ki-button-sm-icon-size']}
                  ink={ink}
                  strokeWidth={tokens['ki-glyph-stroke-width']}
                />
              )
            }
          </Control>
        ))}
      </View>
      <View
        role="group"
        accessibilityLabel={calendar.viewLabel}
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignSelf: 'flex-start',
          backgroundColor: track,
          borderRadius: tokens['ki-segmented-radius'],
          padding: tokens['ki-segmented-track-padding'],
          gap: tokens['ki-segmented-track-gap'],
        }}
      >
        <GroupedControl.Provider value={{ resolveInk: resolveViewInk }}>
          {calendarViews.map((option) => {
            const selected = option === mode;
            return (
              <Control
                {...calendarAction}
                key={option}
                label={viewLabels[option]}
                state={{ selected }}
                selected={selected}
                borderless
                onActivate={() => {
                  select(anchor, option);
                }}
              >
                {(ink, fill) => (
                  <Text
                    style={{
                      ...text,
                      color: ink,
                      flexShrink: 1,
                      textDecorationLine:
                        selected &&
                        unselectedViewFills.some(
                          (other) => formFillContrast(fill, other, track) < 3,
                        )
                          ? 'underline'
                          : undefined,
                    }}
                  >
                    {viewLabels[option]}
                  </Text>
                )}
              </Control>
            );
          })}
        </GroupedControl.Provider>
      </View>
      <View
        accessibilityRole="grid"
        accessibilityLabel={title}
        onLayout={(event) => {
          setMeasuredGridWidth(event.nativeEvent.layout.width);
        }}
      >
        <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
          <View
            style={{
              direction,
              width: gridWidth,
              borderWidth,
              borderColor,
              borderRadius: tokens['ki-calendar-radius'],
            }}
          >
            {mode !== 'day' && (
              <View role="row" style={{ flexDirection: 'row' }}>
                {weekdayDates(first).map((weekday) => (
                  <Text
                    key={weekday.getUTCDay()}
                    role="columnheader"
                    accessibilityLabel={formats.weekday.format(weekday)}
                    style={{
                      ...typography['caption-1'],
                      color: contrastInk(tokens['ki-text-supporting'], 4.5),
                      fontWeight: tokens['ki-typography-weight-body-semibold'],
                      width: dayWidth,
                      textAlign: 'center',
                    }}
                  >
                    {formats.weekdayShort.format(weekday)}
                  </Text>
                ))}
              </View>
            )}
            {rows.map((row, rowIndex) => (
              <View
                key={row.find(Boolean) ?? anchor}
                role="row"
                style={{
                  flexDirection: 'row',
                  borderTopWidth: mode !== 'day' || rowIndex > 0 ? borderWidth : undefined,
                  borderTopColor: borderColor,
                }}
              >
                {row.map((day, column) =>
                  day === undefined ? (
                    <View
                      key={column}
                      style={{
                        width: dayWidth,
                        backgroundColor: tokens['ki-surface-s1'],
                        borderStartWidth: column > 0 ? borderWidth : undefined,
                        borderStartColor: borderColor,
                      }}
                    />
                  ) : (
                    <CalendarDay
                      key={day}
                      day={day}
                      today={day === today}
                      selected={day === anchor}
                      month={mode === 'month'}
                      narrow={narrowMonth}
                      titleOnly={titleOnlyMonth}
                      width={dayWidth}
                      separated={column > 0}
                      events={eventsInDay(parsed, day)}
                      formats={formats}
                      time={time}
                      number={number}
                      calendar={calendar}
                      surface={surface}
                      borderColor={borderColor}
                      contrastInk={contrastInk}
                      resolveInk={resolveInk}
                      select={select}
                    />
                  ),
                )}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
  return (
    <GroupedControl.Provider value={{ resolveInk }}>
      <EventTestIds value={eventTestIds(children)}>{content}</EventTestIds>
    </GroupedControl.Provider>
  );
}
