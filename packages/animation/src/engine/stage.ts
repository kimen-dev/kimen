import type { SceneDescriptor, Schedule, Step } from '../contracts/scene-definition.js';
import { evaluateFrame, type Operation } from './frame.js';
import { fitText, type MeasureText } from './metrics.js';

const namespace = 'http://www.w3.org/2000/svg';
const cameraId = '$camera';
const reserved = new Set([cameraId, 'stage', 'caption', 'controls', 'timeline']);
let nextInstance = 0;

/** Resolved Stage inputs supplied by its caller. */
export interface StageOptions {
  readonly locale: string;
  readonly direction?: 'ltr' | 'rtl';
  readonly fontScale: number;
  readonly radiusScale: number;
  readonly rise: number;
  readonly ease: (progress: number) => number;
  readonly measureText: MeasureText;
  readonly pointOnPath?: (path: SVGPathElement, fraction: number) => readonly [number, number];
}

/** Serializable scene metadata and its trusted drawing implementation. */
export interface SceneDefinition<Data> {
  readonly descriptor: SceneDescriptor;
  build(stage: Stage<Data>, data: Data, timing: Schedule): void;
}

/** Trusted geometry definition. Data is already validated when it reaches build. */
export interface StageDefinition<Data> {
  schedule(data: Data): Schedule;
  build(stage: Stage<Data>, data: Data, timing: Schedule): void;
}

export type Target = string | readonly string[];
type Point = readonly [number, number];

export interface ElementOptions {
  id: string;
  hidden?: boolean;
}

export interface PositionOptions extends ElementOptions {
  x: number;
  y: number;
}

export interface BoxOptions extends PositionOptions {
  width: number;
  height: number;
  label?: string;
  note?: string;
  radius?: number;
}

export interface LineOptions extends ElementOptions {
  d: string;
  arrow?: boolean;
  weight?: number;
}

export interface TextOptions extends PositionOptions {
  text: string;
  width: number;
  height?: number;
  size: number;
  weight?: number;
  lines?: number;
  ink?: 'ink' | 'ink-muted' | 'ink-subtle';
}

export interface Timed {
  duration?: number;
  stagger?: number;
}

interface FrameState {
  x: number;
  y: number;
  px: number;
  py: number;
  opacity: number;
  emphasis: number;
  draw: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  number: number;
}

function baseState(): FrameState {
  return {
    x: 0,
    y: 0,
    px: 0,
    py: 0,
    opacity: 1,
    emphasis: 0,
    draw: 1,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    number: 0,
  };
}

type Painter = (frame: Readonly<FrameState>) => void;
const mix = (from: number, to: number, progress: number) => from + (to - from) * progress;

function paintMix(role: string, kind: string, progress: number): string {
  const base = `var(--_scene-${role})`;
  const emphasis = `var(--_scene-${kind})`;
  if (progress === 0) return base;
  if (progress === 1) return emphasis;
  return `color-mix(in srgb, ${emphasis} ${String(progress * 100)}%, ${base})`;
}

/** Builds one 640 × 360 SVG and paints it as a function of authored time. */
export class Stage<Data = unknown> {
  readonly duration: number;
  readonly steps: readonly Step[];
  readonly #options: StageOptions;
  readonly #svg: SVGSVGElement;
  readonly #world: SVGGElement;
  readonly #hud: SVGGElement;
  readonly #defs: SVGDefsElement;
  readonly #idPrefix = `kimen-scene-${String(++nextInstance)}`;
  readonly #bases: Record<string, FrameState> = Object.create(null) as Record<string, FrameState>;
  readonly #painters = new Map<string, Painter>();
  readonly #paths = new Map<string, SVGPathElement>();
  readonly #operations: Operation<FrameState>[] = [];
  #layer: SVGGElement;

  constructor(
    svg: SVGSVGElement,
    definition: StageDefinition<Data>,
    data: Data,
    options: StageOptions,
  ) {
    this.#svg = svg;
    this.#options = options;
    const schedule = definition.schedule(data);
    this.duration = schedule.duration;
    this.steps = schedule.steps;
    svg.replaceChildren();
    svg.setAttribute('viewBox', '0 0 640 360');
    this.#defs = this.#node(svg, 'defs');
    this.#world = this.#node(svg, 'g');
    this.#hud = this.#node(svg, 'g');
    this.#layer = this.#world;
    this.#bases[cameraId] = baseState();
    this.#painters.set(cameraId, (frame) => {
      this.#world.setAttribute(
        'transform',
        `translate(320 180) scale(${String(frame.scaleX)}) translate(${String(frame.x - 320)} ${String(frame.y - 180)})`,
      );
    });
    definition.build(this, data, schedule);
  }

  /** Paint a frame synchronously. Two samples at one time have the same paint. */
  render(seconds: number): void {
    if (!Number.isFinite(seconds)) throw new RangeError('Frame time must be finite');
    const frame = evaluateFrame(
      this.#bases,
      this.#operations,
      Math.min(this.duration, Math.max(0, seconds)),
    );
    for (const [id, painter] of this.#painters) {
      const state = frame[id];
      if (state) painter(state);
    }
  }

  /** Format a number using the scene locale. */
  numberLabel(value: number): string {
    return new Intl.NumberFormat(this.#options.locale, { maximumFractionDigits: 0 }).format(
      Math.round(value),
    );
  }

  /** Register a box with independently fitted label and optional note. */
  box(options: BoxOptions): void {
    const { x, y, width, height, label, note, radius } = options;
    this.#checkId(options.id);
    const group = this.#node(this.#layer, 'g');
    const rect = this.#node(group, 'rect', {
      x,
      y,
      width,
      height,
      rx: (radius ?? 10) * this.#options.radiusScale,
    });
    const center = x + width / 2;
    const mid = y + height / 2;
    const textWidth = width - 16;
    const scale = this.#options.fontScale;
    const labelBounds = note ? height * 0.52 : height - 12;
    const noteBounds = height - 8 - labelBounds;
    const labels = label
      ? this.#text(
          group,
          {
            x: center,
            y: note ? mid - 2 : mid + 5.6 * scale,
            text: label,
            width: textWidth,
            height: labelBounds,
            size: 16,
            lines: 2,
          },
          true,
        )
      : [];
    if (note)
      this.#text(group, {
        x: center,
        y: mid + 16,
        text: note,
        width: textWidth,
        height: noteBounds,
        size: 13,
        weight: 450,
        ink: 'ink-muted',
        lines: 2,
      });
    this.#register(
      group,
      options,
      (frame) => {
        rect.style.fill = paintMix('node', 'accent-soft', frame.emphasis);
        rect.style.stroke = paintMix('border', 'accent', frame.emphasis);
        rect.style.strokeWidth = `calc(var(--_scene-stroke) + ${String(frame.emphasis)} * var(--_scene-stroke-emphasis))`;
        for (const row of labels) row.style.fill = 'var(--_scene-ink)';
      },
      [center, mid],
    );
  }

  /** Register text drawn as plain SVG text with locale-aware fitting. */
  text(options: TextOptions): void {
    this.#checkId(options.id);
    const group = this.#node(this.#layer, 'g');
    const rows = this.#text(group, options);
    this.#register(
      group,
      options,
      (frame) => {
        for (const row of rows)
          row.style.fill = paintMix(options.ink ?? 'ink', 'accent-text', frame.emphasis);
      },
      [options.x, options.y],
    );
  }

  /** Register a stroke with an optional, independently painted arrowhead. */
  line(options: LineOptions): void {
    this.#checkId(options.id);
    const path = this.#node(this.#layer, 'path', { d: options.d, pathLength: 1, fill: 'none' });
    this.#paths.set(options.id, path);
    const markerId = `${this.#idPrefix}-${options.id}`;
    const marker = options.arrow
      ? this.#node(this.#defs, 'marker', {
          id: markerId,
          viewBox: '0 0 10 10',
          refX: 8.5,
          refY: 5,
          markerWidth: 7,
          markerHeight: 7,
          orient: 'auto-start-reverse',
        })
      : undefined;
    const head = marker
      ? this.#node(marker, 'path', { d: 'M0 0L10 5L0 10z', fill: 'context-stroke' })
      : undefined;
    if (head) head.style.fill = 'context-stroke';
    path.style.strokeWidth = `calc(var(--_scene-stroke-connector) * ${String((options.weight ?? 1.5) / 1.5)})`;
    path.style.strokeDasharray = '1 1';
    path.style.strokeLinecap = 'round';
    path.style.strokeLinejoin = 'round';
    this.#register(
      path,
      { ...options, hidden: false },
      (frame) => {
        path.style.stroke = paintMix('connector', 'accent', frame.emphasis);
        path.style.strokeDashoffset = String(1 - frame.draw);
        if (marker && frame.draw > 0.96) path.setAttribute('marker-end', `url(#${markerId})`);
        else path.removeAttribute('marker-end');
      },
      [0, 0],
      { draw: options.hidden ? 0 : 1 },
    );
  }

  /** Register an invisible path for travel and follow. */
  path(options: LineOptions): void {
    this.#checkId(options.id);
    const path = this.#node(this.#layer, 'path', { d: options.d, fill: 'none', stroke: 'none' });
    this.#paths.set(options.id, path);
    this.#register(path, options, () => undefined);
  }

  /** Register the travelling marker. */
  token(options: ElementOptions): void {
    this.#checkId(options.id);
    const group = this.#node(this.#layer, 'g');
    this.#node(group, 'circle', { r: 8, fill: 'var(--_scene-accent)' });
    this.#register(group, { ...options, hidden: true }, (frame) => {
      group.setAttribute(
        'transform',
        `translate(${String(frame.px + frame.x)} ${String(frame.py + frame.y)})`,
      );
    });
  }

  /** Register a filled mark. */
  dot(options: PositionOptions & { radius?: number }): void {
    this.#checkId(options.id);
    const circle = this.#node(this.#layer, 'circle', {
      cx: options.x,
      cy: options.y,
      r: options.radius ?? 6,
    });
    this.#register(
      circle,
      options,
      (frame) => {
        circle.style.fill = paintMix('mark', 'accent', frame.emphasis);
      },
      [options.x, options.y],
    );
  }

  /** Run registrations in stage coordinates unaffected by the camera. */
  onHud(build: () => void): void {
    const previous = this.#layer;
    this.#layer = this.#hud;
    try {
      build();
    } finally {
      this.#layer = previous;
    }
  }

  /** Appear and settle from the resolved rise distance. */
  appear(t: number, targets: Target, options: Timed & { rise?: number } = {}): this {
    return this.#op(t, targets, options, 0.55, (frame, p) => {
      frame.opacity = mix(frame.opacity, 1, p);
      frame.y += (1 - p) * (options.rise ?? this.#options.rise);
    });
  }

  /** Fade an element away. */
  exit(t: number, targets: Target, options: Timed = {}): this {
    return this.fade(t, targets, 0, { duration: 0.4, ...options });
  }

  /** Animate opacity. */
  fade(t: number, targets: Target, opacity: number, options: Timed = {}): this {
    return this.#op(t, targets, options, 0.5, (frame, p) => {
      frame.opacity = mix(frame.opacity, opacity, p);
    });
  }

  /** Reveal a line stroke over its path length. */
  draw(t: number, targets: Target, options: Timed = {}): this {
    return this.#op(t, targets, options, 0.7, (frame, p) => {
      frame.draw = mix(frame.draw, 1, p);
    });
  }

  /** Retract a line stroke. */
  undraw(t: number, targets: Target, options: Timed = {}): this {
    return this.#op(t, targets, options, 0.4, (frame, p) => {
      frame.draw = mix(frame.draw, 0, p);
    });
  }

  /** Apply the scene’s emphasis palette. */
  highlight(t: number, targets: Target, options: Timed = {}): this {
    return this.#op(t, targets, options, 0.4, (frame, p) => {
      frame.emphasis = mix(frame.emphasis, 1, p);
    });
  }

  /** Restore the default palette. */
  unhl(t: number, targets: Target, options: Timed = {}): this {
    return this.#op(t, targets, options, 0.4, (frame, p) => {
      frame.emphasis = mix(frame.emphasis, 0, p);
    });
  }

  /** Translate one or more elements relative to their authored geometry. */
  move(t: number, targets: Target, options: Timed & { x: number; y: number }): this {
    return this.#op(t, targets, options, 0.7, (frame, p) => {
      frame.x = mix(frame.x, options.x, p);
      frame.y = mix(frame.y, options.y, p);
    });
  }

  /** Apply individually authored translations in sequence or in parallel. */
  moveEach(
    t: number,
    positions: readonly (readonly [string, number, number])[],
    options: Timed = {},
  ): this {
    positions.forEach(([id, x, y], i) =>
      this.move(t + i * (options.stagger ?? 0), id, { ...options, x, y }),
    );
    return this;
  }

  /** Scale about the element’s authored origin. */
  resize(
    t: number,
    targets: Target,
    scale: number,
    options: Timed & { axis?: 'x' | 'y' } = {},
  ): this {
    return this.#op(t, targets, options, 0.7, (frame, p) => {
      if (options.axis !== 'y') frame.scaleX = mix(frame.scaleX, scale, p);
      if (options.axis !== 'x') frame.scaleY = mix(frame.scaleY, scale, p);
    });
  }

  /** Set a marker immediately at an authored point. */
  place(t: number, target: string, x: number, y: number): this {
    return this.#op(t, target, { duration: 0 }, 0, (frame) => {
      frame.px = x;
      frame.py = y;
      frame.opacity = 1;
    });
  }

  /** Move a marker along a registered path. */
  travel(t: number, target: string, pathId: string, options: Timed = {}): this {
    const path = this.#paths.get(pathId);
    if (!path) throw new RangeError(`Unknown scene path "${pathId}"`);
    const measure =
      this.#options.pointOnPath ??
      ((node: SVGPathElement, fraction: number): Point => {
        const point = node.getPointAtLength(node.getTotalLength() * fraction);
        return [point.x, point.y];
      });
    return this.#op(t, target, options, 1.1, (frame, p) => {
      [frame.px, frame.py] = measure(path, p);
      frame.opacity = 1;
    });
  }

  /** Pan and zoom the world around the viewBox center. */
  camera(t: number, options: Timed & { x: number; y: number; zoom: number }): this {
    return this.#op(t, cameraId, options, 0.9, (frame, p) => {
      frame.x = mix(frame.x, 320 - options.x, p);
      frame.y = mix(frame.y, 180 - options.y, p);
      frame.scaleX *= (options.zoom / frame.scaleX) ** p;
    });
  }

  /** Follow an evaluated marker in the dependent pass. */
  follow(t: number, target: string, options: Timed = {}): this {
    this.#op(
      t,
      cameraId,
      options,
      0.9,
      (camera, p, frame) => {
        const marker = frame[target];
        if (!marker) return;
        camera.x = mix(camera.x, 320 - marker.px, p);
        camera.y = mix(camera.y, 180 - marker.py, p);
      },
      true,
    );
    return this;
  }

  /** Expand a finite group of cues at build time. */
  loop(
    t: number,
    count: number,
    period: number,
    build: (time: number, index: number) => void,
  ): this {
    for (let i = 0; i < count; i += 1) build(t + i * period, i);
    return this;
  }

  #checkId(id: string): void {
    if (!/^[a-z][a-z0-9-]*$/u.test(id) || reserved.has(id) || this.#painters.has(id)) {
      throw new RangeError(`Invalid or repeated scene part "${id}"`);
    }
  }

  #register(
    element: SVGElement,
    options: ElementOptions,
    paint: Painter,
    origin: Point = [0, 0],
    initial?: Partial<FrameState>,
  ): void {
    element.setAttribute('part', options.id);
    this.#bases[options.id] = { ...baseState(), opacity: options.hidden ? 0 : 1, ...initial };
    this.#painters.set(options.id, (frame) => {
      const [x, y] = origin;
      const translation = `translate(${String(frame.x)} ${String(frame.y)})`;
      const rotated =
        frame.rotation === 0 ? '' : ` rotate(${String(frame.rotation)} ${String(x)} ${String(y)})`;
      const scaled =
        frame.scaleX === 1 && frame.scaleY === 1
          ? ''
          : ` translate(${String(x)} ${String(y)}) scale(${String(frame.scaleX)} ${String(frame.scaleY)}) translate(${String(-x)} ${String(-y)})`;
      element.setAttribute('transform', translation + rotated + scaled);
      element.style.opacity = String(frame.opacity);
      paint(frame);
    });
  }

  #op(
    t: number,
    targets: Target,
    options: Timed,
    duration: number,
    apply: Operation<FrameState>['apply'],
    late = false,
  ): this {
    const ids = typeof targets === 'string' ? [targets] : targets;
    ids.forEach((target, index) => {
      if (!Object.hasOwn(this.#bases, target))
        throw new RangeError(`Unknown scene part "${target}"`);
      this.#operations.push({
        target,
        start: t + index * (options.stagger ?? 0),
        duration: options.duration ?? duration,
        apply,
        ease: this.#options.ease,
        late,
      });
    });
    return this;
  }

  #text(
    parent: SVGElement,
    options: Omit<TextOptions, 'id'>,
    endAtBaseline = false,
  ): SVGTextElement[] {
    const size = options.size * this.#options.fontScale;
    const weight = options.weight ?? 600;
    const measure = (value: string) => this.#options.measureText(value, size, weight);
    const { lineHeight } = measure(options.text);
    const lines = fitText(
      options.text,
      options.width,
      options.height ?? lineHeight,
      options.lines ?? 1,
      this.#options.locale,
      measure,
    );
    if (lines.join(' ') !== options.text) this.#node(parent, 'title').textContent = options.text;
    return lines.map((line, index) => {
      const offset = (index - (endAtBaseline ? lines.length - 1 : 0)) * lineHeight;
      const element = this.#node(parent, 'text', {
        x: options.x,
        y: options.y + offset,
        'text-anchor': 'middle',
        direction: this.#options.direction ?? 'ltr',
        'font-size': size,
        'font-weight': weight,
      });
      element.style.fill = `var(--_scene-${options.ink ?? 'ink'})`;
      element.textContent = line;
      return element;
    });
  }

  #node<Tag extends keyof SVGElementTagNameMap>(
    parent: SVGElement,
    tag: Tag,
    attributes: Record<string, string | number> = {},
  ): SVGElementTagNameMap[Tag] {
    const element = this.#svg.ownerDocument.createElementNS(namespace, tag);
    for (const [name, value] of Object.entries(attributes))
      element.setAttribute(name, String(value));
    parent.append(element);
    return element;
  }
}
