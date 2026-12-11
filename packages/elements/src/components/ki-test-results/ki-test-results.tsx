import '../../../icons/ban.js';
import '../../../icons/circle-check.js';
import '../../../icons/circle-x.js';
import '../../../icons/refresh-cw.js';
import '../../../icons/square-check.js';
import { Element, Component, Event, type EventEmitter, h, Prop, State } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import type { KiStackFrameLocation } from '../ki-stack-trace/ki-stack-trace.model';
import {
  type KiTestStatus,
  type KiTestSuite,
  type KiTestSummary,
  readSuites,
  readSummary,
  summarize,
} from './ki-test-results.model';

const icons = { passed: 'circle-check', failed: 'circle-x', skipped: 'ban' } as const;
const statuses = ['passed', 'failed', 'skipped'] as const;
type Filter = 'all' | KiTestStatus;

/**
 * Summarizes a test run with filterable suites and readable assertion details.
 *
 * @whenToUse explain which automated tests ran, what failed and where to investigate.
 * @whenNotToUse stream raw terminal output or show a single summary statistic.
 * @catalogAction ki-rerun-failed
 * @part panel - Outer test report.
 * @part totals - Status counts.
 * @part bar - Visual distribution of the counts.
 * @part test - A test row.
 * @part failure - A failed row and its details.
 */
@Component({ tag: 'ki-test-results', styleUrl: 'ki-test-results.css', shadow: true })
export class KiTestResults {
  @Element() private readonly host!: HTMLElement;

  /**
   * Suites and tests. HTML accepts a JSON array.
   * @attributeType string
   * @catalogRequired
   */
  @Prop({ attribute: 'suites' }) suites: readonly KiTestSuite[] | string = '[]';

  /**
   * Optional explicit totals. HTML accepts a JSON object.
   * @attributeType string
   */
  @Prop({ attribute: 'summary' }) summary?: KiTestSummary | string;

  /** Runner name displayed after the report heading. */
  @Prop() runner?: string;

  /** Host-only callback creates source viewer links for nested traces. */
  @Prop() resolveFrameHref?: (frame: KiStackFrameLocation) => string | undefined;

  /** Visible report title. */
  @Prop() heading = 'Test run';

  /** Accessible name of the totals. */
  @Prop() summaryLabel = 'Summary';

  /** Accessible filter group name. */
  @Prop() filtersLabel = 'Filter test results';

  /** Shows every test. */
  @Prop() allLabel = 'All';

  /** Passed filter label. */
  @Prop() passedFilterLabel = 'Passed';

  /** Failed filter label. */
  @Prop() failedFilterLabel = 'Failed';

  /** Skipped filter label. */
  @Prop() skippedFilterLabel = 'Skipped';

  /** Passed status text. */
  @Prop() passedLabel = 'passed';

  /** Failed status text. */
  @Prop() failedLabel = 'failed';

  /** Skipped status text. */
  @Prop() skippedLabel = 'skipped';

  /** Request to rerun failed tests. */
  @Prop() rerunLabel = 'Re-run failed';

  /** Label for the expected value of a failed assertion. */
  @Prop() expectedLabel = 'Expected';

  /** Label for the received value of a failed assertion. */
  @Prop() receivedLabel = 'Received';

  /** Duration label. The value in milliseconds replaces {ms}. */
  @Prop() durationLabel = '{ms} ms';

  /** Empty suite filter result. */
  @Prop() emptyLabel = 'No matching tests';

  /** The reader requests that the application rerun the failed tests. */
  @Event({ eventName: 'ki-rerun-failed', cancelable: false })
  rerun!: EventEmitter<void>;

  @State() private filter: Filter = 'all';

  private readonly requestRerun = (): void => {
    this.rerun.emit();
  };

  private duration(ms: number | undefined): string | undefined {
    const text = localizer(this.host, 'ki-test-results');
    return ms === undefined
      ? undefined
      : text('durationLabel', this.durationLabel).replace('{ms}', String(ms));
  }

  private setFilter(filter: Filter, event: globalThis.Event): void {
    this.filter = filter;
    const button = event.currentTarget as HTMLKiButtonElement;
    button.selected = true;
  }

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-test-results');
    // WebKit removes list semantics when CSS removes the markers.
    const listRole = 'list';
    const suites = readSuites(this.suites);
    const summary = readSummary(this.summary) ?? summarize(suites);
    const labels = {
      passed: text('passedLabel', this.passedLabel),
      failed: text('failedLabel', this.failedLabel),
      skipped: text('skippedLabel', this.skippedLabel),
    };
    const filters = {
      all: text('allLabel', this.allLabel),
      passed: text('passedFilterLabel', this.passedFilterLabel),
      failed: text('failedFilterLabel', this.failedFilterLabel),
      skipped: text('skippedFilterLabel', this.skippedFilterLabel),
    };
    const visible = suites
      .map((suite) => ({
        ...suite,
        tests: suite.tests.filter(({ status }) => this.filter === 'all' || status === this.filter),
      }))
      .filter(({ tests }) => tests.length);
    return (
      <section part="panel" aria-label={text('heading', this.heading)}>
        <div class="header">
          <ki-icon name="square-check" aria-hidden="true" />
          <strong>
            {this.runner
              ? `${text('heading', this.heading)} · ${this.runner}`
              : text('heading', this.heading)}
          </strong>
          <span class="time">{this.duration(summary.duration)}</span>
          {summary.failed > 0 && (
            <ki-button size="sm" variant="secondary" type="button" onClick={this.requestRerun}>
              <ki-icon slot="start" name="refresh-cw" />
              {text('rerunLabel', this.rerunLabel)}
            </ki-button>
          )}
        </div>
        <ul part="totals" aria-label={text('summaryLabel', this.summaryLabel)} role={listRole}>
          {statuses.map((status) => (
            <li class={status} key={status}>
              <ki-icon size="sm" name={icons[status]} aria-hidden="true" />
              <b class="time">{summary[status]}</b> {labels[status]}
            </li>
          ))}
        </ul>
        <div part="bar" aria-hidden="true">
          {statuses.map(
            (status) =>
              summary[status] > 0 && (
                <span key={status} class={status} style={{ flexGrow: String(summary[status]) }} />
              ),
          )}
        </div>
        <div class="filters" role="group" aria-label={text('filtersLabel', this.filtersLabel)}>
          {(['all', ...statuses] as const).map((filter) => (
            <ki-button
              key={filter}
              type="button"
              size="sm"
              variant="quaternary"
              toggle
              selected={this.filter === filter}
              onClick={(event) => {
                this.setFilter(filter, event);
              }}
            >
              {filters[filter]}
            </ki-button>
          ))}
        </div>
        {!visible.length && <span role="status">{text('emptyLabel', this.emptyLabel)}</span>}
        {visible.map((suite, index) => (
          <div class="suite" key={index} role="group" aria-label={suite.name}>
            <div class="header">
              <strong>{suite.name}</strong>
              <span class="time">{this.duration(suite.duration)}</span>
            </div>
            <ul class="suite-tests" role={listRole}>
              {suite.tests.map((test, testIndex) => {
                const error = typeof test.error === 'string' ? { message: test.error } : test.error;
                return (
                  <li part={test.status === 'failed' ? 'test failure' : 'test'} key={testIndex}>
                    <div class={`row ${test.status}`}>
                      <ki-icon name={icons[test.status]} size="sm" aria-hidden="true" />
                      <span class="name">{test.name}</span>
                      <span class="state">{labels[test.status]}</span>
                      <span class="time">{this.duration(test.duration)}</span>
                    </div>
                    {test.status === 'failed' && error && (
                      <div class="error">
                        <p>{error.message}</p>
                        {error.expected !== undefined && (
                          <del>{`− ${text('expectedLabel', this.expectedLabel)} ${error.expected}`}</del>
                        )}
                        {error.received !== undefined && (
                          <ins>{`+ ${text('receivedLabel', this.receivedLabel)} ${error.received}`}</ins>
                        )}
                        {error.stack && (
                          <ki-stack-trace
                            trace={error.stack}
                            {...(this.resolveFrameHref
                              ? { resolveFrameHref: this.resolveFrameHref }
                              : {})}
                          />
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    );
  }
}
