import '../../../icons/chevron-left.js';
import '../../../icons/chevron-right.js';

import {
  Component,
  Element,
  Event,
  type EventEmitter,
  forceUpdate,
  Listen,
  Prop,
  State,
  h,
  type VNode,
} from '@stencil/core';

import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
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
import { createWeekStart } from '../ki-date-picker/ki-date-picker.week-data.web';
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

function calendarAction(attributes: Record<string, unknown>, ...children: (VNode | string)[]) {
  return h(
    'button',
    {
      type: 'button',
      class: { action: true },
      tabIndex: -1,
      onKeyDown: startKeyboardPress,
      onKeyUp: releaseKeyboardPress,
      onBlur: endKeyboardPress,
      ...attributes,
    },
    ...children,
  );
}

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

  #lastRange?: string;
  #renderedRange!: KiCalendarRange;
  #focusAfterRender: [day: string, action?: string | undefined] | undefined;
  #overflowFocus: HTMLElement | undefined;
  #declarationsObserver?: MutationObserver;
  #presses = new Set<string | number>();
  #releaseFrame: number | undefined;
  #weekRedrawPending = false;
  #weekData = createWeekStart(() => {
    this.#weekRedrawPending = true;
    this.#redrawWeek();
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
    this.#weekData.disconnect();
    this.#overflowFocus = undefined;
    this.#presses.clear();
    if (this.#releaseFrame !== undefined) cancelAnimationFrame(this.#releaseFrame);
    this.#releaseFrame = undefined;
  }

  componentDidRender(): void {
    if (this.#focusAfterRender) {
      const [day, action] = this.#focusAfterRender;
      this.#focusAfterRender = undefined;
      const root = this.host.shadowRoot;
      const cell = root?.querySelector<HTMLElement>(`[data-date="${day}"]`);
      const target =
        action === undefined
          ? cell
          : (cell?.querySelector<HTMLElement>(`[data-action="${CSS.escape(action)}"]`) ?? cell);
      const popover = target?.closest('ki-popover');
      if (target && popover && !popover.open) {
        this.#overflowFocus = target;
        cell?.focus();
        popover.open = true;
      } else {
        (target ?? root?.querySelector<HTMLElement>('[data-date][tabindex="0"]'))?.focus();
      }
    }
    const range = this.#renderedRange;
    const key = `${range.start}/${range.end}`;
    if (this.#lastRange !== key) {
      this.#lastRange = key;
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

  @Listen('keydown', { capture: true })
  @Listen('pointerdown', { capture: true })
  @Listen('click', { capture: true })
  protected retryWeekData(event: globalThis.Event): void {
    if (event instanceof KeyboardEvent && consumeRepeatedEnter(event)) return;
    if (event.isTrusted && !event.defaultPrevented) {
      const press =
        event instanceof PointerEvent && event.type === 'pointerdown' && event.button === 0
          ? event.pointerId
          : event instanceof KeyboardEvent && (event.key === 'Enter' || event.key === ' ')
            ? event.code || event.key
            : undefined;
      if (
        press !== undefined &&
        event.composedPath().some((node) => node instanceof HTMLElement && node.role === 'grid')
      ) {
        this.#presses.add(press);
      }
    }
    this.#weekData.retry(event);
  }

  @Listen('pointerup', { target: 'window', capture: true })
  @Listen('pointercancel', { target: 'window', capture: true })
  @Listen('keyup', { target: 'window', capture: true })
  protected releasePress(event: PointerEvent | KeyboardEvent): void {
    const press = 'pointerId' in event ? event.pointerId : event.code || event.key;
    if (event.isTrusted && this.#presses.delete(press) && !this.#presses.size) {
      this.#finishPress();
    }
  }

  @Listen('blur', { target: 'window' })
  protected cancelPresses(): void {
    if (!this.#presses.size) return;
    this.#presses.clear();
    this.#finishPress();
  }

  #finishPress(): void {
    // Let the browser dispatch the click from pointerup or Space before replacing its target.
    this.#releaseFrame ??= requestAnimationFrame(() => {
      this.#releaseFrame = undefined;
      this.#redrawWeek();
    });
  }

  get #activationPending(): boolean {
    return this.#presses.size > 0 || this.#releaseFrame !== undefined;
  }

  #redrawWeek(): void {
    if (this.#weekRedrawPending && !this.#activationPending && this.host.isConnected) {
      forceUpdate(this);
    }
  }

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
      this.#focusAfterRender = [target];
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
    const buttons = cell.querySelectorAll<HTMLButtonElement>(
      popover?.contains(active) ? '.overflow > button' : ':scope > button',
    );
    const index = Array.prototype.indexOf.call(buttons, active);
    if (index < 0) return;
    event.preventDefault();
    buttons[index + direction]?.focus();
  }

  #activateEvent = (event: MouseEvent): void => {
    const button = event.currentTarget as HTMLButtonElement;
    const popover = button.closest('ki-popover');
    if (popover) {
      popover.open = false;
      this.host.shadowRoot?.getElementById(popover.for ?? '')?.focus();
    }
    const id = button.dataset.action;
    if (id) this.kiEventActivate.emit({ id });
  };

  #eventButton(
    event: ParsedEvents[number],
    day: string,
    time: Intl.DateTimeFormat,
    dateLabel: string,
    compact: boolean,
  ) {
    const { id, title, calendar } = event;
    const timing = calendarEventTiming(event, day, time, this);
    const calendarName = calendar?.trim();
    const visible = compact
      ? [timing, title].filter(Boolean).join(' ')
      : [title, timing, calendarName].filter(Boolean).join(', ');
    const name = [visible, compact ? calendarName : undefined, dateLabel]
      .filter(Boolean)
      .join(', ');
    const series = calendarEventSeries(calendar);
    return calendarAction(
      {
        key: id,
        part: 'event',
        'data-action': id,
        'aria-label': name,
        onClick: this.#activateEvent,
      },
      (<span class="dot" data-series={series} aria-hidden="true" />) as VNode,
      (<span class={{ 'compact-label': compact }}>{visible}</span>) as VNode,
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
    const compact = this.#mode === 'month';
    const shown = compact ? events.slice(0, monthEventLimit) : events;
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
        {shown.map((event) => this.#eventButton(event, day, time, name, compact))}
        {remaining.length > 0 && [
          calendarAction({ key: 'more', class: 'action more', 'data-action': '', id }, more),
          <ki-popover
            key="popover"
            for={id}
            label={name}
            onKi-open={(event) => {
              const popover = event.currentTarget as HTMLKiPopoverElement;
              const target = this.#overflowFocus;
              if (target && popover.contains(target)) {
                this.#overflowFocus = undefined;
                if (popover.parentElement?.matches(':focus-within')) target.focus();
              } else {
                popover.querySelector<HTMLButtonElement>('.overflow > button')?.focus();
              }
            }}
          >
            <div class="overflow">
              {remaining.map((event) => this.#eventButton(event, day, time, name, false))}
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
    const deferWeek = this.#weekRedrawPending && this.#activationPending;
    const first = deferWeek ? this.#renderedWeekStart : this.#weekData(locale, this.firstDayOfWeek);
    if (!deferWeek) this.#weekRedrawPending = false;
    const focused = this.host.shadowRoot?.activeElement as HTMLElement | null;
    const focusedDay = focused?.closest<HTMLElement>('[data-date]')?.dataset.date;
    if (!focusedDay) this.#focusAfterRender = undefined;
    else this.#focusAfterRender ??= [focusedDay, focused.dataset.action];
    this.#renderedWeekStart = first;
    const { rows, range } = calendarPeriod(anchor, mode, first);
    this.#renderedRange = range;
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
          {[this.previousLabel, this.nextLabel].map((label, index) => {
            const previous = index === 0;
            return (
              <ki-icon-button
                key={index}
                size="sm"
                variant="quaternary"
                label={label}
                onClick={this.#changePeriod.bind(this, previous ? -1 : 1)}
              >
                <ki-icon name={previous === rtl ? 'chevron-right' : 'chevron-left'} />
              </ki-icon-button>
            );
          })}
          <ki-segmented-control
            size="sm"
            label={this.viewLabel}
            value={mode}
            onKi-change={(event) => {
              const view = calendarViews.find((candidate) => candidate === event.detail.value);
              if (view) this.view = view;
            }}
          >
            {calendarViews.map((view) => (
              <ki-segment key={view} value={view}>
                {this[`${view}Label`]}
              </ki-segment>
            ))}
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
