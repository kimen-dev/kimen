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
import { fieldText } from '../../utils/field-message';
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
  private formatTimeOffset: Intl.DateTimeFormat | undefined;
  private formatDayOffset: Intl.DateTimeFormat | undefined;
  private formatDate: Intl.DateTimeFormat | undefined;

  componentWillLoad(): void {
    this.updateSchedule();
    this.original = this.value;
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
    const time: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', timeZone };
    const day: Intl.DateTimeFormatOptions = { ...time, day: 'numeric', month: 'short' };
    this.formatTime = new Intl.DateTimeFormat(locale, time);
    this.formatRangeDay = new Intl.DateTimeFormat(locale, day);
    this.formatTimeOffset = new Intl.DateTimeFormat(locale, {
      ...time,
      timeZoneName: 'shortOffset',
    });
    this.formatDayOffset = new Intl.DateTimeFormat(locale, { ...day, timeZoneName: 'shortOffset' });
    this.revealSelection();
  }

  @Watch('value')
  revealSelection(next: string | null | undefined = this.value): void {
    this.value = next ?? '';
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
    this.internals.setFormValue(this.unavailable ? null : (selected?.start ?? null), this.value);
    if (!this.unavailable && !selected && (this.required || this.value)) {
      this.internals.setValidity(
        this.value ? { customError: true } : { valueMissing: true },
        this.invalidLabel,
        this.validationAnchor(),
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
    if (typeof state !== 'string') return;
    this.showError = false;
    this.value = state;
    this.revealSelection();
  }

  private validationAnchor(): HTMLElement | undefined {
    const day = this.days.find(({ id }) => id === this.dayId);
    const first = day?.slots.find(({ available }) => available);
    return (first && this.buttons.get(first.start)) ?? this.anchor;
  }

  /** Check native form constraints and fire invalid when the selection is invalid. */
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }

  /** Report native validity and focus the first available time on error. */
  reportValidity(): boolean {
    const valid = this.internals.reportValidity();
    if (!valid) this.validationAnchor()?.focus();
    return valid;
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

  private offset(date: Date): string | undefined {
    return this.formatTimeOffset?.formatToParts(date).find(({ type }) => type === 'timeZoneName')
      ?.value;
  }

  private range({ from, to }: Appointment): string {
    const sameDay = this.formatDate?.format(from) === this.formatDate?.format(to);
    if (this.offset(from) !== this.offset(to)) {
      const format = sameDay ? this.formatTimeOffset : this.formatDayOffset;
      if (format) return `${format.format(from)} – ${format.format(to)}`;
    }
    return (sameDay ? this.formatTime : this.formatRangeDay)?.formatRange(from, to) ?? '';
  }

  render() {
    const day = this.days.find(({ id }) => id === this.dayId);
    const slots = day?.slots ?? [];
    const tabIndex = slots.findIndex(({ start }) => start === this.tabStop);
    const zone = supportedZone(this.timeZone) ? this.timeZone : 'UTC';
    const startLabels = new Map<string, string>();
    const labelCounts = new Map<string, number>();
    for (const { start, from } of slots) {
      const label = this.formatTime?.format(from) ?? '';
      startLabels.set(start, label);
      labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1);
    }
    const zones = [
      ...new Set([
        zone,
        ...fieldText(this.timeZones)
          .split(',')
          .map((item) => item.trim())
          .filter((item) => supportedZone(item)),
      ]),
    ];
    const selected = this.selected;
    const selectedDay = selected && this.days.find(({ slots }) => slots.includes(selected));
    return (
      <section class="picker" aria-label={this.label}>
        <div class="picker-heading">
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
        </div>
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
          tabIndex={-1}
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
              {(labelCounts.get(startLabels.get(start) ?? '') ?? 0) > 1
                ? this.formatTimeOffset?.format(from)
                : startLabels.get(start)}
            </button>
          ))}
        </div>
        <div class="picker-footer">
          <span part="summary" role="status">
            {selected && selectedDay
              ? `${selectedDay.name} · ${this.range(selected)} ${zone}`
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
        </div>
      </section>
    );
  }
}
