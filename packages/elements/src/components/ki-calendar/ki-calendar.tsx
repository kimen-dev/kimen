import '../../../icons/chevron-left.js';
import '../../../icons/chevron-right.js';

import { Component, Element, Event, type EventEmitter, Prop, State, h } from '@stencil/core';

import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { rovingTabIndex } from '../../utils/roving-focus';
import {
  calendarFormats,
  calendarLocale,
  firstWeekday,
  fromIso,
  isoDate,
  moveDate,
  todayDate,
  weekdayDates,
} from '../ki-date-picker/ki-date-picker.dates';
import {
  calendarPeriod,
  changeCalendarPeriod,
  eventsInDay,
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

const viewModes = ['month', 'week', 'day'] as const;
const monthEventLimit = 2;
const seriesCount = 4;

type ParsedEvents = Parameters<typeof eventsInDay>[0];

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

  private lastRange?: KiCalendarRange;
  private focusAfterRender: string | undefined;
  private declarationsObserver?: MutationObserver;

  connectedCallback(): void {
    this.declarationsObserver = new MutationObserver(this.readDeclarations);
    this.declarationsObserver.observe(this.host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['id', 'event-id', 'heading', 'start', 'end', 'calendar'],
    });
    this.readDeclarations();
  }

  disconnectedCallback(): void {
    this.declarationsObserver?.disconnect();
  }

  componentDidRender(): void {
    const { range } = calendarPeriod(this.anchor, this.mode, this.weekStart);
    if (this.lastRange?.start !== range.start || this.lastRange.end !== range.end) {
      this.lastRange = range;
      this.kiRangeChange.emit(range);
    }
    if (this.focusAfterRender) {
      this.host.shadowRoot
        ?.querySelector<HTMLElement>(`[data-date="${this.focusAfterRender}"]`)
        ?.focus();
      this.focusAfterRender = undefined;
    }
  }

  private readDeclarations = (): void => {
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

  private get anchor(): string {
    return isoDate(this.date) ?? todayDate();
  }

  private get mode(): KiCalendarView {
    return viewModes.includes(this.view) ? this.view : 'month';
  }

  private get language(): string {
    return calendarLocale(this.locale, languageOf(this.host));
  }

  private get weekStart(): number {
    return firstWeekday(this.language, this.firstDayOfWeek);
  }

  private changePeriod = (direction: number): void => {
    this.date = changeCalendarPeriod(this.anchor, this.mode, direction);
  };

  private keyDay = (event: KeyboardEvent): void => {
    const cell = event.currentTarget as HTMLElement;
    const day = cell.dataset.date;
    if (!day || event.defaultPrevented) return;
    if (event.target !== cell) {
      this.keyAction(event, cell);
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
      ? changeCalendarPeriod(day, this.mode, event.key === 'PageUp' ? -1 : 1)
      : moveDate(
          day,
          event.key,
          this.weekStart,
          event.shiftKey,
          getComputedStyle(this.host).direction === 'rtl',
        );
    if (!target) return;
    event.preventDefault();
    if (target !== day) {
      this.focusAfterRender = target;
      this.date = target;
    }
  };

  private keyAction(event: KeyboardEvent, cell: HTMLElement): void {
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

  private eventTiming(event: ParsedEvents[number], day: string, time: Intl.DateTimeFormat): string {
    if (!event.time) return this.allDayLabel;
    if (event.first === day) return time.format(event.time);
    if (event.endTime && todayDate(event.endTime) === day) {
      return this.continuesUntilLabel.replaceAll('{time}', time.format(event.endTime));
    }
    return this.continuesLabel;
  }

  private eventButton(
    event: ParsedEvents[number],
    day: string,
    time: Intl.DateTimeFormat,
    anchor?: string,
  ) {
    const { id, title, calendar } = event;
    const name = [title, this.eventTiming(event, day, time), calendar?.trim()]
      .filter(Boolean)
      .join(', ');
    let series = 0;
    for (const char of calendar ?? '') series = (series + (char.codePointAt(0) ?? 0)) % seriesCount;
    return (
      <button
        key={id}
        type="button"
        part="event"
        class="action"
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
        <span>{name}</span>
      </button>
    );
  }

  private dayCell(
    day: string,
    today: string,
    events: ParsedEvents,
    formats: ReturnType<typeof calendarFormats>,
    time: Intl.DateTimeFormat,
    number: Intl.NumberFormat,
  ) {
    const date = fromIso(day);
    const current = day === today;
    const active = day === this.anchor;
    const name = formats.full.format(date);
    const shown = this.mode === 'month' ? events.slice(0, monthEventLimit) : events;
    const remaining = events.slice(shown.length);
    const id = `more-${day}`;
    const tabIndex = rovingTabIndex(active ? 0 : -1, 0);
    const more = this.moreLabel.replaceAll('{count}', number.format(remaining.length));
    return (
      <div
        role="gridcell"
        class="cell"
        aria-label={name}
        data-date={day}
        key={day}
        aria-current={current ? 'date' : undefined}
        tabIndex={tabIndex}
        aria-keyshortcuts={shown.length ? 'Enter F2' : undefined}
        onKeyDown={this.keyDay}
      >
        <span part="day" aria-hidden="true">
          {formats.day.format(date)}
        </span>
        {shown.map((event) => this.eventButton(event, day, time))}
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
              {remaining.map((event) => this.eventButton(event, day, time, id))}
            </div>
          </ki-popover>,
        ]}
      </div>
    );
  }

  render() {
    const locale = this.language;
    const formats = calendarFormats(locale);
    const time = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
    const number = new Intl.NumberFormat(locale);
    const anchor = this.anchor;
    const today = todayDate();
    const mode = this.mode;
    const first = this.weekStart;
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
        <header class="toolbar">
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
              this.changePeriod(-1);
            }}
          >
            <ki-icon name={rtl ? 'chevron-right' : 'chevron-left'} />
          </ki-icon-button>
          <ki-icon-button
            size="sm"
            variant="quaternary"
            label={this.nextLabel}
            onClick={() => {
              this.changePeriod(1);
            }}
          >
            <ki-icon name={rtl ? 'chevron-left' : 'chevron-right'} />
          </ki-icon-button>
          <ki-segmented-control
            size="sm"
            label={this.viewLabel}
            value={mode}
            onKi-change={(event) => {
              const view = viewModes.find((candidate) => candidate === event.detail.value);
              if (view) this.view = view;
            }}
          >
            <ki-segment value="month">{this.monthLabel}</ki-segment>
            <ki-segment value="week">{this.weekLabel}</ki-segment>
            <ki-segment value="day">{this.dayLabel}</ki-segment>
          </ki-segmented-control>
        </header>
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
                    this.dayCell(day, today, eventsInDay(events, day), formats, time, number)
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
