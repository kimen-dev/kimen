import { Stage, type SceneDefinition } from '../../src/engine/stage.js';

// Record the Stage writer's output without relying on layout or running a player.
class RecordedNode {
  readonly attributes = new Map<string, string>();
  readonly children: RecordedNode[] = [];
  readonly style = {
    opacity: '',
    fill: '',
    strokeDashoffset: '',
    setProperty() {
      /* CSS properties do not affect these geometry samples. */
    },
  };
  readonly isConnected = false;
  readonly ownerDocument = {
    createElementNS: (_namespace: string, tag: string) => new RecordedNode(tag),
  };
  textContent = '';

  constructor(readonly localName: string) {}

  append(child: RecordedNode) {
    this.children.push(child);
  }

  replaceChildren() {
    this.children.length = 0;
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }

  removeAttribute(name: string) {
    this.attributes.delete(name);
  }

  getComputedTextLength() {
    return this.textContent.length * 8;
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
): { render(time: number): RecordedNode; duration: number; starts: number[] } {
  const svg = new RecordedNode('svg');
  const stage = new Stage(svg as unknown as SVGSVGElement, definition, data, {
    locale: 'en',
    fontScale: 1,
    radiusScale: 1,
    rise: 8,
    ease: (progress) => progress,
    measureText: (text, size) => ({ width: (text.length * size) / 2, lineHeight: size }),
    pointOnPath: (_path, progress) => [progress, 0],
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
