// GENERATED from packages/animation/src/contracts/scene-definition.ts.
/** One cue in authored seconds, with example narration for authoring tools. */
export type Step = readonly [seconds: number, say: string];

/** Authored duration and the ordered cue list. */
export interface Schedule {
  readonly duration: number;
  readonly steps: readonly Step[];
}

/** Endpoint formats shared by validation, schema generation and layout. */
export const measurementFirst =
  /^(?<amount>(?<value>[+−-]?(?:[0-9]{1,7}(?:\.[0-9]{1,8})?|\.[0-9]{1,8}))(?: ?(?<unit>[^\s.0-9][^\s0-9]*))?) {2,}\S(?:[^\r\n]{0,58}\S)?$/u;
export const measurementLast =
  /^\S(?:[^\r\n]{0,58}\S)? {2,}(?<amount>(?<value>[+−-]?(?:[0-9]{1,7}(?:\.[0-9]{1,8})?|\.[0-9]{1,8}))(?: ?(?<unit>[^\s.0-9][^\s0-9]*))?)$/u;

/** Recognize a declared format without constructing an expression from data. */
export function sceneTextPattern(source: string): RegExp | undefined {
  return [measurementFirst, measurementLast].find((pattern) => pattern.source === source);
}

/** The closed field tree that drives validation, authoring and JSON Schema. */
export type SceneField = {
  readonly required?: boolean;
  readonly target?: {
    readonly pattern: string;
    readonly slot: 'label' | 'note' | 'text' | 'number';
  };
} & (
  | {
      readonly kind: 'text';
      readonly min?: number;
      readonly max?: number;
      readonly nonblank?: boolean;
      readonly enum?: readonly string[];
      readonly template?: '{n}';
      readonly pattern?: {
        readonly source: string;
        readonly code: string;
        readonly message: string;
      };
    }
  | {
      readonly kind: 'number' | 'integer';
      readonly min?: number;
      readonly max?: number;
      readonly enum?: readonly number[];
    }
  | { readonly kind: 'list'; readonly min: number; readonly max: number; readonly item: SceneField }
  | { readonly kind: 'object'; readonly fields: SceneFields }
);

export type SceneFields = Readonly<Record<string, SceneField>>;

export type SceneRule = {
  readonly path: string;
  readonly source: string;
  readonly code: string;
  readonly message: string;
} & (
  | { readonly kind: 'list-length-offset'; readonly offset: number }
  | { readonly kind: 'word-index' }
  | { readonly kind: 'measurement-unit'; readonly left: string; readonly right: string }
);

/** Serializable description of a scene that is safe to consume without the SVG engine. */
export interface SceneDescriptor {
  readonly id: string;
  readonly name: string;
  readonly family: string;
  readonly question: string;
  readonly use: string;
  readonly avoid: string;
  readonly fields: SceneFields;
  readonly parts: readonly {
    readonly pattern: string;
    readonly list?: string;
    readonly offset?: number;
  }[];
  readonly schedule:
    | { readonly profile: Schedule }
    | { readonly list: string; readonly profiles: Readonly<Record<number, Schedule>> };
  readonly rules?: readonly SceneRule[];
}

export interface SceneSpec<Data> {
  readonly type: string;
  readonly data: Data;
  readonly say: readonly string[];
}

export function fieldAt(fields: SceneFields, path: string): SceneField | undefined {
  const [head, ...tail] = path.split('.');
  const field = head && Object.hasOwn(fields, head) ? fields[head] : undefined;
  if (!tail.length) return field;
  return field?.kind === 'object' ? fieldAt(field.fields, tail.join('.')) : undefined;
}

/** Whether the field and all of its enclosing objects are required. */
export function requiredFieldAt(fields: SceneFields, path: string): boolean {
  const keys = path.split('.');
  return keys.every((_, index) => fieldAt(fields, keys.slice(0, index + 1).join('.'))?.required);
}

export function fieldValue(data: unknown, path: string): unknown {
  let value = data;
  for (const key of path.split('.')) {
    if (typeof value !== 'object' || value === null) return undefined;
    value = Object.getOwnPropertyDescriptor(value, key)?.value as unknown;
  }
  return value;
}

/** Expand each stable element-ID pattern through its declared maximum list size. */
export function sceneParts(descriptor: SceneDescriptor): readonly string[] {
  const ids = descriptor.parts.flatMap(({ pattern, list, offset = 0 }) => {
    if (!list) return [pattern];
    const field = fieldAt(descriptor.fields, list);
    if (
      field?.kind !== 'list' ||
      pattern.split('{i}').length !== 2 ||
      !Number.isInteger(offset) ||
      offset > 0 ||
      field.min + offset < 0
    ) {
      throw new Error(`Invalid indexed part pattern ${pattern}`);
    }
    return Array.from({ length: field.max + offset }, (_, i) => pattern.replace('{i}', String(i)));
  });
  const reserved = ['stage', 'caption', 'controls', 'timeline'];
  if (
    new Set(ids).size !== ids.length ||
    ids.some((id) => !/^[a-z][a-z0-9-]*$/u.test(id) || reserved.includes(id))
  ) {
    throw new Error(`Invalid or duplicated parts in ${descriptor.id}`);
  }
  return ids;
}

/** Get the profile for a list length, using the nearest allowed count for diagnostics. */
export function sceneSchedule(descriptor: SceneDescriptor, data: unknown): Schedule {
  const { schedule } = descriptor;
  if ('profile' in schedule) return schedule.profile;
  const list = fieldValue(data, schedule.list);
  const counts = Object.keys(schedule.profiles)
    .map(Number)
    .sort((a, b) => a - b);
  const first = counts[0];
  const last = counts.at(-1);
  if (first === undefined || last === undefined)
    throw new Error(`Missing schedule for ${descriptor.id}`);
  const count = Array.isArray(list) ? Math.min(last, Math.max(first, list.length)) : first;
  const selected = schedule.profiles[count];
  if (!selected) throw new Error(`Missing schedule for ${descriptor.id} at count ${String(count)}`);
  return selected;
}

/** Check the trusted declaration at build time, before using it as a public contract. */
export function assertSceneDescriptor(descriptor: SceneDescriptor): void {
  if (!/^[a-z][a-z0-9-]*$/u.test(descriptor.id)) throw new Error('Invalid scene ID');
  sceneParts(descriptor);
  const schedule = descriptor.schedule;
  let profiles: readonly Schedule[];
  if ('profile' in schedule) {
    profiles = [schedule.profile];
  } else {
    const field = fieldAt(descriptor.fields, schedule.list);
    if (field?.kind !== 'list' || !requiredFieldAt(descriptor.fields, schedule.list))
      throw new Error('The schedule must select a required list through required objects');
    const expected = field.max - field.min + 1;
    profiles = Object.values(schedule.profiles);
    if (
      expected !== profiles.length ||
      !Array.from({ length: expected }, (_, i) => i + field.min).every((count) =>
        Object.hasOwn(schedule.profiles, count),
      )
    ) {
      throw new Error('Supply one schedule per admitted list count');
    }
  }
  for (const { duration, steps } of profiles) {
    if (
      !Number.isFinite(duration) ||
      duration <= 0 ||
      steps[0]?.[0] !== 0 ||
      steps.some(
        ([time], index) =>
          !Number.isFinite(time) || time >= duration || time <= (steps[index - 1]?.[0] ?? -1),
      )
    ) {
      throw new Error(`Invalid schedule for ${descriptor.id}`);
    }
  }
  for (const rule of descriptor.rules ?? []) {
    const source = fieldAt(descriptor.fields, rule.source);
    const target = fieldAt(descriptor.fields, rule.path);
    let valid: boolean;
    switch (rule.kind) {
      case 'list-length-offset':
        valid = source?.kind === 'list' && target?.kind === 'list' && Number.isInteger(rule.offset);
        break;
      case 'word-index':
        valid = source?.kind === 'text' && target?.kind === 'integer';
        break;
      case 'measurement-unit': {
        const fields =
          source?.kind === 'list' && source.item.kind === 'object' && source.item.fields;
        valid =
          !!fields &&
          source === target &&
          (
            [
              [rule.left, measurementLast],
              [rule.right, measurementFirst],
            ] as const
          ).every(([key, pattern]) => {
            const field = fieldAt(fields, key);
            return field?.kind === 'text' && field.pattern?.source === pattern.source;
          });
      }
    }
    if (!valid) {
      throw new Error(`Invalid operands for ${rule.code}`);
    }
  }
}
