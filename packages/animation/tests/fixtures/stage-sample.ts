import { Stage, type SceneDefinition, type StageOptions } from '../../src/engine/stage.js';

// Record the Stage writer's output without relying on layout or running a player.
class RecordedNode {
  readonly attributes = new Map<string, string>();
  readonly children: RecordedNode[] = [];
  readonly style = {
    opacity: '',
    fill: '',
    stroke: '',
    strokeWidth: '',
    strokeDashoffset: '',
    setProperty() {
      /* CSS properties do not affect these geometry samples. */
    },
  };
  readonly isConnected = false;
  readonly ownerDocument = {
    createElementNS: (_namespace: string, tag: string) => new RecordedNode(tag, this.measureText),
  };
  textContent = '';

  constructor(
    readonly localName: string,
    private readonly measureText: StageOptions['measureText'],
  ) {}

  append(child: RecordedNode) {
    this.children.push(child);
  }

  replaceChildren() {
    this.children.length = 0;
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }

  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name: string) {
    this.attributes.delete(name);
  }

  getComputedTextLength() {
    return this.measureText(this.textContent, Number(this.attributes.get('font-size')), 600).width;
  }

  getBBox() {
    return {
      x: Number(this.attributes.get('x') ?? 0),
      y: Number(this.attributes.get('y') ?? 0),
      width: Number(this.attributes.get('width') ?? 0),
      height: Number(this.attributes.get('height') ?? 0),
    };
  }

  find(part: string): RecordedNode | undefined {
    if (this.attributes.get('part') === part) return this;
    for (const child of this.children) {
      const match = child.find(part);
      if (match) return match;
    }
  }
}

export function sample<Data>(
  definition: SceneDefinition<Data>,
  data: Data,
  options: Partial<StageOptions> = {},
): { render(time: number): RecordedNode; duration: number; starts: number[] } {
  const measure =
    options.measureText ??
    ((text, size) => ({ width: (text.length * size) / 2, lineHeight: size }));
  const svg = new RecordedNode('svg', measure);
  const stage = new Stage(svg as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 8,
    ease: (progress) => progress,
    measureText: measure,
    pointOnPath: (_path, progress) => [progress, 0],
    ...options,
  });
  return {
    render(time: number) {
      stage.render(time);
      return svg;
    },
    duration: stage.duration,
    starts: stage.steps.map(([time]) => time),
  };
}
