import {
  type SceneDescriptor,
  type Schedule,
  sceneSchedule,
  type Step,
} from '../contracts/scene-definition.js';
import { evaluateFrame, type Operation } from './frame.js';
import { fitText, type MeasureText, sceneFont } from './metrics.js';

const namespace = 'http://www.w3.org/2000/svg';
const cameraId = '$camera';
const rectangleAttributes = ['x', 'y', 'width', 'height', 'rx', 'ry'];
const reserved = new Set([cameraId, 'stage', 'caption', 'controls', 'timeline']);
let nextInstance = 0;

/** Resolved Stage inputs supplied by its caller. */
export interface StageOptions {
  readonly locale: string;
  readonly direction?: 'ltr' | 'rtl';
  readonly fontScale: number;
  readonly radiusScale: number;
  readonly rise: number;
  readonly dim?: number;
  readonly minimumOpacity?: number;
  readonly contrastLimits?: Readonly<Record<PaintRole, number>>;
  /** Resolve the accessible opacity of a part after its frame paint is applied. */
  readonly contrastLimit?: (part: SVGElement, role: PaintRole) => number;
  readonly labelSize?: number;
  readonly detailSize?: number;
  readonly labelWeight?: number;
  readonly noteWeight?: number;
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
export type PaintRole = 'text' | 'mark' | 'connector' | 'composite';

export interface ElementOptions {
  id: string;
  hidden?: boolean;
}

export interface PositionOptions extends ElementOptions {
  x: number;
  y: number;
}

/** Semantic fill roles accepted by filled scene marks. */
export type MarkFill =
  | 'accent'
  | 'accent-soft'
  | 'border'
  | 'connector'
  | 'ink'
  | 'mark'
  | 'negative'
  | 'node'
  | 'node-muted'
  | 'surface'
  | 'series-1'
  | 'series-2'
  | 'series-3'
  | 'series-4';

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
  ink?: 'connector' | 'accent' | 'mark';
}

export interface TextOptions extends PositionOptions {
  text: string;
  width: number;
  height?: number;
  size: number;
  weight?: number;
  lines?: number;
  words?: boolean;
  /** Place the text to the right, left or centered on its authored x coordinate. */
  anchor?: 'start' | 'end' | 'middle';
  family?: 'body' | 'display' | 'mono';
  ink?: 'ink' | 'ink-muted' | 'ink-subtle' | 'on-ink' | 'accent-text';
}

export interface Timed {
  duration?: number;
  stagger?: number;
}

/** Options for a trip along an authored path. */
export interface TravelOptions extends Timed {
  reverse?: boolean;
  /** Fade out over the final portion of the trip. */
  fade?: boolean;
}

/** Bounds of the visible glyphs for one word in authored stage units. */
export interface WordBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface FrameState {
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
  dim: number;
  words: number;
  wordEmphasis?: Record<number, number>;
  reveal: number;
  positive: number;
  negative: number;
  attributes: Record<string, number>;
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
    dim: 0,
    words: 0,
    reveal: 1,
    positive: 0,
    negative: 0,
    attributes: {},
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

function tonePaint(
  role: string,
  kind: 'text' | 'soft' | 'strong',
  frame: Readonly<FrameState>,
): string {
  const state = [
    { tone: 'accent', progress: frame.emphasis },
    { tone: 'positive', progress: frame.positive },
    { tone: 'negative', progress: frame.negative },
  ].reduce((leading, next) => (next.progress > leading.progress ? next : leading));
  return paintMix(role, kind === 'strong' ? state.tone : `${state.tone}-${kind}`, state.progress);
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
  readonly #elements = new Map<string, SVGGraphicsElement>();
  readonly #clips = new Map<string, { rect: SVGRectElement; width: number }>();
  readonly #words = new Map<string, Map<number, SVGTSpanElement[]>>();
  readonly #prepareWrite = new Map<string, () => void>();
  readonly #operations: Operation<FrameState>[] = [];
  #layer: SVGGElement;
  #seconds = 0;

  constructor(
    svg: SVGSVGElement,
    definition: SceneDefinition<Data> | StageDefinition<Data>,
    data: Data,
    options: StageOptions,
  ) {
    this.#svg = svg;
    this.#options = options;
    const schedule =
      'descriptor' in definition
        ? sceneSchedule(definition.descriptor, data)
        : definition.schedule(data);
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
    this.#seconds = Math.min(this.duration, Math.max(0, seconds));
    const frame = evaluateFrame(this.#bases, this.#operations, this.#seconds);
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
    const labelWeight = this.#options.labelWeight ?? 600;
    const noteWeight = this.#options.noteWeight ?? 450;
    const heightFor = (text: string, size: number, weight: number) =>
      this.#options.measureText(text, size * scale, weight).lineHeight;
    const inset = 4;
    const usable = height - 2 * inset;
    const fitSize = (text: string, size: number, weight: number, maxHeight: number) =>
      Math.min(size, (size * maxHeight) / heightFor(text, size, weight));
    const labelSize = fitSize(
      label ?? '',
      this.#options.labelSize ?? 16,
      labelWeight,
      note ? usable * 0.75 : height - 12,
    );
    const labelLine = heightFor(label ?? '', labelSize, labelWeight);
    const labelBounds = note ? Math.max(height * 0.52, labelLine) : height - 12;
    const noteBounds = usable - labelBounds;
    const noteSize = fitSize(note ?? '', this.#options.detailSize ?? 13, noteWeight, noteBounds);
    const noteLine = heightFor(note ?? '', noteSize, noteWeight);
    const labelY = Math.max(y + inset + labelLine * 0.8, note ? mid - 2 : mid + 5.6 * scale);
    const noteY = Math.min(
      y + height - inset - noteLine * 0.2,
      Math.max(mid + 16, labelY + labelLine * 0.2 + noteLine * 0.8),
    );
    const labels = label
      ? this.#text(
          group,
          {
            x: center,
            y: labelY,
            text: label,
            width: textWidth,
            height: labelBounds,
            size: labelSize,
            weight: labelWeight,
            lines: 2,
          },
          true,
        )
      : [];
    const notes = note
      ? this.#text(group, {
          x: center,
          y: noteY,
          text: note,
          width: textWidth,
          height: noteBounds + Number.EPSILON * height,
          size: noteSize,
          weight: noteWeight,
          ink: 'ink-muted',
          lines: 2,
        })
      : [];
    // Keep a gap when the rows compete for height. Touching SVG bounds can
    // overlap after the browser lays out the scaled text.
    const rowsHeight = labels.length * labelLine + notes.length * noteLine;
    const gap = labels.length && notes.length && rowsHeight > usable - inset ? inset : 0;
    const lower = y + height - inset;
    const labelBottom = this.#fitRows(
      labels,
      y + inset,
      notes.length ? lower - noteLine - gap : lower,
    );
    this.#fitRows(notes, labelBottom + gap, lower);
    this.#register(
      group,
      options,
      (frame) => {
        rect.style.fill = tonePaint('node', 'soft', frame);
        rect.style.stroke = tonePaint('border', 'strong', frame);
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
    const size = options.size * this.#options.fontScale;
    const weight = options.weight ?? this.#options.labelWeight ?? 600;
    const height = this.#options.measureText(options.text, size, weight, options.family).lineHeight;
    const fitScale =
      options.height !== undefined && height > options.height
        ? (options.height / height) * 0.999
        : 1;
    const rows = this.#text(group, { ...options, size: options.size * fitScale });
    const spans = new Map<number, SVGTSpanElement[]>();
    const reveal: SVGTSpanElement[][] = [];
    const words = options.words
      ? Array.from(
          new Intl.Segmenter(this.#options.locale, { granularity: 'word' }).segment(options.text),
        ).filter(({ isWordLike }) => isWordLike)
      : [];
    const units =
      options.words && words.length === 0
        ? Array.from(
            new Intl.Segmenter(this.#options.locale, { granularity: 'grapheme' }).segment(
              options.text,
            ),
          ).filter(({ segment }) => segment.trim())
        : words;
    if (options.words) {
      const fitted = rows.map((row) => row.textContent);
      const segment = (animated: boolean) => {
        spans.clear();
        let offset = 0;
        for (const [index, row] of rows.entries()) {
          const rendered = fitted[index] ?? '';
          const visible =
            rendered.endsWith('…') && !options.text.startsWith(rendered, offset)
              ? rendered.slice(0, -1)
              : rendered;
          const start = options.text.indexOf(visible, offset);
          if (start < 0 || units.length === 0) continue;
          const end = start + visible.length;
          offset = end;
          row.replaceChildren();
          let cursor = start;
          let previous = 0;
          const addSpan = (value: string, unit: number) => {
            const span = this.#node(row, 'tspan');
            span.textContent = value;
            if (animated) (reveal[unit] ??= []).push(span);
            return span;
          };
          const addGap = (gap: string, next: number) => {
            if (!animated) {
              row.append(gap);
              return;
            }
            let unit = previous;
            for (const fragment of gap.split(/(\s+)/u)) {
              if (!fragment) continue;
              if (fragment.trim()) addSpan(fragment, unit);
              else {
                row.append(fragment);
                unit = next;
              }
            }
          };
          units.forEach(({ index, segment }, unit) => {
            const left = Math.max(start, index);
            const right = Math.min(end, index + segment.length);
            if (left >= right) return;
            if (cursor === start) previous = unit;
            addGap(options.text.slice(cursor, left), unit);
            const span = addSpan(options.text.slice(left, right), unit);
            if (words.length > 0) {
              const fragments = spans.get(unit) ?? [];
              fragments.push(span);
              spans.set(unit, fragments);
            }
            cursor = right;
            previous = unit;
          });
          addGap(options.text.slice(cursor, end) + rendered.slice(visible.length), previous);
        }
      };
      // Keep plain punctuation beside the measured word spans until a write cue needs it.
      if (words.length > 0) segment(false);
      this.#prepareWrite.set(options.id, () => {
        segment(true);
        this.#fitTextWidth(rows, options);
      });
      this.#words.set(options.id, spans);
    }
    this.#fitTextWidth(rows, options);
    this.#register(
      group,
      options,
      (frame) => {
        for (const row of rows) row.style.fill = tonePaint(options.ink ?? 'ink', 'text', frame);
        reveal.forEach((fragments, index) => {
          const opacity = String(Math.max(0, Math.min(1, frame.words - index)));
          for (const span of fragments) span.setAttribute('opacity', opacity);
        });
        spans.forEach((fragments, index) => {
          const emphasis = frame.wordEmphasis?.[index] ?? 0;
          for (const span of fragments) {
            if (emphasis > 0)
              span.setAttribute('fill', paintMix(options.ink ?? 'ink', 'accent-text', emphasis));
            else span.removeAttribute('fill');
          }
        });
      },
      [options.x, options.y],
      { words: units.length },
      'text',
    );
  }

  /** Measure one visible zero-based word, including any fragments on later rows. */
  wordBounds(target: string, word: number): WordBounds | undefined {
    const boxes = this.#words
      .get(target)
      ?.get(word)
      ?.map((span) => span.getBBox());
    if (!boxes?.length) return undefined;
    const x = Math.min(...boxes.map((box) => box.x));
    const y = Math.min(...boxes.map((box) => box.y));
    return {
      x,
      y,
      width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
      height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
    };
  }

  /** Paint one locale-segmented word in the emphasis text role. */
  highlightWord(t: number, target: string, word: number, options: Timed = {}): this {
    if (!this.#words.get(target)?.has(word))
      throw new RangeError(`Scene part "${target}" has no visible word at ${String(word)}`);
    return this.#op(t, target, options, 0.4, (frame, p) => {
      (frame.wordEmphasis ??= {})[word] = p;
    });
  }

  /** Draw an accent underline under one measured word. The caller supplies its part ID. */
  underlineWord(t: number, target: string, word: number, id: string, options: Timed = {}): this {
    const bounds = this.wordBounds(target, word);
    if (!bounds)
      throw new RangeError(`Scene part "${target}" has no visible word at ${String(word)}`);
    const { x, y, width, height } = bounds;
    this.line({ id, d: `M${String(x)} ${String(y + height + 2)}h${String(width)}`, hidden: true });
    return this.draw(t, id, options).highlight(t, id, options);
  }

  /** Draw an accent outline around one measured word. The caller supplies its part ID. */
  circumscribeWord(t: number, target: string, word: number, id: string, options: Timed = {}): this {
    const bounds = this.wordBounds(target, word);
    if (!bounds)
      throw new RangeError(`Scene part "${target}" has no visible word at ${String(word)}`);
    return this.#outline(t, id, bounds, options);
  }

  /** Register a stroke with an optional, independently painted arrowhead. */
  line(options: LineOptions): void {
    this.#checkId(options.id);
    const owner = options.arrow ? this.#node(this.#layer, 'g') : this.#layer;
    const path = this.#node(owner, 'path', { d: options.d, pathLength: 1, fill: 'none' });
    this.#paths.set(options.id, path);
    const markerId = `${this.#idPrefix}-${options.id}`;
    const marker = options.arrow
      ? this.#node(owner, 'marker', {
          id: markerId,
          viewBox: '0 0 10 10',
          refX: 8.5,
          refY: 5,
          markerWidth: 7,
          markerHeight: 7,
          orient: 'auto-start-reverse',
        })
      : undefined;
    const head = marker ? this.#node(marker, 'path', { d: 'M0 0L10 5L0 10z' }) : undefined;
    path.style.strokeWidth = `calc(var(--_scene-stroke-connector) * ${String((options.weight ?? 1.5) / 1.5)})`;
    path.style.strokeDasharray = '1 1';
    path.style.strokeLinecap = 'round';
    path.style.strokeLinejoin = 'round';
    this.#register(
      marker ? owner : path,
      { ...options, hidden: false },
      (frame) => {
        const color = tonePaint(options.ink ?? 'connector', 'strong', frame);
        path.style.stroke = color;
        if (head) head.style.fill = color;
        path.style.strokeDashoffset = String(1 - frame.draw);
        if (marker && frame.draw > 0.96) path.setAttribute('marker-end', `url(#${markerId})`);
        else path.removeAttribute('marker-end');
      },
      [0, 0],
      { draw: options.hidden ? 0 : 1 },
      'connector',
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
    this.#register(
      group,
      { ...options, hidden: true },
      (frame) => {
        group.setAttribute(
          'transform',
          `translate(${String(frame.px + frame.x)} ${String(frame.py + frame.y)})`,
        );
      },
      [0, 0],
      undefined,
      'mark',
    );
  }

  /** Register a filled mark. */
  dot(options: PositionOptions & { radius?: number; fill?: MarkFill }): void {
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
        circle.style.fill = tonePaint(options.fill ?? 'mark', 'strong', frame);
      },
      [options.x, options.y],
      undefined,
      'mark',
    );
  }

  /** Register a shape from trusted path geometry. */
  shape(options: PositionOptions & { d: string }): void {
    this.#checkId(options.id);
    const path = this.#node(this.#layer, 'path', { d: options.d });
    this.#register(
      path,
      options,
      (frame) => {
        path.style.fill = tonePaint('mark', 'strong', frame);
      },
      [options.x, options.y],
      undefined,
      'mark',
    );
  }

  /** Register a mark sized as a rectangle. Its numeric attributes can morph. */
  rect(
    options: PositionOptions & {
      width: number;
      height: number;
      radius?: number;
      tokenRadius?: boolean;
      fill?: MarkFill;
      emphasis?: 'strong' | 'soft';
    },
  ): void {
    this.#checkId(options.id);
    const { x, y, width, height, radius = 0 } = options;
    const rect = this.#node(this.#layer, 'rect', { x, y, width, height, rx: radius });
    this.#register(
      rect,
      options,
      (frame) => {
        for (const key of rectangleAttributes) {
          const value = frame.attributes[key];
          if (value === undefined) rect.removeAttribute(key);
          else rect.setAttribute(key, String(value));
        }
        if (options.tokenRadius)
          rect.style.rx = `calc(var(--ki-scene-radius-mark, var(--ki-radius-xs)) * ${String((frame.attributes['rx'] ?? 0) / 4)})`;
        rect.style.fill = tonePaint(options.fill ?? 'mark', options.emphasis ?? 'strong', frame);
      },
      [x + width / 2, y + height / 2],
      { attributes: { x, y, width, height, rx: radius } },
      'mark',
    );
  }

  /** Register a decision shape with an optional label. */
  diamond(
    options: PositionOptions & { halfWidth: number; halfHeight: number; label?: string },
  ): void {
    this.#checkId(options.id);
    const { x, y, halfWidth, halfHeight, label } = options;
    const group = this.#node(this.#layer, 'g');
    const points = [
      [x - halfWidth, y],
      [x, y - halfHeight],
      [x + halfWidth, y],
      [x, y + halfHeight],
    ];
    const polygon = this.#node(group, 'polygon', {
      points: points.map((point) => point.join(',')).join(' '),
    });
    if (label)
      this.#text(group, {
        x,
        y: y + 5,
        text: label,
        width: halfWidth,
        size: this.#options.labelSize ?? 16,
      });
    this.#register(
      group,
      options,
      (frame) => {
        polygon.style.fill = tonePaint('node', 'soft', frame);
        polygon.style.stroke = tonePaint('border', 'strong', frame);
        polygon.style.strokeWidth = 'var(--_scene-stroke)';
      },
      [x, y],
    );
  }

  /** Register a simple person mark with shape-based status. */
  person(options: PositionOptions): void {
    this.#checkId(options.id);
    const group = this.#node(this.#layer, 'g');
    this.#node(group, 'circle', { cx: options.x, cy: options.y - 7, r: 4 });
    this.#node(group, 'rect', { x: options.x - 6, y: options.y, width: 12, height: 10, rx: 2 });
    this.#register(
      group,
      options,
      (frame) => {
        group.style.fill = tonePaint('mark', 'strong', frame);
      },
      [options.x, options.y],
    );
  }

  /** Register a locale-formatted number, optionally substituted into a label. */
  num(
    options: PositionOptions & {
      value: number;
      size: number;
      percent?: boolean;
      template?: string;
    },
  ): void {
    this.#checkId(options.id);
    const format = new Intl.NumberFormat(this.#options.locale, {
      maximumFractionDigits: 0,
      style: options.percent ? 'percent' : 'decimal',
    });
    const text = this.#node(this.#layer, 'text', {
      x: options.x,
      y: options.y,
      'text-anchor': 'middle',
      'font-size': options.size * this.#options.fontScale,
    });
    this.#register(
      text,
      options,
      (frame) => {
        const display = format.format(Math.round(frame.number) / (options.percent ? 100 : 1));
        text.textContent = options.template?.replace('{n}', display) ?? display;
        text.style.fill = tonePaint('ink', 'text', frame);
      },
      [options.x, options.y],
      { number: options.value },
    );
  }

  /** Register a callout and its connector. */
  callout(options: TextOptions & { d: string }): void {
    this.line({ id: `${options.id}-line`, d: options.d, hidden: true, arrow: true });
    this.text({ ...options, hidden: true });
  }

  /** Register a cursor at the point driven by glide and place. */
  cursor(options: ElementOptions): void {
    this.#checkId(options.id);
    const cursor = this.#node(this.#layer, 'path', { d: 'M0 0L5 19L9 12L17 11Z' });
    this.#register(cursor, { ...options, hidden: true }, (frame) => {
      cursor.setAttribute('transform', `translate(${String(frame.px)} ${String(frame.py)})`);
      cursor.style.fill = tonePaint('mark', 'strong', frame);
    });
  }

  /** Register and paint a trusted, frame-driven graphic. */
  custom(
    id: string,
    graphic: SVGGraphicsElement | ((owner: Document) => SVGGraphicsElement),
    base: Partial<FrameState>,
    paint: (
      write: (attribute: string, value: string) => void,
      frame: Readonly<FrameState>,
      seconds: number,
    ) => void,
  ): void {
    this.#checkId(id);
    const node = typeof graphic === 'function' ? graphic(this.#svg.ownerDocument) : graphic;
    this.#layer.append(node);
    this.#register(
      node,
      { id },
      (frame) => {
        paint(
          (attribute, value) => {
            node.setAttribute(attribute, value);
          },
          frame,
          this.#seconds,
        );
      },
      [0, 0],
      base,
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
  travel(t: number, target: string, pathId: string, options: TravelOptions = {}): this {
    const path = this.#paths.get(pathId);
    if (!path) throw new RangeError(`Unknown scene path "${pathId}"`);
    const measure =
      this.#options.pointOnPath ??
      ((node: SVGPathElement, fraction: number): Point => {
        const point = node.getPointAtLength(node.getTotalLength() * fraction);
        return [point.x, point.y];
      });
    return this.#op(t, target, options, 1.1, (frame, p) => {
      [frame.px, frame.py] = measure(path, options.reverse ? 1 - p : p);
      frame.opacity = options.fade ? Math.min(1, (1 - p) / 0.12) : 1;
    });
  }

  /** Grow from the authored element center. */
  grow(t: number, targets: Target, options: Timed = {}): this {
    return this.#op(t, targets, options, 0.55, (frame, p) => {
      frame.opacity = mix(frame.opacity, 1, p);
      frame.scaleX *= p;
      frame.scaleY *= p;
    });
  }

  /** Reveal a registered text's locale-segmented words. */
  write(t: number, targets: Target, options: Timed = {}): this {
    const ids = typeof targets === 'string' ? [targets] : targets;
    ids.forEach((id, index) => {
      const count = this.#bases[id]?.words;
      if (!this.#words.has(id) || count === undefined)
        throw new RangeError(`Scene part "${id}" has no segmented text`);
      this.#prepareWrite.get(id)?.();
      this.#prepareWrite.delete(id);
      this.#op(t + index * (options.stagger ?? 0), id, options, 1.2, (frame, p) => {
        frame.words = p * count;
        frame.opacity = 1;
      });
    });
    return this;
  }

  /** Apply or remove a horizontal reveal clip using the measured bounds. */
  reveal(t: number, targets: Target, options: Timed = {}): this {
    const ids = typeof targets === 'string' ? [targets] : targets;
    for (const id of ids) this.#clip(id, 0);
    return this.#op(t, targets, options, 0.7, (frame, p) => {
      frame.reveal = mix(frame.reveal, 1, p);
    });
  }

  unreveal(t: number, targets: Target, options: Timed = {}): this {
    const ids = typeof targets === 'string' ? [targets] : targets;
    for (const id of ids) this.#clip(id, 1);
    return this.#op(t, targets, options, 0.5, (frame, p) => {
      frame.reveal = mix(frame.reveal, 0, p);
    });
  }

  /** Lower emphasis of other elements within the resolved contrast ceiling. */
  focus(t: number, targets: Target, options: Timed = {}): this {
    const selected = new Set(typeof targets === 'string' ? [targets] : targets);
    return this.#op(t, [...this.#elements.keys()], options, 0.5, (frame, p) => {
      frame.dim = mix(frame.dim, 1, p);
    }).#op(t, [...selected], options, 0.5, (frame) => {
      frame.dim = 0;
    });
  }

  unfocus(t: number, options: Timed = {}): this {
    return this.#op(t, [...this.#elements.keys()], options, 0.5, (frame, p) => {
      frame.dim = mix(frame.dim, 0, p);
    });
  }

  wiggle(t: number, targets: Target, options: Timed = {}): this {
    return this.#op(t, targets, options, 0.8, (frame, p) => {
      const oscillation = Math.sin(p * Math.PI * 8) * (1 - p);
      frame.rotation += oscillation * 7;
      frame.x += oscillation * 3;
    });
  }

  flash(t: number, targets: Target, options: Timed = {}): this {
    return this.#op(t, targets, options, 0.6, (frame, p) => {
      const pulse = Math.sin(p * Math.PI);
      frame.emphasis = Math.max(frame.emphasis, pulse);
      frame.scaleX *= 1 + pulse * 0.12;
      frame.scaleY *= 1 + pulse * 0.12;
    });
  }

  good(t: number, targets: Target, options: Timed = {}): this {
    return this.#tone(t, targets, 'positive', 1, options);
  }

  ungood(t: number, targets: Target, options: Timed = {}): this {
    return this.#tone(t, targets, 'positive', 0, options);
  }

  bad(t: number, targets: Target, options: Timed = {}): this {
    return this.#tone(t, targets, 'negative', 1, options);
  }

  unbad(t: number, targets: Target, options: Timed = {}): this {
    return this.#tone(t, targets, 'negative', 0, options);
  }

  #tone(
    t: number,
    targets: Target,
    role: 'positive' | 'negative',
    strength: number,
    options: Timed,
  ): this {
    return this.#op(t, targets, options, 0.4, (frame, p) => {
      frame[role] = mix(frame[role], strength, p);
    });
  }

  /** Morph a rectangle's numeric geometry, including an optional vertical radius. */
  morph(
    t: number,
    targets: Target,
    attrs: Readonly<Record<string, number>>,
    options: Timed = {},
  ): this {
    const values = Object.entries(attrs);
    const ids = typeof targets === 'string' ? [targets] : targets;
    if (
      ids.some((id) => this.#elements.get(id)?.localName !== 'rect') ||
      values.some(
        ([key, value]) =>
          !rectangleAttributes.includes(key) ||
          !Number.isFinite(value) ||
          (key !== 'x' && key !== 'y' && value < 0),
      )
    )
      throw new RangeError('Morph requires finite rectangle geometry');
    return this.#op(t, targets, options, 0.9, (frame, p) => {
      for (const [name, value] of values) {
        const before = frame.attributes[name] ?? (name === 'ry' ? frame.attributes['rx'] : 0);
        if (p > 0) frame.attributes[name] = mix(before ?? 0, value, p);
      }
    });
  }

  count(t: number, targets: Target, value: number, options: Timed = {}): this {
    return this.#op(t, targets, options, 1, (frame, p) => {
      frame.number = mix(frame.number, value, p);
      frame.opacity = 1;
    });
  }

  glide(t: number, cursor: string, x: number, y: number, options: Timed = {}): this {
    return this.#op(t, cursor, options, 0.9, (frame, p) => {
      frame.px = mix(frame.px, x, p);
      frame.py = mix(frame.py, y, p);
      frame.opacity = 1;
    });
  }

  click(t: number, x: number, y: number): this {
    const id = `click-${String(this.#elements.size)}`;
    this.dot({ id, x, y, hidden: true });
    return this.appear(t, id, { duration: 0, rise: 0 })
      .flash(t, id)
      .exit(t + 0.15, id);
  }

  point(t: number, id: string): this {
    return this.draw(t, `${id}-line`, { duration: 0.45 })
      .appear(t + 0.25, id, { duration: 0.4, rise: 0 })
      .highlight(t, [id, `${id}-line`]);
  }

  unpoint(t: number, id: string): this {
    return this.unhl(t, [id, `${id}-line`]);
  }

  flip(t: number, front: string, back: string, options: Timed = {}): this {
    const half = (options.duration ?? 0.7) / 2;
    this.resize(t, front, 0, { axis: 'x', duration: half }).exit(t + half, front, { duration: 0 });
    return this.resize(0, back, 0, { axis: 'x', duration: 0 })
      .appear(t + half, back, { duration: 0, rise: 0 })
      .resize(t + half, back, 1, { axis: 'x', duration: half });
  }

  circumscribe(t: number, target: string, options: Timed = {}): this {
    return this.#outline(t, `${target}-outline`, this.#bounds(target), options);
  }

  #outline(t: number, id: string, { x, y, width, height }: WordBounds, options: Timed): this {
    this.line({
      id,
      d: `M${String(x - 4)} ${String(y - 4)}h${String(width + 8)}v${String(height + 8)}h${String(-width - 8)}Z`,
      hidden: true,
    });
    return this.draw(t, id, options).highlight(t, id, options);
  }

  strike(t: number, target: string, options: Timed = {}): this {
    const { x, y, width, height } = this.#bounds(target);
    const id = `${target}-strike`;
    this.line({ id, d: `M${String(x)} ${String(y + height / 2)}h${String(width)}`, hidden: true });
    return this.draw(t, id, options).bad(t, id, options);
  }

  stream(t: number, path: string, options: Timed & { count?: number; period?: number } = {}): this {
    const count = options.count ?? 5;
    const duration = options.duration ?? 2;
    const period = options.period ?? 0.7;
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > 32 ||
      !Number.isFinite(period) ||
      period <= 0 ||
      !Number.isFinite(duration) ||
      duration / period > 128
    ) {
      throw new RangeError('Stream requires a finite count and period');
    }
    const suffix = this.#elements.size;
    for (let index = 0; index < count; index += 1) {
      const id = `stream-${String(suffix)}-${String(index)}`;
      this.token({ id });
      this.loop(t + (index * period) / count, Math.floor(duration / period), period, (start) => {
        this.travel(start, id, path, { duration: period }).exit(start + period, id, {
          duration: 0,
        });
      });
    }
    return this;
  }

  #bounds(id: string): DOMRect {
    const element = this.#elements.get(id);
    if (!element) throw new RangeError(`Scene part "${id}" has no measured bounds`);
    return element.getBBox();
  }

  #clip(id: string, reveal: number): void {
    if (this.#clips.has(id)) return;
    const element = this.#elements.get(id);
    const state = this.#bases[id];
    if (!element || !state) throw new RangeError(`Unknown scene part "${id}"`);
    const { x, y, width, height } = this.#bounds(id);
    const clipId = `${this.#idPrefix}-clip-${id}`;
    const clip = this.#node(this.#defs, 'clipPath', { id: clipId });
    const rect = this.#node(clip, 'rect', {
      x: x - 4,
      y: y - 4,
      width: width + 8,
      height: height + 8,
    });
    element.setAttribute('clip-path', `url(#${clipId})`);
    state.reveal = reveal;
    this.#clips.set(id, { rect, width: width + 8 });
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
    if (!Number.isInteger(count) || count < 0 || count > 128)
      throw new RangeError('Invalid authoring loop count');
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
    role: PaintRole = 'composite',
  ): void {
    element.setAttribute('part', options.id);
    if ('getBBox' in element) this.#elements.set(options.id, element as SVGGraphicsElement);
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
      paint(frame);
      const requested = 1 - frame.dim * (this.#options.dim ?? 0);
      const dim =
        requested < 1 && frame.opacity > 0
          ? Math.max(
              this.#options.contrastLimit?.(element, role) ??
                this.#options.contrastLimits?.[role] ??
                this.#options.minimumOpacity ??
                1,
              requested,
            )
          : requested;
      element.style.opacity = String(frame.opacity * dim);
      const clip = this.#clips.get(options.id);
      if (clip) clip.rect.setAttribute('width', String(clip.width * frame.reveal));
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

  #fitRows(rows: readonly SVGTextElement[], top: number, bottom: number): number {
    if (!rows[0]?.isConnected) return top;
    const boxes = rows.map((row) => row.getBBox());
    const first = Math.min(...boxes.map((box) => box.y));
    const last = Math.max(...boxes.map((box) => box.y + box.height));
    const shift = Math.max(top - first, Math.min(0, bottom - last));
    const height = last - first;
    const scale = height > 0 ? Math.max(0, Math.min(1, (bottom - top) / height)) : 1;
    if (scale < 1) {
      for (const row of rows)
        row.setAttribute(
          'transform',
          `translate(0 ${String(top - first * scale)}) scale(1 ${String(scale)})`,
        );
      return bottom;
    }
    if (shift)
      for (const row of rows) row.setAttribute('y', String(Number(row.getAttribute('y')) + shift));
    return last + shift;
  }

  #fitTextWidth(rows: readonly SVGTextElement[], { x, width, anchor }: TextOptions): void {
    const left = x - (anchor === 'start' ? 0 : anchor === 'end' ? width : width / 2);
    const right = left + width;
    for (const row of rows) {
      if (!row.isConnected) continue;
      let box = row.getBBox();
      if (box.width <= 0) continue;
      // The advance used for line breaking can omit overhang included in SVG bounds.
      for (let attempt = 0; attempt < 2 && box.width > width; attempt += 1) {
        const advance = row.getComputedTextLength();
        const overhang = Math.max(0, box.width - advance);
        if (width <= overhang) break;
        const scale = (width - overhang) / (box.width - overhang);
        const size = Number(row.getAttribute('font-size'));
        row.setAttribute('font-size', String(size * scale * 0.999));
        box = row.getBBox();
      }
      const shift = Math.max(left - box.x, Math.min(0, right - box.x - box.width));
      if (shift) row.setAttribute('x', String(Number(row.getAttribute('x')) + shift));
    }
  }

  #text(
    parent: SVGElement,
    options: Omit<TextOptions, 'id'>,
    endAtBaseline = false,
  ): SVGTextElement[] {
    const size = options.size * this.#options.fontScale;
    const weight = options.weight ?? this.#options.labelWeight ?? 600;
    const measure = (value: string) =>
      this.#options.measureText(value, size, weight, options.family);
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
    const direction = this.#options.direction ?? 'ltr';
    const anchor = options.anchor ?? 'middle';
    const svgAnchor =
      direction === 'ltr' || anchor === 'middle' ? anchor : anchor === 'start' ? 'end' : 'start';
    return lines.map((line, index) => {
      const offset = (index - (endAtBaseline ? lines.length - 1 : 0)) * lineHeight;
      const element = this.#node(parent, 'text', {
        x: options.x,
        y: options.y + offset,
        'text-anchor': svgAnchor,
        direction,
        'font-size': size,
        'font-weight': weight,
      });
      element.style.fill = `var(--_scene-${options.ink ?? 'ink'})`;
      if (options.family && options.family !== 'body')
        element.style.fontFamily = sceneFont(options.family);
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
