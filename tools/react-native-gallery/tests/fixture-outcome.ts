import { expect } from '@jest/globals';
import { Children, isValidElement } from 'react';
import type { ReactNode } from 'react';
import type { Fiber, TestInstance } from 'test-renderer';
import { components } from '../generated/registry';
import type { Fixture, FixtureNode, FixtureSvgShape } from '../src/model';

type Props = Readonly<Record<string, unknown>>;

function nativeComponent(tag: string) {
  return components[tag as keyof typeof components];
}

function mountedProps(fiber: Fiber | null, component: unknown): Props | undefined {
  for (let node = fiber; node; node = node.sibling) {
    if (node.type === component) return node.memoizedProps as Props;
    const nested = mountedProps(node.child, component);
    if (nested) return nested;
  }
}

function expectChildren(authored: readonly Fixture[], actual: unknown) {
  const children = Children.toArray(actual as ReactNode);
  expect(children).toHaveLength(authored.length);
  authored.forEach((fixture, index) => {
    const child = children[index];
    if (typeof fixture === 'string') {
      expect(isValidElement<Props>(child) ? child.props['children'] : child).toBe(fixture);
      return;
    }
    if (!isValidElement<Props>(child))
      throw new Error(`Missing projected ${fixture.tag} at child ${index}`);
    if ('node' in child.props) {
      expect(child.props['node']).toEqual(fixture);
      return;
    }
    const component = nativeComponent(fixture.tag);
    if (component) expect(child.type).toBe(component);
    expectProps(fixture, child.props);
  });
}

function expectProps(fixture: FixtureNode, actual: Props) {
  const props = { ...fixture.props };
  // The host drives these overlays through their trigger. The image adapter
  // resolves the bundled asset to a Metro URL, which the image tests verify.
  if (fixture.tag === 'ki-menu' || fixture.tag === 'ki-popover') delete props['open'];
  if (fixture.tag === 'ki-image' && props['src'] === 'metro-asset:hills') delete props['src'];
  expect(actual).toMatchObject(props);

  if (fixture.tag === 'heading') {
    expect(actual['children']).toBe(fixture.children.join(' '));
    return;
  }
  expectChildren(fixture.children, actual['children']);
  for (const [slot, children] of Object.entries(fixture.slots)) {
    if (fixture.tag === 'ki-dialog' && slot === 'footer') {
      const primary = children
        .filter(
          (child): child is FixtureNode => typeof child !== 'string' && child.tag === 'trigger',
        )
        .at(-1);
      if (primary) {
        expect(actual['confirmLabel']).toBe(primary.props['label']);
        expectChildren(
          children.filter((child) => child !== primary),
          actual[slot],
        );
        continue;
      }
    }
    expectChildren(children, actual[slot]);
  }
}

export function expectFixture(example: TestInstance, fixture: FixtureNode) {
  expect(example.children.length).toBeGreaterThan(0);
  // RNTL queries host views. Inspect the committed native component's public
  // props to check authored values even when the component uses them offscreen.
  const props = mountedProps(example.unstable_fiber?.child ?? null, nativeComponent(fixture.tag));
  if (!props) throw new Error(`Missing mounted native component for ${fixture.tag}`);
  expectProps(fixture, props);
}

export function authoredSvgShapes(fixture: Fixture): readonly FixtureSvgShape[] {
  if (typeof fixture === 'string') return [];
  if (fixture.tag === 'svg')
    return fixture.props['nativeGlyph']
      ? []
      : (fixture.props['shapes'] as readonly FixtureSvgShape[]);
  return [...fixture.children, ...Object.values(fixture.slots).flat()].flatMap(authoredSvgShapes);
}

const svgHostTypes = { circle: 'RNSVGCircle', path: 'RNSVGPath', rect: 'RNSVGRect' };

export function expectSvgOutput(example: TestInstance, shapes: readonly FixtureSvgShape[]) {
  const output = example.queryAll((node) => String(node.type).startsWith('RNSVG'));
  for (const { tag, geometry } of shapes) {
    const instances = output.filter((node) => String(node.type).startsWith(svgHostTypes[tag]));
    expect(instances.map((node) => node.props)).toContainEqual(expect.objectContaining(geometry));
  }
}
