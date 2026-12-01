import { checkCommand, type Command, readSchedule } from './custom-commands.js';

const parts = new Set(
  'box text line path token dot shape rect diamond person num callout cursor'.split(' '),
);
const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
type Build = (stage: object, data: undefined, timing: ReturnType<typeof readSchedule>) => unknown;

globalThis.addEventListener(
  'message',
  (event: MessageEvent) => {
    const port = event.ports[0];
    if (port) void buildScene(port);
  },
  { once: true },
);

async function buildScene(port: MessagePort): Promise<void> {
  const reply = port.postMessage.bind(port);
  const stringify = JSON.stringify;
  const commands: Command[] = [];
  let active = commands;
  let calls = 0;
  const violations = new Set<string>();
  globalThis.addEventListener('securitypolicyviolation', () => {
    violations.add('network');
  });
  const nextTask = globalThis.setTimeout.bind(globalThis);
  function refuseNetwork(): never {
    violations.add('network');
    throw new Error('External network access was blocked by the offline scene policy.');
  }
  try {
    for (const name of [
      'fetch',
      'XMLHttpRequest',
      'WebSocket',
      'EventSource',
      'WebTransport',
      'RTCPeerConnection',
      'importScripts',
    ]) {
      Object.defineProperty(globalThis, name, { value: refuseNetwork });
    }
    let supplied: unknown;
    let registrations = 0;
    function defineScene(scene: unknown) {
      registrations += 1;
      supplied = scene;
      return scene;
    }
    Object.defineProperties(globalThis, {
      defineScene: { value: defineScene },
      KimenAnimation: { value: Object.freeze({ defineScene }) },
    });
    await import(new URL('candidate.js', globalThis.location.href).href);
    if (registrations !== 1) throw new Error('Call defineScene exactly once in the module.');
    const timing = readSchedule(supplied);
    const { id, build } = supplied as { id: string; build?: Build };
    if (typeof build !== 'function') throw new Error('Supply a synchronous build(stage) function.');
    const stage = new Proxy(Object.create(null) as object, {
      get(_object, key) {
        if (typeof key !== 'string') throw new Error('Invalid primitive command.');
        return (...args: unknown[]) => {
          if (++calls > 1024)
            throw new Error('Use at most 1024 primitive calls in a custom scene.');
          if (key === 'numberLabel') {
            if (typeof args[0] !== 'number' || !Number.isFinite(args[0]))
              throw new Error('numberLabel needs a finite number.');
            return numberFormat.format(Math.round(args[0]));
          }
          if (key === 'wordBounds')
            throw new Error(
              'Use highlightWord, underlineWord or circumscribeWord for measured word effects.',
            );
          if (key === 'onHud') {
            const [draw] = args;
            if (active !== commands || typeof draw !== 'function')
              throw new Error('Invalid HUD command nesting.');
            const hud: Command[] = [];
            active = hud;
            try {
              (draw as () => unknown)();
            } finally {
              active = commands;
            }
            commands.push(['onHud', [hud]]);
            return undefined;
          }
          if (key === 'loop') {
            const [time, count, period, draw] = args;
            if (
              typeof time !== 'number' ||
              !Number.isFinite(time) ||
              typeof count !== 'number' ||
              !Number.isInteger(count) ||
              count < 0 ||
              count > 128 ||
              typeof period !== 'number' ||
              !Number.isFinite(period) ||
              typeof draw !== 'function'
            )
              throw new Error('Invalid authoring loop.');
            const at = draw as (time: number, index: number) => unknown;
            for (let index = 0; index < count; index += 1) at(time + index * period, index);
            return stage;
          }
          checkCommand(key, args);
          active.push([key, args]);
          return parts.has(key) ? undefined : stage;
        };
      },
    });
    const registration = {
      id,
      dur: timing.duration,
      steps: timing.steps.map(([start, say]) => [start, say]),
    };
    const result = build(stage, undefined, timing);
    if (result && (typeof result === 'object' || typeof result === 'function') && 'then' in result)
      throw new Error('build(stage) must complete synchronously.');
    await new Promise<void>((resolve) => {
      nextTask(resolve, 0);
    });
    if (violations.size) refuseNetwork();
    reply(stringify({ registration, commands }));
  } catch (error) {
    reply(
      stringify({
        error: error instanceof Error ? error.message.slice(0, 512) : 'Custom scene build failed.',
      }),
    );
  }
}
