import '../../../icons/chevron-left.js';
import '../../../icons/chevron-right.js';

import {
  Component,
  Element,
  Event,
  type EventEmitter,
  forceUpdate,
  Prop,
  State,
  h,
} from '@stencil/core';

import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import {
  calendarFormats,
  calendarLocale,
  fromIso,
  moveDate,
  todayDate,
  weekdayDates,
} from '../ki-date-picker/ki-date-picker.dates';
import { WebWeekData } from '../ki-date-picker/ki-date-picker.week-data.web';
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
} from './ki-calendar.dates';

export type KiCalendarView = 'month' | 'week' | 'day';

export interface KiCalendarRange {
  start: string;
  /** Exclusive end date. */
  end: string;
}

export interface KiCalendarEventData {
  id: string;
  title: string;
  start: string;
  end?: string | undefined;
  calendar?: string | undefined;
}

function languageOf(element: Element): string | undefined {
  const language = element.closest('[lang]')?.getAttribute('lang') ?? undefined;
  const root = element.getRootNode();
  return language ?? (root instanceof ShadowRoot ? languageOf(root.host) : undefined);
}

type ParsedEvents = NonNullable<ReturnType<typeof parseCalendarEvent<KiCalendarEventData>>>[];

/**
 * Shows scheduled events in a locale-aware month, week, or day view.
 *
 * @whenToUse Browse events and activate an event to inspect or edit it.
 * @whenNotToUse Use ki-date-picker for date entry or selection.
 * @slot - Direct ki-calendar-event children when the events property is absent.
 * @part grid - Calendar grid frame.
 * @part day - Day number, including the current-date tint.
 * @part event - Event action.
 */
@Component({ tag: 'ki-calendar', styleUrl: 'ki-calendar.css', shadow: true })
export class KiCalendar {
  @Element() private host!: HTMLElement;

  /** Calendar density and navigation period. */
  @Prop({ mutable: true, reflect: true }) view: KiCalendarView = 'month';

  /** Local Gregorian ISO date shown in the view. Defaults to today. */
  @Prop({ mutable: true, reflect: true }) date?: string;

  /** Scheduled events. Takes precedence over declarative children. */
  @Prop({ attribute: null }) events?: KiCalendarEventData[];

  /** Language tag for days, months, numbers and times. */
  @Prop() locale?: string;

  /** First weekday, from 0 (Sunday) to 6 (Saturday). @minimum 0 @maximum 6 */
  @Prop() firstDayOfWeek?: number;

  /** Localized shortcut to the current date. */
  @Prop() todayLabel = 'Today';

  /** Localized previous-period action. */
  @Prop() previousLabel = 'Previous period';

  /** Localized next-period action. */
  @Prop() nextLabel = 'Next period';

  /** Localized name of the view selector. */
  @Prop() viewLabel = 'View';

  /** Localized month option. */
  @Prop() monthLabel = 'Month';

  /** Localized week option. */
  @Prop() weekLabel = 'Week';

  /** Localized day option. */
  @Prop() dayLabel = 'Day';

  /** Localized overflow template. */
  @Prop() moreLabel = '+{count} more';

  /** Localized name of an all-day event. */
  @Prop() allDayLabel = 'All day';

  /** Localized timing for an event continuing through this day. */
  @Prop() continuesLabel = 'Continues';

  /** Localized timing for an event ending on this day. Supply {time}. */
  @Prop() continuesUntilLabel = 'Continues until {time}';

  /** Reports the chosen event ID. */
  @Event({ eventName: 'ki-event-activate', bubbles: true, composed: true, cancelable: false })
  kiEventActivate!: EventEmitter<{ id: string }>;

  /** Reports the visible interval when it changes. The end is exclusive. */
  @Event({ eventName: 'ki-range-change', bubbles: true, composed: true, cancelable: false })
  kiRangeChange!: EventEmitter<KiCalendarRange>;

  @State() private declarations: KiCalendarEventData[] = [];

  #lastRange?: KiCalendarRange;
  #focusAfterRender: string | undefined;
  #declarationsObserver?: MutationObserver;
  #weekData = new WebWeekData(() => {
    if (this.host.isConnected) forceUpdate(this);
  });
  #renderedWeekStart = 1;

  connectedCallback(): void {
    this.#declarationsObserver = new MutationObserver(this.#readDeclarations);
    this.#declarationsObserver.observe(this.host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['id', 'event-id', 'heading', 'start', 'end', 'calendar'],
    });
    this.#readDeclarations();
  }

  disconnectedCallback(): void {
    this.#declarationsObserver?.disconnect();
  }

  componentDidRender(): void {
    if (this.#focusAfterRender) {
      this.host.shadowRoot
        ?.querySelector<HTMLElement>(`[data-date="${this.#focusAfterRender}"]`)
        ?.focus();
      this.#focusAfterRender = undefined;
    }
    const { range } = calendarPeriod(this.#anchor, this.#mode, this.#renderedWeekStart);
    if (this.#lastRange?.start !== range.start || this.#lastRange.end !== range.end) {
      this.#lastRange = range;
      this.kiRangeChange.emit(range);
    }
  }

  #readDeclarations = (): void => {
    this.declarations = Array.from(
      this.host.querySelectorAll(':scope > ki-calendar-event'),
      (event) => ({
        id: event.getAttribute('event-id') ?? event.id,
        title: event.getAttribute('heading') ?? '',
        start: event.getAttribute('start') ?? '',
        end: event.getAttribute('end') ?? undefined,
        calendar: event.getAttribute('calendar') ?? undefined,
      }),
    );
  };

  get #anchor(): string {
    return calendarAnchor(this.date);
  }

  get #mode(): KiCalendarView {
    return calendarView(this.view);
  }

  get #language(): string {
    return calendarLocale(this.locale, languageOf(this.host));
  }

  #changePeriod = (direction: number): void => {
    this.date = changeCalendarPeriod(this.#anchor, this.#mode, direction);
  };

  #keyDay = (event: KeyboardEvent): void => {
    const cell = event.currentTarget as HTMLElement;
    const day = cell.dataset.date;
    if (!day || event.defaultPrevented) return;
    if (event.target !== cell) {
      this.#keyAction(event, cell);
      return;
    }
    if (event.key === 'Enter' || event.key === 'F2') {
      const action = cell.querySelector<HTMLButtonElement>(':scope > button');
      if (action) {
        event.preventDefault();
        action.focus();
      }
      return;
    }
    const pageKey = event.key === 'PageUp' || event.key === 'PageDown';
    const target = pageKey
      ? changeCalendarPeriod(day, this.#mode, event.key === 'PageUp' ? -1 : 1)
      : moveDate(
          day,
          event.key,
          this.#renderedWeekStart,
          event.shiftKey,
          getComputedStyle(this.host).direction === 'rtl',
        );
    if (!target) return;
    event.preventDefault();
    if (target !== day) {
      this.#focusAfterRender = target;
      this.date = target;
    }
  };

  #keyAction(event: KeyboardEvent, cell: HTMLElement): void {
    const active = event.target;
    if (!(active instanceof HTMLButtonElement)) return;
    const popover = cell.querySelector('ki-popover');
    if (event.key === 'Escape') {
      event.preventDefault();
      if (popover?.open) popover.open = false;
      cell.focus();
      return;
    }
    const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!direction) return;
    const buttons = Array.from(
      cell.querySelectorAll<HTMLButtonElement>(
        popover?.contains(active) ? '.overflow > button' : ':scope > button',
      ),
    );
    const index = buttons.indexOf(active);
    if (index < 0) return;
    event.preventDefault();
    buttons[index + direction]?.focus();
  }

  #eventButton(
    event: ParsedEvents[number],
    day: string,
    time: Intl.DateTimeFormat,
    dateLabel: string,
    anchor?: string,
  ) {
    const { id, title, calendar } = event;
    const timing = calendarEventTiming(event, day, time, this);
    const compact = this.#mode === 'month' && anchor === undefined;
    const calendarName = calendar?.trim();
    const visible = compact
      ? [timing, title].filter(Boolean).join(' ')
      : [title, timing, calendarName].filter(Boolean).join(', ');
    const name = [visible, compact ? calendarName : undefined, dateLabel]
      .filter(Boolean)
      .join(', ');
    const series = calendarEventSeries(calendar);
    return (
      <button
        key={id}
        type="button"
        part="event"
        class="action"
        aria-label={name}
        tabIndex={-1}
        onKeyDown={startKeyboardPress}
        onKeyUp={releaseKeyboardPress}
        onBlur={endKeyboardPress}
        onClick={() => {
          if (anchor) {
            const popover = this.host.shadowRoot?.querySelector<HTMLKiPopoverElement>(
              `ki-popover[for="${anchor}"]`,
            );
            if (popover) popover.open = false;
            this.host.shadowRoot?.getElementById(anchor)?.focus();
          }
          this.kiEventActivate.emit({ id });
        }}
      >
        <span class="dot" data-series={series} aria-hidden="true" />
        <span class={{ 'compact-label': compact }}>{visible}</span>
      </button>
    );
  }

  #dayCell(
    day: string,
    today: string,
    events: ParsedEvents,
    formats: ReturnType<typeof calendarFormats>,
    time: Intl.DateTimeFormat,
    number: Intl.NumberFormat,
  ) {
    const date = fromIso(day);
    const current = day === today;
    const active = day === this.#anchor;
    const name = formats.full.format(date);
    const shown = this.#mode === 'month' ? events.slice(0, monthEventLimit) : events;
    const remaining = events.slice(shown.length);
    const id = `more-${day}`;
    const more = this.moreLabel.replaceAll('{count}', number.format(remaining.length));
    return (
      <div
        role="gridcell"
        class="cell"
        data-date={day}
        key={day}
        aria-current={current ? 'date' : undefined}
        tabIndex={active ? 0 : -1}
        aria-keyshortcuts={shown.length ? 'Enter F2' : undefined}
        onKeyDown={this.#keyDay}
      >
        <span class="sr">{name}</span>
        <span part="day" aria-hidden="true">
          {formats.day.format(date)}
        </span>
        {shown.map((event) => this.#eventButton(event, day, time, name))}
        {remaining.length > 0 && [
          <button
            key="more"
            class="action more"
            id={id}
            type="button"
            tabIndex={-1}
            onKeyDown={startKeyboardPress}
            onKeyUp={releaseKeyboardPress}
            onBlur={endKeyboardPress}
          >
            {more}
          </button>,
          <ki-popover
            key="popover"
            for={id}
            label={name}
            onKi-open={(event) => {
              (event.currentTarget as HTMLKiPopoverElement)
                .querySelector<HTMLButtonElement>('.overflow > button')
                ?.focus();
            }}
          >
            <div class="overflow">
              {remaining.map((event) => this.#eventButton(event, day, time, name, id))}
            </div>
          </ki-popover>,
        ]}
      </div>
    );
  }

  render() {
    const locale = this.#language;
    const formats = calendarFormats(locale);
    const time = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
    const number = new Intl.NumberFormat(locale);
    const anchor = this.#anchor;
    const today = todayDate();
    const mode = this.#mode;
    const first = this.#weekData.firstDay(locale, this.firstDayOfWeek);
    const focused = this.host.shadowRoot?.activeElement as HTMLElement | null;
    const focusedDay = focused?.dataset.date;
    if (!focusedDay) this.#focusAfterRender = undefined;
    else if (first !== this.#renderedWeekStart) this.#focusAfterRender ??= focusedDay;
    this.#renderedWeekStart = first;
    const { rows } = calendarPeriod(anchor, mode, first);
    const title =
      mode === 'month'
        ? formats.month.format(fromIso(anchor))
        : formats.full.format(fromIso(anchor));
    const events = (this.events ?? this.declarations).flatMap(
      (event) => parseCalendarEvent(event) ?? [],
    );
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    return (
      <div class="calendar">
        <div class="toolbar">
          <h2>{title}</h2>
          <ki-button
            size="sm"
            variant="outline"
            type="button"
            onClick={() => {
              this.date = today;
            }}
          >
            {this.todayLabel}
          </ki-button>
          <ki-icon-button
            size="sm"
            variant="quaternary"
            label={this.previousLabel}
            onClick={() => {
              this.#changePeriod(-1);
            }}
          >
            <ki-icon name={rtl ? 'chevron-right' : 'chevron-left'} />
          </ki-icon-button>
          <ki-icon-button
            size="sm"
            variant="quaternary"
            label={this.nextLabel}
            onClick={() => {
              this.#changePeriod(1);
            }}
          >
            <ki-icon name={rtl ? 'chevron-left' : 'chevron-right'} />
          </ki-icon-button>
          <ki-segmented-control
            size="sm"
            label={this.viewLabel}
            value={mode}
            onKi-change={(event) => {
              const view = calendarViews.find((candidate) => candidate === event.detail.value);
              if (view) this.view = view;
            }}
          >
            <ki-segment value="month">{this.monthLabel}</ki-segment>
            <ki-segment value="week">{this.weekLabel}</ki-segment>
            <ki-segment value="day">{this.dayLabel}</ki-segment>
          </ki-segmented-control>
        </div>
        <div class="scroll" tabIndex={-1}>
          <div role="grid" part="grid" data-view={mode} aria-label={title}>
            {mode !== 'day' && (
              <div role="row" class="row weekdays">
                {weekdayDates(first).map((date) => (
                  <div
                    role="columnheader"
                    key={date.getUTCDay()}
                    aria-label={formats.weekday.format(date)}
                  >
                    {formats.weekdayShort.format(date)}
                  </div>
                ))}
              </div>
            )}
            {rows.map((row) => (
              <div role="row" class="row" key={row.find(Boolean) ?? anchor}>
                {row.map((day, index) =>
                  day ? (
                    this.#dayCell(day, today, eventsInDay(events, day), formats, time, number)
                  ) : (
                    <div key={index} class="cell outside" role="gridcell" aria-hidden="true" />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
}
