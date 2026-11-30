import '../../../icons/chevron-down.js';
import '../../../icons/search.js';
import { Component, Event, h, Prop, Watch } from '@stencil/core';
import { focusThroughShadow } from '../../utils/shadow-focus';
import type { KiMenuSelectDetail } from '../ki-menu/ki-menu';
import {
  isSelected,
  type KiFilterDefinition,
  type KiFilterOption,
  type KiFilterState,
  type KiFilterValue,
  normalizeFilterState,
  readFilters,
  readOptions,
} from './ki-filter-bar.state';

interface EventEmitter<T> {
  emit(detail: T): CustomEvent<T>;
}

interface AppliedFilter {
  key: string;
  value: string;
  label: string;
}

function choice(state: KiFilterState, key: string): KiFilterValue[string] | undefined {
  return Object.hasOwn(state, key) ? state[key] : undefined;
}

/**
 * Search and filter toolbar with removable applied choices and a result count.
 *
 * @whenToUse Narrow a list, table or board by several fields and show the applied choices.
 * @whenNotToUse Use a chip group for one quick filter, or a full query builder for expressions.
 * @part bar - The search landmark and card surface.
 * @part controls - The row of search, menu buttons and time ranges.
 * @part applied - The applied choices, clear action and result count.
 * @part results - Polite result status.
 */
@Component({ tag: 'ki-filter-bar', styleUrl: 'ki-filter-bar.css', shadow: true })
export class KiFilterBar {
  /** Menu definitions supplied as a JavaScript property. */
  @Prop({ attribute: null }) filters?: readonly KiFilterDefinition[];

  /** JSON array of menu definitions: key, label, options (value and label), and optional multiple. */
  @Prop({ attribute: 'filters' }) filtersJson?: string;

  /** Segmented time choices. The first is the unfiltered range. */
  @Prop({ attribute: null }) timeRanges?: readonly KiFilterOption[];

  /** JSON array of time-range choices with value and label. */
  @Prop({ attribute: 'time-ranges' }) timeRangesJson?: string;

  /** Applied search, timeRange and menu values. User edits replace this snapshot. */
  @Prop({ attribute: null, mutable: true }) value: KiFilterValue | undefined;

  /** Initial or programmatic filter state as a JSON object. */
  @Prop({ attribute: 'value' }) valueJson?: string;

  /**
   * Current result count from the data view. Omit to keep the count empty.
   * @minimum 0
   */
  @Prop() results?: number;

  /** Accessible name of the search landmark. */
  @Prop() label = 'Filters';

  /** Label and placeholder for the search field. */
  @Prop() searchLabel = 'Search';

  /** Accessible name of the time-range control. */
  @Prop() timeRangeLabel = 'Time range';

  /** Accessible name of the applied filter collection. */
  @Prop() appliedLabel = 'Applied filters';

  /** Label of the clear action. */
  @Prop() clearLabel = 'Clear all';

  /** Remove action name. Use {label} for the choice's label. */
  @Prop() removeLabel = 'Remove {label}';

  /** Status template. Use {count} for the current number of results. */
  @Prop() resultsLabel = '{count} results';

  /** Reports the full applied filter state after a user edit. */
  @Event({ eventName: 'ki-filter-change', cancelable: false })
  filterChange!: EventEmitter<{ value: KiFilterState }>;

  private search: HTMLKiInputElement | undefined;

  private get menus(): KiFilterDefinition[] {
    return readFilters(this.filters ?? this.filtersJson);
  }

  private get ranges(): KiFilterOption[] {
    return readOptions(this.timeRanges ?? this.timeRangesJson);
  }

  componentWillLoad(): void {
    this.value = this.snapshot();
  }

  @Watch('valueJson')
  protected readValueAttribute(value: string | undefined): void {
    this.value = normalizeFilterState(value, this.menus, this.ranges);
  }

  private snapshot(): KiFilterState {
    return normalizeFilterState(this.value ?? this.valueJson, this.menus, this.ranges);
  }

  private write(next: KiFilterValue): void {
    const menus = this.menus;
    const ranges = this.ranges;
    const value = normalizeFilterState(next, menus, ranges);
    if (JSON.stringify(value) === JSON.stringify(this.snapshot())) return;
    this.value = value;
    this.filterChange.emit({ value: normalizeFilterState(value, menus, ranges) });
  }

  private readonly onSearch = (event: InputEvent): void => {
    if (event.isComposing) return;
    const field = event.currentTarget as HTMLKiInputElement;
    this.write({ ...this.snapshot(), search: field.value });
  };

  private readonly onRange = (event: CustomEvent<{ value: string }>): void => {
    this.write({ ...this.snapshot(), timeRange: event.detail.value });
  };

  private select(filter: KiFilterDefinition, detail: KiMenuSelectDetail): void {
    const state = this.snapshot();
    const previous = choice(state, filter.key);
    const selected = typeof previous === 'string' ? [previous] : (previous ?? []);
    const value = filter.multiple
      ? detail.checked
        ? [...selected, detail.value]
        : selected.filter((item) => item !== detail.value)
      : detail.value;
    this.write({ ...state, [filter.key]: value });
  }

  private remove(event: CustomEvent, chip: AppliedFilter): void {
    // Chip normally removes itself. This list is owned by Stencil's render.
    event.preventDefault();
    const current = event.currentTarget as HTMLKiChipElement;
    const next =
      current.nextElementSibling?.shadowRoot?.querySelector<HTMLElement>('[part="remove"]');
    if (next) next.focus();
    else if (this.search) focusThroughShadow(this.search);
    const state = this.snapshot();
    const selected = choice(state, chip.key);
    this.write({
      ...state,
      [chip.key]:
        typeof selected === 'string' ? '' : (selected?.filter((item) => item !== chip.value) ?? []),
    });
  }

  private readonly clear = (): void => {
    if (this.search) focusThroughShadow(this.search);
    this.write({});
  };

  private applied(
    state: KiFilterState,
    menus: KiFilterDefinition[],
    ranges: KiFilterOption[],
  ): AppliedFilter[] {
    const applied: AppliedFilter[] = [];
    if (state.search) applied.push({ key: 'search', value: state.search, label: state.search });
    for (const { key, label, options } of menus) {
      for (const option of options) {
        if (isSelected(choice(state, key), option.value)) {
          applied.push({ key, value: option.value, label: `${label}: ${option.label}` });
        }
      }
    }
    const range = ranges.find(({ value }) => value === state.timeRange);
    if (range && range !== ranges[0]) applied.push({ key: 'timeRange', ...range });
    return applied;
  }

  render() {
    const menus = this.menus;
    const ranges = this.ranges;
    const state = normalizeFilterState(this.value ?? this.valueJson, menus, ranges);
    const applied = this.applied(state, menus, ranges);
    const count = this.results;
    const hasCount = typeof count === 'number' && Number.isFinite(count) && count >= 0;
    return (
      <div part="bar" role="search" aria-label={this.label}>
        <div part="controls">
          <ki-input
            id="filter-search"
            size="sm"
            type="search"
            label={this.searchLabel}
            labelHidden={true}
            placeholder={this.searchLabel}
            value={state.search}
            onInput={this.onSearch}
            ref={(field) => {
              this.search = field;
            }}
          >
            <ki-icon slot="start" name="search" size="sm" />
          </ki-input>
          {menus.map((menu, index) => {
            const id = `filter-${String(index)}`;
            return (
              <div class="filter" key={menu.key}>
                <ki-button id={id} type="button" size="sm" variant="outline">
                  {menu.label}
                  <ki-icon slot="end" name="chevron-down" size="sm" />
                </ki-button>
                <ki-menu
                  anchor={id}
                  onKi-select={(event) => {
                    this.select(menu, event.detail);
                  }}
                >
                  {menu.options.map((option) => (
                    <ki-menu-item
                      key={option.value}
                      value={option.value}
                      type={menu.multiple ? 'checkbox' : 'radio'}
                      checked={isSelected(choice(state, menu.key), option.value)}
                    >
                      {option.label}
                    </ki-menu-item>
                  ))}
                </ki-menu>
              </div>
            );
          })}
          {ranges.length > 0 && (
            <ki-segmented-control
              size="sm"
              label={this.timeRangeLabel}
              value={state.timeRange}
              onKi-change={this.onRange}
            >
              {ranges.map((range) => (
                <ki-segment key={range.value} value={range.value}>
                  {range.label}
                </ki-segment>
              ))}
            </ki-segmented-control>
          )}
        </div>
        <div part="applied" class={{ empty: !applied.length && !hasCount }}>
          {applied.length > 0 && [
            <ki-chip-group key="chips" label={this.appliedLabel} type="input">
              {applied.map((chip) => {
                const key = JSON.stringify([chip.key, chip.value]);
                return (
                  <ki-chip
                    key={key}
                    value={key}
                    size="sm"
                    removable={true}
                    removeLabel={this.removeLabel.replaceAll('{label}', () => chip.label)}
                    onKi-remove={(event) => {
                      this.remove(event, chip);
                    }}
                  >
                    {chip.label}
                  </ki-chip>
                );
              })}
            </ki-chip-group>,
            <ki-button
              key="clear"
              type="button"
              size="sm"
              variant="quaternary"
              onClick={this.clear}
            >
              {this.clearLabel}
            </ki-button>,
          ]}
          <span part="results" role="status">
            {hasCount ? this.resultsLabel.replaceAll('{count}', String(Math.floor(count))) : ''}
          </span>
        </div>
      </div>
    );
  }
}
