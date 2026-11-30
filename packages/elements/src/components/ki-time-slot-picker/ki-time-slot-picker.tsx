import {
  AttachInternals,
  Component,
  Element,
  Event,
  type EventEmitter,
  Listen,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { getKeyboardIntent, isNavigationIntent } from '../../utils/keyboard-intent';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { rovingFocusIndex, rovingTabIndex } from '../../utils/roving-focus';
import {
  type Appointment,
  type KiTimeSlot,
  readSlots,
  schedule,
  supportedZone,
} from './ki-time-slot-picker.schedule';

/**
 * Available appointments organized by date in a named time zone.
 *
 * @whenToUse Offer a known set of booking times or meeting windows.
 * @whenNotToUse Use ki-date-picker or ki-time-input for unrestricted entry.
 * @catalogAction ki-confirm
 * @part slots - Group of slots for the displayed day.
 * @part slot - A selectable or booked time.
 * @part summary - Live range and time-zone summary.
 * @cssprop --ki-time-slot-picker-gap - Space between appointment buttons.
 */
// The shadow tree owns focus and validation; ElementInternals submits the ISO start.
@Component({
  tag: 'ki-time-slot-picker',
  styleUrl: 'ki-time-slot-picker.css',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class KiTimeSlotPicker {
  @Element() private host!: HTMLElement;
  @AttachInternals() private internals!: ElementInternals;

  /** Appointments offered by the host. Takes precedence over slots-json. */
  @Prop({ attribute: null }) slots?: readonly KiTimeSlot[];
  /** JSON array of appointments for declarative UIs.
   * @catalogRequired
   */
  @Prop() slotsJson?: string;
  /** IANA time zone for display. */
  @Prop({ mutable: true, reflect: true }) timeZone = 'UTC';
  /** Comma-separated IANA time zones offered by the selector. */
  @Prop() timeZones = '';
  /** Locale for displayed dates and times, or the document's language. */
  @Prop() locale?: string;
  /** Selected ISO start, including its original offset. */
  @Prop({ mutable: true }) value = '';
  /** Length in minutes for appointments without an explicit end.
   * @minimum 1
   */
  @Prop() duration = 30;
  /** Form data key. */
  @Prop({ reflect: true }) name?: string;
  /** An appointment must be selected. */
  @Prop({ reflect: true }) required = false;
  /** Disable the picker. */
  @Prop({ reflect: true }) disabled = false;
  /** Heading and accessible name of the picker.
   * @catalogRequired
   */
  @Prop() label = 'Choose a time';
  /** Label for the time-zone selector. */
  @Prop() timeZoneLabel = 'Time zone';
  /** Label for the day selector. */
  @Prop() dayLabel = 'Day';
  /** Group label template. Include {date} for the full selected date. */
  @Prop() slotsLabel = 'Times on {date}';
  /** Message when there are no available times. */
  @Prop() emptyLabel = 'No available times';
  /** Label for the confirmation action. */
  @Prop() confirmLabel = 'Confirm';
  /** Message for a required selection or a slot that is no longer available. */
  @Prop() invalidLabel = 'Choose an available time.';

  /** A user selected a different appointment. */
  @Event({ eventName: 'ki-change', bubbles: true, composed: true, cancelable: false })
  kiChange!: EventEmitter<{ value: string }>;

  /** A user confirmed the selected start. */
  @Event({ eventName: 'ki-confirm', bubbles: true, composed: true, cancelable: false })
  kiConfirm!: EventEmitter<{ value: string }>;

  @State() private days: ReturnType<typeof schedule> = [];
  @State() private dayId: string | undefined;
  @State() private tabStop: string | undefined;
  @State() private formDisabled = false;
  @State() private showError = false;

  private original = '';
  private anchor: HTMLElement | undefined;
  private readonly buttons = new Map<string, HTMLButtonElement>();
  private formatTime: Intl.DateTimeFormat | undefined;
  private formatRangeDay: Intl.DateTimeFormat | undefined;
  private formatDate: Intl.DateTimeFormat | undefined;

  componentWillLoad(): void {
    this.original = this.value;
    this.updateSchedule();
  }

  componentDidRender(): void {
    this.syncForm();
  }

  get unavailable(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get selected(): Appointment | undefined {
    return this.days
      .flatMap(({ slots }) => slots)
      .find(({ start, available }) => start === this.value && available);
  }

  @Watch('locale')
  @Watch('duration')
  @Watch('slots')
  @Watch('slotsJson')
  @Watch('timeZone')
  updateSchedule(): void {
    const timeZone = supportedZone(this.timeZone) ? this.timeZone : 'UTC';
    const declared = this.host.closest('[lang]')?.getAttribute('lang');
    let locale: string | undefined =
      this.locale ?? declared ?? this.host.ownerDocument.documentElement.lang;
    try {
      locale = locale ? Intl.getCanonicalLocales(locale)[0] : undefined;
    } catch {
      locale = undefined;
    }
    this.days = schedule(this.slots ?? readSlots(this.slotsJson), this.duration, locale, timeZone);
    this.formatDate = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeZone });
    this.formatTime = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    });
    this.formatRangeDay = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    });
    this.revealSelection();
  }

  @Watch('value')
  revealSelection(): void {
    const selectedDay = this.days.find(({ slots }) =>
      slots.some(({ start, available }) => start === this.value && available),
    );
    const retainedDay = this.days.find(
      ({ id, slots }) => id === this.dayId && slots.some(({ available }) => available),
    );
    const day =
      selectedDay ??
      retainedDay ??
      this.days.find(({ slots }) => slots.some(({ available }) => available)) ??
      this.days[0];
    this.dayId = day?.id;
    this.tabStop = selectedDay ? this.value : day?.slots.find(({ available }) => available)?.start;
    this.syncForm();
  }

  @Watch('disabled')
  @Watch('required')
  syncForm(): void {
    const selected = this.selected;
    this.internals.setFormValue(this.unavailable ? null : (selected?.start ?? null));
    if (!this.unavailable && !selected && (this.required || this.value)) {
      this.internals.setValidity(
        this.value ? { customError: true } : { valueMissing: true },
        this.invalidLabel,
        this.anchor,
      );
    } else {
      this.internals.setValidity({});
    }
  }

  formResetCallback(): void {
    this.showError = false;
    this.value = this.original;
    this.revealSelection();
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncForm();
  }

  formStateRestoreCallback(state: string | File | FormData): void {
    if (typeof state === 'string') this.value = state;
  }

  @Listen('invalid')
  onInvalid(): void {
    this.showError = true;
  }

  private selectDay = (event: CustomEvent<{ value: string }>): void => {
    event.stopPropagation();
    const day = this.days.find(({ id }) => id === event.detail.value);
    if (!day || this.unavailable) return;
    this.dayId = day.id;
    this.tabStop = day.slots.find(({ available }) => available)?.start;
  };

  private selectZone = (event: Event): void => {
    event.stopPropagation();
    const { value } = event.currentTarget as HTMLKiSelectElement;
    if (!this.unavailable && supportedZone(value)) this.timeZone = value;
  };

  private selectSlot(start: string): void {
    if (this.unavailable || this.value === start) return;
    this.value = start;
    this.kiChange.emit({ value: start });
  }

  private navigate(event: KeyboardEvent, slots: readonly Appointment[], index: number): void {
    if (this.unavailable || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = this.host.matches(':dir(rtl)') ? 'rtl' : 'ltr';
    const intent = getKeyboardIntent(event.key, 'both', direction);
    if (!isNavigationIntent(intent)) return;
    event.preventDefault();
    const destination = rovingFocusIndex(slots, index, intent, {
      isFocusable: ({ available }) => available,
      wrap: true,
    });
    const target = destination === null ? undefined : slots[destination];
    if (target) {
      this.tabStop = target.start;
      this.buttons.get(target.start)?.focus();
    }
  }

  private confirm = (): void => {
    if (!this.unavailable && this.selected) this.kiConfirm.emit({ value: this.value });
  };

  render() {
    const day = this.days.find(({ id }) => id === this.dayId);
    const slots = day?.slots ?? [];
    const tabIndex = slots.findIndex(({ start }) => start === this.tabStop);
    const zone = supportedZone(this.timeZone) ? this.timeZone : 'UTC';
    const zones = [
      ...new Set([
        zone,
        ...this.timeZones
          .split(',')
          .map((item) => item.trim())
          .filter((item) => supportedZone(item)),
      ]),
    ];
    const selected = this.selected;
    const selectedDay = selected && this.days.find(({ slots }) => slots.includes(selected));
    const range =
      selected && this.formatTime && this.formatRangeDay
        ? this.formatDate?.format(selected.from) === this.formatDate?.format(selected.to)
          ? this.formatTime.formatRange(selected.from, selected.to)
          : this.formatRangeDay.formatRange(selected.from, selected.to)
        : '';
    return (
      <section class="picker" aria-label={this.label}>
        <header>
          <h2>{this.label}</h2>
          {zones.length > 1 ? (
            <ki-select
              size="sm"
              label={this.timeZoneLabel}
              value={zone}
              disabled={this.unavailable}
              onChange={this.selectZone}
            >
              {zones.map((item) => (
                <ki-option key={item} value={item}>
                  {item}
                </ki-option>
              ))}
            </ki-select>
          ) : (
            <span class="zone">
              {this.timeZoneLabel}: {zone}
            </span>
          )}
        </header>
        {this.days.length > 0 && (
          <ki-segmented-control
            label={this.dayLabel}
            value={this.dayId ?? ''}
            size="sm"
            fullWidth
            onKi-change={this.selectDay}
          >
            {this.days.map(({ id, shortName, slots }) => (
              <ki-segment
                key={id}
                value={id}
                disabled={this.unavailable || !slots.some(({ available }) => available)}
              >
                {shortName}
              </ki-segment>
            ))}
          </ki-segmented-control>
        )}
        <div
          part="slots"
          role="group"
          aria-label={day ? this.slotsLabel.replace('{date}', day.name) : this.emptyLabel}
          {...(tabIndex === -1 ? { tabIndex: -1 } : {})}
          ref={(el) => {
            this.anchor = el;
          }}
        >
          {slots.map(({ start, from, available }, index) => (
            <button
              key={start}
              type="button"
              part="slot"
              aria-pressed={start === this.value && available ? 'true' : 'false'}
              disabled={this.unavailable || !available}
              tabIndex={rovingTabIndex(index, tabIndex)}
              onFocus={() => {
                this.tabStop = start;
              }}
              onClick={() => {
                this.selectSlot(start);
              }}
              onKeyDown={(event) => {
                startKeyboardPress(event);
                this.navigate(event, slots, index);
              }}
              onKeyUp={releaseKeyboardPress}
              onBlur={endKeyboardPress}
              ref={(button) => {
                if (button) this.buttons.set(start, button);
                else this.buttons.delete(start);
              }}
            >
              {this.formatTime?.format(from)}
            </button>
          ))}
        </div>
        <footer>
          <span part="summary" role="status">
            {selectedDay
              ? `${selectedDay.name} · ${range} ${zone}`
              : this.showError && !this.internals.validity.valid
                ? this.internals.validationMessage
                : !slots.some(({ available }) => available)
                  ? this.emptyLabel
                  : ''}
          </span>
          <ki-button
            type="button"
            variant="primary"
            disabled={this.unavailable || !selected}
            onClick={this.confirm}
          >
            {this.confirmLabel}
          </ki-button>
        </footer>
      </section>
    );
  }
}
