export interface KiFilterOption {
  value: string;
  label: string;
}

export interface KiFilterDefinition {
  key: string;
  label: string;
  options: readonly KiFilterOption[];
  multiple?: boolean;
}

/** Built-in fields and selected menu options. Omitted fields use their defaults. */
export type KiFilterValue = Readonly<Record<string, string | readonly string[]>>;

/** Complete snapshot of the filter bar, including search and the resolved range. */
export type KiFilterState = KiFilterValue & { search: string; timeRange: string };

function readJson(input: string): unknown {
  try {
    return JSON.parse(input) as unknown;
  } catch {
    return undefined;
  }
}

function unpack(input: unknown): unknown {
  return typeof input === 'string' ? readJson(input) : input;
}

interface FilterRecord extends Record<string, unknown> {
  value?: unknown;
  label?: unknown;
  key?: unknown;
  options?: unknown;
  multiple?: unknown;
}

function record(input: unknown): FilterRecord | undefined {
  return input !== null && typeof input === 'object' && !Array.isArray(input)
    ? (input as FilterRecord)
    : undefined;
}

function nonempty(input: unknown): input is string {
  return typeof input === 'string' && input.trim().length > 0;
}

export function readOptions(input: unknown): KiFilterOption[] {
  const values = unpack(input);
  if (!Array.isArray(values)) return [];

  const options = new Map<string, KiFilterOption>();
  for (const entry of values) {
    const option = record(entry);
    if (nonempty(option?.value) && nonempty(option.label) && !options.has(option.value)) {
      options.set(option.value, { value: option.value, label: option.label });
    }
  }
  return [...options.values()];
}

export function readFilters(input: unknown): KiFilterDefinition[] {
  const values = unpack(input);
  if (!Array.isArray(values)) return [];

  const filters = new Map<string, KiFilterDefinition>();
  for (const entry of values) {
    const filter = record(entry);
    if (!nonempty(filter?.key) || !nonempty(filter.label)) continue;
    const key = filter.key;
    const label = filter.label;
    if (key === 'search' || key === 'timeRange' || filters.has(key)) continue;
    const options = readOptions(filter.options);
    if (options.length)
      filters.set(key, { key, label, options, multiple: filter.multiple === true });
  }
  return [...filters.values()];
}

export function normalizeFilterState(
  input: unknown,
  filters: readonly KiFilterDefinition[],
  ranges: readonly KiFilterOption[],
): KiFilterState {
  const source = record(unpack(input));
  const read = (key: string) => (source && Object.hasOwn(source, key) ? source[key] : undefined);
  const search = read('search');
  const timeRange = read('timeRange');
  const selection: [string, string | readonly string[]][] = [];
  for (const { key, options, multiple } of filters) {
    const requested = read(key);
    const values: readonly unknown[] = Array.isArray(requested) ? requested : [requested];
    const selected = options
      .filter(({ value }) => values.includes(value))
      .map(({ value }) => value);
    const first = selected[0];
    if (first !== undefined) selection.push([key, multiple ? selected : first]);
  }
  return {
    ...Object.fromEntries(selection),
    search: typeof search === 'string' ? search : '',
    timeRange: ranges.find(({ value }) => value === timeRange)?.value ?? ranges[0]?.value ?? '',
  };
}

export function isSelected(current: KiFilterValue[string] | undefined, value: string): boolean {
  return typeof current === 'string' ? current === value : (current?.includes(value) ?? false);
}
