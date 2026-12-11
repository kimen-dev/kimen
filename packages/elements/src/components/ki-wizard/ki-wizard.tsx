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
import { localizer, watchLocale } from '../../utils/locale';
import type { KiFormSchema } from '../ki-form/ki-form.schema';
import type { KiFormSubmission } from '../ki-form/ki-form';
import {
  readWizardEntries,
  uniqueWizardSteps,
  wizardActiveIndex,
  wizardStepState,
} from './ki-wizard.state';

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

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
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
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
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
    this.authored = uniqueWizardSteps(steps, (step, used) => {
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
    this.configured = uniqueWizardSteps(this.steps ?? [], (_step, used) => {
      let id: string;
      do {
        id = `step-${String(++index)}`;
      } while (used.has(id));
      return id;
    });
    this.syncCurrent();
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
    return wizardActiveIndex(this.roster, this.current);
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
    const result = await readWizardEntries(roster, ({ id }) => this.stepElement(id));
    if (!result) return;
    if ('invalid' in result) {
      this.invalid = result.invalid;
      if (result.invalid === current) await this.stepElement(current)?.focusStep(true);
      else this.go(result.invalid, true);
      return;
    }
    const formData = new FormData();
    for (const [name, value] of result.entries) formData.append(name, value);
    this.invalid = undefined;
    this.kiFinish.emit({ formData });
  }

  render() {
    const text = localizer(this.host, 'ki-wizard');
    const roster = this.roster;
    const active = this.activeIndex;
    const count = text('countLabel', this.countLabel)
      .replace('{current}', String(active + 1))
      .replace('{total}', String(roster.length));
    return (
      <div class="wizard">
        {roster.length > 0 && (
          <ki-stepper
            label={text('label', this.label)}
            doneLabel={text('doneLabel', this.doneLabel)}
            currentLabel={text('currentLabel', this.currentLabel)}
            upcomingLabel={text('upcomingLabel', this.upcomingLabel)}
            errorLabel={text('errorLabel', this.errorLabel)}
            summaryLabel={text('countLabel', this.countLabel)}
          >
            {roster.map(({ id, label }, index) => (
              <ki-step
                key={id}
                state={wizardStepState(id, index === active, this.invalid, this.completed)}
                description={
                  index === active && this.invalid === id ? text('errorLabel', this.errorLabel) : ''
                }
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
                chooseLabel={text('chooseLabel', this.chooseLabel)}
                integerLabel={text('integerLabel', this.integerLabel)}
                {...{
                  minLengthLabel: text('minLengthLabel', this.minLengthLabel),
                  maxLengthLabel: text('maxLengthLabel', this.maxLengthLabel),
                }}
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
              {text('backLabel', this.backLabel)}
            </ki-button>
            <ki-button
              type="button"
              variant="primary"
              onClick={() => {
                void this.forward();
              }}
            >
              {active === roster.length - 1
                ? text('finishLabel', this.finishLabel)
                : text('nextLabel', this.nextLabel)}
            </ki-button>
          </div>
        )}
      </div>
    );
  }
}
