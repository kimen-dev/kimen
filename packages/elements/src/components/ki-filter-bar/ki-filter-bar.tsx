import '../../../icons/chevron-down.js';
import '../../../icons/search.js';
import { Build, Component, Element, Event, h, Prop, State, Watch } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { focusThroughShadow } from '../../utils/shadow-focus';
import { focusAfterChipRemoval, isChip, parentChipGroup } from '../ki-chip/ki-chip.dom';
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

const SEGMENT_LIMIT = 5;

// Stencil eagerly wires literal JSX tags into the direct registration entry.
// These tags register through their own modules only when a configuration needs them.
const Menu = 'ki-menu';
const MenuItem = 'ki-menu-item';
const Segment = 'ki-segment';
const SegmentedControl = 'ki-segmented-control';
const Select = 'ki-select';
const Option = 'ki-option';
const Chip = 'ki-chip';
const ChipGroup = 'ki-chip-group';
const Button = 'ki-button';

function register(module: object): void {
  const { defineCustomElement } = module as { defineCustomElement?: () => void };
  defineCustomElement?.();
}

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
 * @slot actions - Optional toolbar action at the inline end of the controls.
 * @part bar - The search landmark and card surface.
 * @part controls - The row of search, menu buttons and time ranges.
 * @part applied - The applied choices, clear action and result count.
 * @part results - Polite result status.
 */
@Component({ tag: 'ki-filter-bar', styleUrl: 'ki-filter-bar.css', shadow: true })
export class KiFilterBar {
  @Element() private readonly host!: HTMLElement;

  /** Menu definitions supplied as a JavaScript property. */
  @Prop({ attribute: null }) filters?: readonly KiFilterDefinition[];

  /** Presents filter choices as `ki-chip` toggles. */
  @Prop({ reflect: true }) quick?: boolean;

  /** JSON array of menu definitions: key, label, options (value and label), and optional multiple. */
  @Prop({ attribute: 'filters' }) filtersJson?: string;

  /** Time choices. Up to five use a segmented track. The first is the unfiltered range. */
  @Prop({ attribute: null }) timeRanges?: readonly KiFilterOption[];

  /** JSON array of time-range choices with value and label. */
  @Prop({ attribute: 'time-ranges' }) timeRangesJson?: string;

  /** Applied search, timeRange and menu values. Reads resolve against the latest choices. */
  @Prop({ attribute: null, mutable: true }) get value(): KiFilterValue | undefined {
    return this.snapshot();
  }

  set value(value: KiFilterValue | undefined) {
    this.authoredValue = value;
  }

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

  @State() private authoredValue: KiFilterValue | string | undefined;

  private search: HTMLKiInputElement | undefined;

  private get menus(): KiFilterDefinition[] {
    return readFilters(this.filters ?? this.filtersJson);
  }

  private get ranges(): KiFilterOption[] {
    return readOptions(this.timeRanges ?? this.timeRangesJson);
  }

  componentWillRender(): Promise<void> | void {
    if (!Build.isBrowser) return;
    const menus = this.menus;
    const ranges = this.ranges;
    const hasApplied = this.applied(this.snapshot(), menus, ranges).length > 0;
    const pending: Promise<unknown>[] = [];
    if ((menus.length || hasApplied) && !customElements.get(Button)) {
      pending.push(import('../ki-button/ki-button').then(register));
    }
    if (menus.length && !this.quick) {
      if (!customElements.get(Menu)) pending.push(import('../ki-menu/ki-menu').then(register));
      if (!customElements.get(MenuItem)) {
        pending.push(import('../ki-menu-item/ki-menu-item').then(register));
      }
    }
    if (ranges.length > SEGMENT_LIMIT) {
      if (!customElements.get(Select))
        pending.push(import('../ki-select/ki-select').then(register));
      if (!customElements.get(Option))
        pending.push(import('../ki-option/ki-option').then(register));
    } else if (ranges.length) {
      if (!customElements.get(SegmentedControl)) {
        pending.push(import('../ki-segmented-control/ki-segmented-control').then(register));
      }
      if (!customElements.get(Segment))
        pending.push(import('../ki-segment/ki-segment').then(register));
    }
    if (hasApplied || (this.quick && menus.length)) {
      if (!customElements.get(ChipGroup))
        pending.push(import('../ki-chip-group/ki-chip-group').then(register));
      if (!customElements.get(Chip)) pending.push(import('../ki-chip/ki-chip').then(register));
    }
    if (pending.length) {
      return Promise.all(pending).then(() => {
        const updatedMenus = this.menus;
        const updatedRanges = this.ranges;
        if (
          menus.length !== updatedMenus.length ||
          ranges.length !== updatedRanges.length ||
          hasApplied !== this.applied(this.snapshot(), updatedMenus, updatedRanges).length > 0
        ) {
          return this.componentWillRender();
        }
      });
    }
  }

  // The guarded renderer writes attributes before connecting the element.
  @Watch('valueJson', { immediate: true })
  protected readValueAttribute(value: string | undefined): void {
    this.authoredValue = value;
  }

  private snapshot(): KiFilterState {
    return normalizeFilterState(this.authoredValue ?? this.valueJson, this.menus, this.ranges);
  }

  private write(next: KiFilterValue): void {
    const value = normalizeFilterState(next, this.menus, this.ranges);
    if (JSON.stringify(value) === JSON.stringify(this.snapshot())) return;
    this.authoredValue = value;
    this.filterChange.emit({ value: this.snapshot() });
  }

  private readonly onSearch = (event: InputEvent): void => {
    if (event.isComposing) return;
    const field = event.currentTarget as HTMLKiInputElement;
    this.write({ ...this.snapshot(), search: field.value });
  };

  private readonly onRange = (event: CustomEvent<{ value: string }>): void => {
    this.write({ ...this.snapshot(), timeRange: event.detail.value });
  };

  private readonly onSelectRange = (event: Event): void => {
    const select = event.currentTarget as HTMLKiSelectElement;
    this.write({ ...this.snapshot(), timeRange: select.value });
  };

  private select(
    filter: KiFilterDefinition,
    detail: Pick<KiMenuSelectDetail, 'value' | 'checked'>,
  ): void {
    const state = this.snapshot();
    const previous = choice(state, filter.key);
    const selected = typeof previous === 'string' ? [previous] : (previous ?? []);
    const value = filter.multiple
      ? detail.checked
        ? [...selected, detail.value]
        : selected.filter((item) => item !== detail.value)
      : this.quick && !detail.checked
        ? ''
        : detail.value;
    this.write({ ...state, [filter.key]: value });
  }

  private removeChip(event: CustomEvent, chip: AppliedFilter): void {
    // Chip normally removes itself. This list is owned by Stencil's render.
    event.preventDefault();
    const current = event.currentTarget as HTMLKiChipElement;
    const group = parentChipGroup(current);
    if (group) {
      const siblings = Array.from(group.children).filter(isChip);
      focusAfterChipRemoval(group, siblings, siblings.indexOf(current));
    }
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
    if (state.search && !this.quick)
      applied.push({ key: 'search', value: state.search, label: state.search });
    for (const { key, label, options } of this.quick ? [] : menus) {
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

  private unwatchLocale: (() => void) | undefined;

  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    const text = localizer(this.host, 'ki-filter-bar');
    const menus = this.menus;
    const ranges = this.ranges;
    const state = normalizeFilterState(this.authoredValue ?? this.valueJson, menus, ranges);
    const applied = this.applied(state, menus, ranges);
    const count = this.results;
    const hasCount = typeof count === 'number' && Number.isFinite(count) && count >= 0;
    return (
      <div part="bar" role="search" aria-label={text('label', this.label)}>
        <div part="controls">
          <ki-input
            id="filter-search"
            size="sm"
            type="search"
            label={text('searchLabel', this.searchLabel)}
            labelHidden={true}
            placeholder={text('searchLabel', this.searchLabel)}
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
            if (this.quick) {
              return (
                <ChipGroup key={menu.key} label={menu.label} type="filter">
                  {menu.options.map((option, optionIndex) => (
                    <Chip
                      id={`${id}-choice-${String(optionIndex)}`}
                      key={option.value}
                      value={option.value}
                      size="sm"
                      selected={isSelected(choice(state, menu.key), option.value)}
                      onKi-change={(event) => {
                        this.select(menu, { value: option.value, checked: event.detail.selected });
                      }}
                    >
                      {option.label}
                    </Chip>
                  ))}
                </ChipGroup>
              );
            }
            return (
              <div class="filter" key={menu.key}>
                <Button id={id} type="button" size="sm" variant="outline">
                  {menu.label}
                  <ki-icon slot="end" name="chevron-down" size="sm" />
                </Button>
                <Menu
                  anchor={id}
                  onKi-select={(event) => {
                    this.select(menu, event.detail);
                  }}
                >
                  {menu.options.map((option) => (
                    <MenuItem
                      key={option.value}
                      value={option.value}
                      type={menu.multiple ? 'checkbox' : 'radio'}
                      checked={isSelected(choice(state, menu.key), option.value)}
                    >
                      {option.label}
                    </MenuItem>
                  ))}
                </Menu>
              </div>
            );
          })}
          {ranges.length > SEGMENT_LIMIT && (
            <Select
              size="sm"
              label={text('timeRangeLabel', this.timeRangeLabel)}
              value={state.timeRange}
              onChange={this.onSelectRange}
            >
              {ranges.map((range) => (
                <Option key={range.value} value={range.value}>
                  {range.label}
                </Option>
              ))}
            </Select>
          )}
          {ranges.length > 0 && ranges.length <= SEGMENT_LIMIT && (
            <SegmentedControl
              size="sm"
              label={text('timeRangeLabel', this.timeRangeLabel)}
              value={state.timeRange}
              onKi-change={this.onRange}
            >
              {ranges.map((range) => (
                <Segment key={range.value} value={range.value}>
                  {range.label}
                </Segment>
              ))}
            </SegmentedControl>
          )}
          <slot name="actions" />
        </div>
        <div
          part="applied"
          class={{ empty: !applied.length && !hasCount, 'count-only': !applied.length }}
        >
          {applied.length > 0 && [
            <ChipGroup
              key="chips"
              label={text('appliedLabel', this.appliedLabel)}
              type="input"
              focusTarget="filter-search"
            >
              {applied.map((chip) => {
                const key = JSON.stringify([chip.key, chip.value]);
                return (
                  <Chip
                    key={key}
                    value={key}
                    size="sm"
                    removable={true}
                    removeAriaLabel={text('removeLabel', this.removeLabel).replaceAll(
                      '{label}',
                      () => chip.label,
                    )}
                    onKi-remove={(event) => {
                      this.removeChip(event, chip);
                    }}
                  >
                    {chip.label}
                  </Chip>
                );
              })}
            </ChipGroup>,
            <Button key="clear" type="button" size="sm" variant="quaternary" onClick={this.clear}>
              {text('clearLabel', this.clearLabel)}
            </Button>,
          ]}
          <span part="results" role="status">
            {hasCount
              ? (Math.floor(count) === 1 && this.resultsLabel === '{count} results'
                  ? text('resultsLabelOne', '{count} result')
                  : text('resultsLabel', this.resultsLabel)
                ).replaceAll('{count}', String(Math.floor(count)))
              : ''}
          </span>
        </div>
      </div>
    );
  }
}
