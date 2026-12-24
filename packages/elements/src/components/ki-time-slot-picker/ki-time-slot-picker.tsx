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
import { localizer, watchLocale } from '../../utils/locale';
import { fieldText } from '../../utils/field-message';
import { getKeyboardIntent, isNavigationIntent } from '../../utils/keyboard-intent';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { rovingTabIndex } from '../../utils/roving-focus';
import {
  appointmentFormats,
  appointmentLabels,
  type Appointment,
  type KiTimeSlot,
  readSlots,
  schedule,
  supportedZone,
} from './ki-time-slot-picker.schedule';
import {
  appointmentDay,
  appointmentFocus,
  appointmentSelection,
  selectedAppointment,
} from './ki-time-slot-picker.selection';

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
  private formats: ReturnType<typeof appointmentFormats> | undefined;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    // The validity message is written outside render: write it again.
    this.unwatchLocale = watchLocale(this.host, () => {
      this.syncForm();
    });
  }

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
    return selectedAppointment(this.days, this.value);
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
    this.formats = appointmentFormats(locale, timeZone);
    this.revealSelection();
  }

  @Watch('value')
  revealSelection(next: string | null | undefined = this.value): void {
    this.value = next ?? '';
    const day = appointmentDay(this.days, this.value, this.dayId);
    this.dayId = day?.id;
    this.tabStop = this.selected?.start ?? appointmentFocus(day?.slots ?? [], -1, 'first')?.start;
    this.syncForm();
  }

  @Watch('disabled')
  @Watch('required')
  syncForm(): void {
    const selected = this.selected;
    this.internals.setFormValue(this.unavailable ? null : (selected?.start ?? null), this.value);
    if (!this.unavailable && !selected && (this.required || this.value)) {
      const text = localizer(this.host, 'ki-time-slot-picker');
      this.internals.setValidity(
        this.value ? { customError: true } : { valueMissing: true },
        text('invalidLabel', this.invalidLabel),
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

  /**
   * Validity of the picker, as on a native form control: which constraint
   * fails, if any.
   * When NOT to use: do not read it to style the picker; the picker shows its
   * own invalid state after a blocked submission.
   */
  get validity(): ValidityState {
    return this.internals.validity;
  }

  /**
   * Validation message for the current validity state. Empty when the picker
   * is valid.
   * When NOT to use: do not parse or localize it in application code; set
   * `invalid-label` for the wording.
   */
  get validationMessage(): string {
    return this.internals.validationMessage;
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
    this.tabStop = appointmentFocus(day.slots, -1, 'first')?.start;
  };

  private selectZone = (event: Event): void => {
    event.stopPropagation();
    const { value } = event.currentTarget as HTMLKiSelectElement;
    if (!this.unavailable && supportedZone(value)) this.timeZone = value;
  };

  private selectSlot(start: string): void {
    if (this.unavailable || !appointmentSelection(this.days, start, this.value)) return;
    this.value = start;
    this.kiChange.emit({ value: start });
  }

  private navigate(event: KeyboardEvent, slots: readonly Appointment[], index: number): void {
    if (this.unavailable || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = this.host.matches(':dir(rtl)') ? 'rtl' : 'ltr';
    const intent = getKeyboardIntent(event.key, 'both', direction);
    if (!isNavigationIntent(intent)) return;
    event.preventDefault();
    const target = appointmentFocus(slots, index, intent);
    if (target) {
      this.tabStop = target.start;
      this.buttons.get(target.start)?.focus();
    }
  }

  private confirm = (): void => {
    if (!this.unavailable && this.selected) this.kiConfirm.emit({ value: this.value });
  };

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-time-slot-picker');
    const day = this.days.find(({ id }) => id === this.dayId);
    const slots = day?.slots ?? [];
    const tabIndex = slots.findIndex(({ start }) => start === this.tabStop);
    const zone = supportedZone(this.timeZone) ? this.timeZone : 'UTC';
    const labels = this.formats ? appointmentLabels(slots, this.formats) : [];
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
      <section class="picker" aria-label={text('label', this.label)}>
        <div class="picker-heading">
          <h2>{text('label', this.label)}</h2>
          {zones.length > 1 ? (
            <ki-select
              size="sm"
              label={text('timeZoneLabel', this.timeZoneLabel)}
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
              {text('timeZoneLabel', this.timeZoneLabel)}: {zone}
            </span>
          )}
        </div>
        {this.days.length > 0 && (
          <ki-segmented-control
            label={text('dayLabel', this.dayLabel)}
            value={this.dayId ?? ''}
            size="sm"
            fullWidth
            onKi-change={this.selectDay}
          >
            {this.days.map(({ id, shortName }) => (
              <ki-segment key={id} value={id} disabled={this.unavailable}>
                {shortName}
              </ki-segment>
            ))}
          </ki-segmented-control>
        )}
        <div
          part="slots"
          role="group"
          aria-label={
            day
              ? text('slotsLabel', this.slotsLabel).replace('{date}', day.name)
              : text('emptyLabel', this.emptyLabel)
          }
          tabIndex={-1}
          ref={(el) => {
            this.anchor = el;
          }}
        >
          {slots.map(({ start, available }, index) => (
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
              {labels[index]}
            </button>
          ))}
        </div>
        <div class="picker-footer">
          <span part="summary" role="status">
            {selected && selectedDay
              ? `${selectedDay.name} · ${this.formats?.range(selected, selectedDay.slots) ?? ''} ${zone}`
              : this.showError && !this.internals.validity.valid
                ? this.internals.validationMessage
                : ''}
            {!slots.some(({ available }) => available) && (
              <span class="availability">{text('emptyLabel', this.emptyLabel)}</span>
            )}
          </span>
          <ki-button
            type="button"
            variant="primary"
            disabled={this.unavailable || !selected}
            onClick={this.confirm}
          >
            {text('confirmLabel', this.confirmLabel)}
          </ki-button>
        </div>
      </section>
    );
  }
}
