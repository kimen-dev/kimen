import { expect } from '@jest/globals';
import type { TestInstance } from 'test-renderer';
import type { Fixture, FixtureSvgShape } from '../src/model';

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
