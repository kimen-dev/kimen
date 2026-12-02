import type { Step } from '../../../../animation/dist/index.js';

const maxCalls = 1024;
const maxMessage = 256 * 1024;
export const tokenReference = /^var\((--ki-scene-[\w-]+)\)$/u;

// Both realms use the wire schema. The trusted renderer always checks it again.
type Check = (value: unknown) => boolean;
const number: Check = (n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 100_000;
const text: Check = (s) => typeof s === 'string' && s.length <= 2048;
const boolean: Check = (b) => typeof b === 'boolean';
const token: Check = (s) => typeof s === 'string' && tokenReference.test(s);
const oneOf =
  (...values: readonly string[]): Check =>
  (value) =>
    values.some((word) => word === value);
const id: Check = (s) => typeof s === 'string' && /^[a-z][a-z0-9-]{0,95}$/u.test(s);
const list =
  (item: Check): Check =>
  (value) =>
    Array.isArray(value) && value.length <= 128 && value.every(item);
const target: Check = (value) => id(value) || list(id)(value);
const path: Check = (value) =>
  typeof value === 'string' &&
  value.length <= 8192 &&
  /^[MLHVCSQTAZmlhvcsqtazEe0-9.,+\s-]+$/u.test(value);

function record(fields: Record<string, Check>, required: readonly string[] = []): Check {
  return (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    return (
      required.every((key) => Object.hasOwn(value, key)) &&
      Object.entries(value).every(
        ([key, entry]) => Object.hasOwn(fields, key) && fields[key]?.(entry),
      )
    );
  };
}
const part = { id, hidden: boolean };
const point = { x: number, y: number };
const position = { ...part, ...point };
const dimensions = { width: number, height: number };
const label = {
  ...position,
  ...dimensions,
  text,
  size: token,
  weight: token,
  lines: number,
  words: boolean,
  ink: oneOf('ink', 'ink-muted', 'ink-subtle', 'on-ink'),
};
const placement = ['id', 'x', 'y'];
const rectangle = [...placement, 'width', 'height'];
const timed = { duration: number, stagger: number };
const timing = record(timed);
const cue = [number, target, timing];
const methods = new Map<string, { args: Check[]; required: number }>();
function method(names: string, args: Check[], required = args.length) {
  for (const name of names.split(' ')) methods.set(name, { args, required });
}

method('box', [
  record({ ...position, ...dimensions, label: text, note: text, radius: token }, rectangle),
]);
method('rect', [record({ ...position, ...dimensions, radius: token }, rectangle)]);
method('text', [record(label, [...placement, 'width', 'text'])]);
method('callout', [record({ ...label, d: path }, [...placement, 'width', 'text', 'd'])]);
method('line path', [record({ ...part, d: path, arrow: boolean, weight: token }, ['id', 'd'])]);
method('token cursor', [record(part, ['id'])]);
method('dot', [record({ ...position, radius: token }, placement)]);
method('shape', [record({ ...position, d: path }, [...placement, 'd'])]);
method('diamond', [
  record({ ...position, halfWidth: number, halfHeight: number, label: text }, [
    ...placement,
    'halfWidth',
    'halfHeight',
  ]),
]);
method('person', [record(position, placement)]);
method('num', [
  record({ ...position, value: number, size: token, percent: boolean, template: text }, [
    ...placement,
    'value',
  ]),
]);
method(
  'exit draw undraw highlight unhl grow write reveal unreveal focus wiggle flash good ungood bad unbad',
  cue,
  2,
);
method('appear', [number, target, record({ ...timed, rise: number })], 2);
method('fade count', [number, target, number, timing], 3);
method('move', [number, target, record({ ...timed, ...point }, ['x', 'y'])]);
method(
  'moveEach',
  [
    number,
    list((v) => Array.isArray(v) && v.length === 3 && id(v[0]) && number(v[1]) && number(v[2])),
    timing,
  ],
  2,
);
method('resize', [number, target, number, record({ ...timed, axis: oneOf('x', 'y') })], 3);
method('place', [number, id, number, number]);
method('travel', [number, id, id, record({ ...timed, reverse: boolean, fade: boolean })], 3);
method('unfocus', [number, timing], 1);
method(
  'morph',
  [number, target, record({ ...point, ...dimensions, rx: token, ry: token }), timing],
  3,
);
method('glide', [number, id, number, number, timing], 4);
method('click', [number, number, number]);
method('point unpoint', [number, id]);
method('flip', [number, id, id, timing], 3);
method('circumscribe strike follow', [number, id, timing], 2);
method('stream', [number, id, record({ ...timed, count: number, period: number })], 2);
method('camera', [number, record({ ...timed, ...point, zoom: number }, ['x', 'y', 'zoom'])]);
method('highlightWord', [number, id, number, timing], 3);
method('underlineWord circumscribeWord', [number, id, number, id, timing], 4);

export type Command = [name: string, args: unknown[]];

export function checkCommand(name: string, args: unknown[]): void {
  const shape = methods.get(name);
  if (!shape) throw new Error('Build custom scenes with the documented scene primitives.');
  if (
    args.length < shape.required ||
    args.length > shape.args.length ||
    args.some((value, index) => !shape.args[index]?.(value))
  )
    throw new Error(
      `Invalid ${name} arguments. Use --ki-scene-* tokens for authored paint and typography.`,
    );
}

export function readSchedule(value: unknown): { duration: number; steps: Step[] } {
  if (!value || typeof value !== 'object') throw new Error('defineScene needs a scene object.');
  const { id, duration, dur = duration, steps } = value as Record<string, unknown>;
  if (typeof id !== 'string' || id.length > 128 || !/^[a-z][a-z\d-]*\/[a-z][a-z\d-]*$/u.test(id))
    throw new Error('Use a namespaced scene id such as "acme/checkout".');
  if (typeof dur !== 'number' || !Number.isFinite(dur) || dur <= 0 || dur > 60)
    throw new Error('The scene duration must be positive and at most 60 seconds.');
  if (!Array.isArray(steps) || steps.length === 0 || steps.length > 30)
    throw new Error('Supply 1 to 30 ordered [start, say] steps.');
  let previous = -1;
  return {
    duration: dur,
    steps: steps.map((step: unknown, index): Step => {
      if (!Array.isArray(step) || step.length !== 2)
        throw new Error(`Step ${String(index + 1)} needs one [start, say] pair.`);
      const [start, say] = step as unknown[];
      if (
        typeof start !== 'number' ||
        !Number.isFinite(start) ||
        start < 0 ||
        start >= dur ||
        start - previous < 0.001 ||
        (index === 0 && start !== 0)
      )
        throw new Error('Steps must start at zero and increase within the scene duration.');
      if (
        typeof say !== 'string' ||
        say.length > 560 ||
        !say.trim() ||
        Array.from(say).length > 280
      )
        throw new Error(`Step ${String(index + 1)} needs one say line of up to 280 characters.`);
      previous = start;
      return [start, say];
    }),
  };
}

export function readBuild(message: unknown): {
  duration: number;
  steps: Step[];
  commands: Command[];
} {
  if (typeof message !== 'string' || message.length > maxMessage)
    throw new Error('Custom scene exceeded its 256 KiB primitive command budget.');
  const response: unknown = JSON.parse(message);
  if (!response || typeof response !== 'object') throw new Error('Invalid scene worker response.');
  const { registration, commands, error } = response as Record<string, unknown>;
  if (typeof error === 'string' && error) throw new Error(error.slice(0, 512));
  const schedule = readSchedule(registration);
  let count = 0;
  function readCommands(value: unknown, inHud: boolean): Command[] {
    if (!Array.isArray(value) || value.length > maxCalls)
      throw new Error('Use at most 1024 primitive calls in a custom scene.');
    return value.map((entry: unknown): Command => {
      if (++count > maxCalls)
        throw new Error('Use at most 1024 primitive calls in a custom scene.');
      if (!Array.isArray(entry) || entry.length !== 2)
        throw new Error('Invalid primitive command.');
      const [name, args] = entry as unknown[];
      if (typeof name !== 'string' || !Array.isArray(args))
        throw new Error('Invalid primitive command.');
      if (name === 'onHud') {
        if (inHud || args.length !== 1) throw new Error('Invalid HUD command nesting.');
        return [name, [readCommands(args[0], true)]];
      }
      checkCommand(name, args);
      return [name, args];
    });
  }
  return { ...schedule, commands: readCommands(commands, false) };
}
