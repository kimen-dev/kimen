import {
  AttrDeserialize,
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
import type { KiFormSchema } from '../ki-form/ki-form.schema';
import type { KiFormSubmission } from '../ki-form/ki-form';

export interface KiWizardItem {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly schema?: KiFormSchema;
}

interface AuthoredStep {
  readonly id: string;
  readonly label: string;
  readonly element: HTMLKiWizardStepElement;
}

/**
 * An ordered form with step-by-step validation and progress.
 *
 * @whenToUse Guide a person through a setup or other multi-step task.
 * @whenNotToUse Use ki-form for one short form or ki-stepper for passive progress.
 * @catalogAction ki-finish
 * @slot - Direct ki-wizard-step children in task order.
 * @part footer - Progress text and navigation actions.
 * @cssprop --ki-wizard-footer-border - Rule above the navigation.
 */
@Component({ tag: 'ki-wizard', styleUrl: 'ki-wizard.css', shadow: true })
export class KiWizard {
  @Element() private host!: HTMLElement;

  /** Name of the progress indicator.
   * @catalogRequired
   */
  @Prop() label = 'Setup';
  /** Steps with generated fields. Omit to use authored steps. */
  @Prop({ attribute: null }) steps?: readonly KiWizardItem[];
  /** Active step identifier. Defaults to the first step. */
  @Prop({ mutable: true, reflect: true }) current?: string;
  /** Require a valid current step before moving forward. */
  @Prop() linear = true;

  @AttrDeserialize('linear')
  protected deserializeLinear(value: string | null): boolean {
    return value !== 'false';
  }
  /** Text for the back action. */
  @Prop() backLabel = 'Back';
  /** Text for the next action. */
  @Prop() nextLabel = 'Next';
  /** Text for the finish action. */
  @Prop() finishLabel = 'Finish';
  /** Step count with {current} and {total} placeholders. */
  @Prop() countLabel = 'Step {current} of {total}';
  /** Optional localized trailing status, such as a saved-draft message. */
  @Prop() statusLabel?: string;
  /** Progress label for a completed step. */
  @Prop() doneLabel = 'Completed';
  /** Progress label for the current step. */
  @Prop() currentLabel = 'Current';
  /** Progress label for an incomplete step. */
  @Prop() upcomingLabel = 'Not started';
  /** Progress label for an invalid step. */
  @Prop() errorLabel = 'Check this step';
  /** Placeholder for a generated schema choice menu. */
  @Prop() chooseLabel = 'Choose';
  /** Error shown when a generated schema integer contains a fraction. */
  @Prop() integerLabel = 'Enter a whole number.';
  /** Error for a schema answer shorter than the {limit} character minimum. */
  @Prop() minLengthLabel = 'Enter at least {limit} characters.';
  /** Error for a schema answer longer than the {limit} character maximum. */
  @Prop() maxLengthLabel = 'Enter no more than {limit} characters.';

  /** Emitted after the user moves to another step. */
  @Event({ eventName: 'ki-step-change', bubbles: true, composed: true, cancelable: false })
  kiStepChange!: EventEmitter<{ current: string }>;

  /** Emitted with the native form entries of every step once all are valid. */
  @Event({ eventName: 'ki-finish', bubbles: true, composed: true, cancelable: false })
  kiFinish!: EventEmitter<KiFormSubmission>;

  @State() private authored: AuthoredStep[] = [];
  @State() private configured: readonly KiWizardItem[] = [];
  @State() private completed = new Set<string>();
  @State() private invalid: string | undefined;

  private readonly generated = new Map<string, HTMLKiWizardStepElement>();
  private readonly anonymousIds = new WeakMap<HTMLKiWizardStepElement, string>();
  private nextId = 0;
  private observer: MutationObserver | undefined;
  private moving = false;
  private rendered = false;
  private reconcilingCurrent = false;
  private pendingFocus: { id: string; invalid: boolean } | undefined;

  connectedCallback(): void {
    this.syncSteps();
    this.syncAuthored();
    this.observer = new MutationObserver(this.syncAuthored);
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['step-id', 'id', 'label'],
    });
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
  }

  componentDidRender(): void {
    this.rendered = true;
    const active = this.activeIndex;
    for (const [index, item] of this.authored.entries()) {
      // The slot stays mounted so backtracking preserves user edits.
      item.element.active = !this.steps && index === active;
    }
    const focus = this.pendingFocus;
    if (focus) {
      this.pendingFocus = undefined;
      const element = this.stepElement(focus.id);
      if (element) {
        requestAnimationFrame(() => {
          if (this.roster[this.activeIndex]?.id === focus.id) void element.focusStep(focus.invalid);
        });
      }
    }
  }

  private syncAuthored = (records?: MutationRecord[]): void => {
    if (
      records &&
      !records.some(({ target }) => target === this.host || target.parentNode === this.host)
    )
      return;
    const steps = [...this.host.children].flatMap((element) => {
      if (element.tagName !== 'KI-WIZARD-STEP') return [];
      const stepId = element.getAttribute('step-id')?.trim() ?? '';
      return [
        {
          id: stepId === '' ? element.id.trim() : stepId,
          label: element.getAttribute('label') ?? '',
          element: element as HTMLKiWizardStepElement,
        },
      ];
    });
    this.authored = this.uniqueIds(steps, (step, used) => {
      const known = this.anonymousIds.get(step.element);
      if (known && !used.has(known)) return known;
      let id: string;
      do {
        id = `step-${String(++this.nextId)}`;
      } while (used.has(id));
      this.anonymousIds.set(step.element, id);
      return id;
    });
    this.syncCurrent();
  };

  @Watch('steps')
  syncSteps(): void {
    let index = 0;
    this.configured = this.uniqueIds(this.steps ?? [], (_step, used) => {
      let id: string;
      do {
        id = `step-${String(++index)}`;
      } while (used.has(id));
      return id;
    });
    this.syncCurrent();
  }

  private uniqueIds<T extends KiWizardItem>(
    steps: readonly T[],
    fallback: (step: T, reserved: ReadonlySet<string>) => string,
  ): T[] {
    const reserved = new Set(steps.map(({ id }) => id));
    const seen = new Set<string>();
    return steps.map((step) => {
      if (step.id && !seen.has(step.id)) {
        seen.add(step.id);
        return step;
      }
      const id = fallback(step, reserved);
      reserved.add(id);
      return { ...step, id };
    });
  }

  private syncCurrent(): void {
    const active = this.roster[this.activeIndex];
    if (!active || active.id === this.current) return;
    this.reconcilingCurrent = true;
    this.current = active.id;
    this.reconcilingCurrent = false;
  }

  @Watch('current')
  focusCurrent(): void {
    const active = this.roster[this.activeIndex];
    if (this.rendered && !this.reconcilingCurrent && active) {
      this.pendingFocus = { id: active.id, invalid: false };
    }
  }

  private get roster(): readonly KiWizardItem[] {
    return this.steps ? this.configured : this.authored;
  }

  private get activeIndex(): number {
    return Math.max(
      0,
      this.roster.findIndex(({ id }) => id === this.current),
    );
  }

  private stepElement(id: string): HTMLKiWizardStepElement | undefined {
    return this.steps
      ? this.generated.get(id)
      : this.authored.find((item) => item.id === id)?.element;
  }

  private go(id: string, invalid = false): void {
    this.current = id;
    this.pendingFocus = { id, invalid };
    this.kiStepChange.emit({ current: id });
  }

  private back = (): void => {
    const previous = this.roster[this.activeIndex - 1];
    if (previous && !this.moving) this.go(previous.id);
  };

  @Listen('ki-wizard-step-submit')
  onStepSubmit(event: Event): void {
    const active = this.roster[this.activeIndex];
    const step = active && this.stepElement(active.id);
    if (step && event.composedPath()[0] === step) {
      event.stopPropagation();
      void this.forward();
    }
  }

  private forward = async (): Promise<void> => {
    const roster = this.roster;
    const index = this.activeIndex;
    const item = roster[index];
    const current = item && this.stepElement(item.id);
    if (!item || !current || this.moving) return;
    this.moving = true;
    try {
      const next = roster[index + 1];
      if (!next) {
        await this.finish(roster, item.id);
        return;
      }
      if (this.linear && !(await current.validate())) {
        this.invalid = item.id;
        await current.focusStep(true);
        return;
      }
      this.invalid = undefined;
      this.completed = new Set([...this.completed, item.id]);
      this.go(next.id);
    } finally {
      this.moving = false;
    }
  };

  private async finish(roster: readonly KiWizardItem[], current: string): Promise<void> {
    const formData = new FormData();
    for (const item of roster) {
      const element = this.stepElement(item.id);
      if (!element) return;
      if (!(await element.validate())) {
        this.invalid = item.id;
        if (item.id === current) await element.focusStep(true);
        else this.go(item.id, true);
        return;
      }
      for (const [name, value] of await element.getFormData()) formData.append(name, value);
    }
    this.invalid = undefined;
    this.kiFinish.emit({ formData });
  }

  render() {
    const roster = this.roster;
    const active = this.activeIndex;
    const count = this.countLabel
      .replace('{current}', String(active + 1))
      .replace('{total}', String(roster.length));
    return (
      <div class="wizard">
        {roster.length > 0 && (
          <ki-stepper
            label={this.label}
            doneLabel={this.doneLabel}
            currentLabel={this.currentLabel}
            upcomingLabel={this.upcomingLabel}
            errorLabel={this.errorLabel}
            summaryLabel={this.countLabel}
          >
            {roster.map(({ id, label }, index) => (
              <ki-step
                key={id}
                state={
                  index === active
                    ? 'current'
                    : this.invalid === id
                      ? 'error'
                      : this.completed.has(id)
                        ? 'done'
                        : 'upcoming'
                }
                description={index === active && this.invalid === id ? this.errorLabel : ''}
              >
                {label}
              </ki-step>
            ))}
          </ki-stepper>
        )}
        <div class="wizard-body">
          {this.steps ? (
            roster.map(({ id, label, description, schema }, index) => (
              <ki-wizard-step
                key={id}
                stepId={id}
                label={label}
                description={description ?? ''}
                {...(schema ? { schema } : {})}
                chooseLabel={this.chooseLabel}
                integerLabel={this.integerLabel}
                {...{ minLengthLabel: this.minLengthLabel, maxLengthLabel: this.maxLengthLabel }}
                active={index === active}
                ref={(element: HTMLKiWizardStepElement | undefined) => {
                  if (element) this.generated.set(id, element);
                  else this.generated.delete(id);
                }}
              />
            ))
          ) : (
            <slot />
          )}
        </div>
        {roster.length > 0 && (
          <div part="footer">
            <span class="wizard-status" role="status">
              {count}
              {this.statusLabel && ` · ${this.statusLabel}`}
            </span>
            <ki-button
              type="button"
              variant="secondary"
              disabled={active === 0}
              onClick={this.back}
            >
              {this.backLabel}
            </ki-button>
            <ki-button
              type="button"
              variant="primary"
              onClick={() => {
                void this.forward();
              }}
            >
              {active === roster.length - 1 ? this.finishLabel : this.nextLabel}
            </ki-button>
          </div>
        )}
      </div>
    );
  }
}
