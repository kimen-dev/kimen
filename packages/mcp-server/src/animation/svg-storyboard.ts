import { readFile } from 'node:fs/promises';

import { stageCss } from 'kimen:animation-css';

import { Stage } from '../../../animation/dist/index.js';
import { stepEnd } from '../../../animation/src/player/player-clock.js';
import { sceneEase } from '../../../animation/src/player/scene-theme.js';

import type { PreparedExport } from './input.js';

const xmlText = (value: string) =>
  // eslint-disable-next-line no-control-regex -- The XML 1.0 character set includes three controls.
  value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '');

function escape(value: string) {
  return xmlText(value).replace(
    /[&<>"']/gu,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&apos;',
      })[character] ?? character,
  );
}

// Minimal serializer for the Stage writer while the shared SVG renderer lands.
class SvgNode {
  readonly #attributes = new Map<string, string>();
  readonly #children: (SvgNode | string)[] = [];
  readonly style: Record<string, string> = {};
  readonly ownerDocument = {
    createElementNS: (_namespace: string, tag: string) => new SvgNode(tag),
  };
  readonly isConnected = false;
  readonly #tag: string;

  constructor(tag: string) {
    this.#tag = tag;
  }
  append(...children: (SvgNode | string)[]) {
    this.#children.push(...children);
  }
  replaceChildren() {
    this.#children.length = 0;
  }
  getAttribute(name: string) {
    return this.#attributes.get(name) ?? null;
  }
  setAttribute(name: string, value: string) {
    this.#attributes.set(name, value);
  }
  removeAttribute(name: string) {
    this.#attributes.delete(name);
  }
  set textContent(value: string) {
    this.replaceChildren();
    this.append(value);
  }
  markup(): string {
    const styles = Object.entries(this.style)
      .map(
        ([name, value]) =>
          `${name.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}:${value}`,
      )
      .join(';');
    const attrs = [...this.#attributes, ...(styles ? [['style', styles] as const] : [])]
      .map(([name, value]) => ` ${name}="${escape(value)}"`)
      .join('');
    const body = this.#children
      .map((child) => (typeof child === 'string' ? escape(child) : child.markup()))
      .join('');
    return `<${this.#tag}${attrs}>${body}</${this.#tag}>`;
  }
}

function tokens(css: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const [, token, value] of css.matchAll(/(--ki-[\w-]+):\s*([^;]+);/gu)) {
    if (token && value && !values.has(token)) values.set(token, value.trim());
  }
  return values;
}

function linearPath(path: SVGPathElement, fraction: number): readonly [number, number] {
  const number = '(-?\\d+(?:\\.\\d+)?)';
  const geometry = new RegExp(
    `^M${number}[ ,]+${number}\\s*(?:H${number}|V${number}|L${number}[ ,]+${number})$`,
    'iu',
  );
  const match = geometry.exec(path.getAttribute('d') ?? '');
  if (!match) throw new Error('Use format "png" for this scene’s measured path geometry.');
  const x = Number(match[1]);
  const y = Number(match[2]);
  return [
    x + (Number(match[3] ?? match[5] ?? x) - x) * fraction,
    y + (Number(match[4] ?? match[6] ?? y) - y) * fraction,
  ];
}

interface SvgStill {
  readonly scene: number;
  readonly step: number;
  readonly time: number;
  readonly say: string;
  readonly svg: string;
}

export async function renderSvgStoryboard(options: PreparedExport): Promise<SvgStill[]> {
  const base = await readFile(new URL('styles/tokens.css', import.meta.url), 'utf8');
  const override =
    options.theme === 'material3'
      ? await readFile(new URL('styles/material3.css', import.meta.url), 'utf8')
      : '';
  const theme = new Map([...tokens(base), ...tokens(override)]);
  const used = new Map<string, string>();
  function include(markup: string) {
    for (const [, name] of markup.matchAll(/var\((--ki-[\w-]+)/gu)) {
      if (!name || used.has(name)) continue;
      const value = theme.get(name);
      if (value) {
        used.set(name, value);
        include(value);
      }
    }
  }
  include(stageCss);
  include('var(--ki-scene-font-body)');
  const setting = (key: string) => theme.get(`--ki-scene-${key}`) ?? '';
  const scalar = (key: string, defaultValue: number) => {
    let value = setting(key);
    for (let depth = 0; value.startsWith('var(') && depth < 8; depth += 1) {
      value = theme.get(value.slice(4, -1)) ?? '';
    }
    const number = Number.parseFloat(value);
    return Number.isFinite(number) ? number : defaultValue;
  };
  const css = `:root{color-scheme:${options.scheme};font-family:var(--ki-scene-font-body);${[...used].map(([key, value]) => `${key}:${value}`).join(';')}}${stageCss}`;
  return options.scenes.flatMap(({ spec, definition, schedule, locale }, scene) => {
    const svg = new SvgNode('svg');
    const stage = new Stage(svg as unknown as SVGSVGElement, definition, spec.data, {
      locale,
      fontScale: scalar('font-scale', 1),
      radiusScale: 1,
      rise: scalar('rise', 8),
      labelSize: scalar('label-size', 16),
      detailSize: scalar('detail-size', 13),
      labelWeight: scalar('label-weight', 600),
      noteWeight: scalar('note-weight', 450),
      dim: scalar('dim', 0.72),
      ease: sceneEase(setting('easing')),
      pointOnPath: linearPath,
      measureText: (text, size) => ({
        width: Array.from(text).length * size * 0.55,
        lineHeight: size * 1.1,
      }),
    });
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('class', 'stage');
    svg.setAttribute('role', 'img');
    svg.setAttribute('width', String(options.width));
    svg.setAttribute('height', String(options.height));
    const style = new SvgNode('style');
    style.textContent = css;
    svg.append(style);
    return spec.say.map((say, step) => {
      const time = stepEnd(schedule, step);
      stage.render(time);
      svg.setAttribute(
        'aria-label',
        xmlText(say).trim() || `${definition.descriptor.name} ${String(step + 1)}`,
      );
      return { scene, step, time, say, svg: svg.markup() };
    });
  });
}
