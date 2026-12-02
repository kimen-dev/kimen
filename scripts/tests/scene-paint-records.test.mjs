import assert from 'node:assert/strict';
import test from 'node:test';

import { scenePaintRecords } from '../lib/scene-paint-records.mjs';

const css = {
  color: 'rgb(20, 20, 20)',
  display: 'inline',
  fill: 'rgb(20, 20, 20)',
  opacity: '1',
  stroke: 'none',
  visibility: 'visible',
};
const node = (localName, attrs = {}, children = []) => ({
  localName,
  children,
  ownerDocument: {
    defaultView: { getComputedStyle: () => ({ getPropertyValue: (key) => css[key] ?? '' }) },
  },
  getAttribute: (name) => attrs[name] ?? null,
  querySelectorAll: () => [],
  textContent: '',
});
const stage = (marker, box, wrapper = (shape) => shape) =>
  node('svg', {}, [
    node('g', { part: 'b0' }, [wrapper(node('rect', { x: String(box), width: '124' }))]),
    node('g', { part: 'tk' }, [wrapper(node('circle', { cx: String(marker), r: '6' }))]),
  ]);

test('one SVG unit of box or marker motion changes the paint records', () => {
  const reference = scenePaintRecords(stage(90, 28));
  assert.deepEqual(
    reference.map(({ part }) => part),
    ['b0', 'tk'],
  );
  assert.notDeepEqual(scenePaintRecords(stage(91, 28)), reference);
  assert.notDeepEqual(scenePaintRecords(stage(90, 29)), reference);
});

test('an inert wrapper preserves paint records and a transformed wrapper changes them', () => {
  const reference = scenePaintRecords(stage(90, 28));
  assert.deepEqual(scenePaintRecords(stage(90, 28, (child) => node('g', {}, [child]))), reference);
  assert.notDeepEqual(
    scenePaintRecords(
      stage(90, 28, (child) => node('g', { transform: 'translate(1 0)' }, [child])),
    ),
    reference,
  );
});

test('effective CSS geometry takes precedence over authored geometry', () => {
  const box = node('rect', { part: 'b0', x: '28', width: '124' });
  const appearance = { ...css, x: '28px' };
  const root = node('svg', {}, [box]);
  root.ownerDocument.defaultView.getComputedStyle = () => ({
    getPropertyValue: (key) => appearance[key] ?? '',
  });
  const reference = scenePaintRecords(root);
  appearance.x = '29px';
  assert.equal(reference[0].geometry.x, '28');
  assert.equal(scenePaintRecords(root)[0].geometry.x, '29');
});

test('removes the viewport transform from both the split bar and the playhead', () => {
  // At narrow widths an engine may include viewBox scaling only in the
  // descendant getCTM. Screen matrices share the same origin and scale.
  const matrix = (scale, x, y) => ({
    a: scale,
    b: 0,
    c: 0,
    d: scale,
    e: x,
    f: y,
    inverse: () => matrix(1 / scale, -x / scale, -y / scale),
    multiply: (other) => matrix(scale * other.a, scale * other.e + x, scale * other.f + y),
  });
  const split = node('rect', { part: 's0' });
  const playhead = node('rect', { part: 'ph' });
  const root = node('svg', {}, [split, playhead]);
  const scale = 82.103 / ((6 * 550) / 26);
  const viewport = matrix(scale, 19, 110.004);
  root.getCTM = () => matrix(1, 0, 0);
  root.getScreenCTM = () => viewport;
  split.getCTM = () => matrix(scale, -15 * scale, 0.004);
  split.getScreenCTM = () => viewport.multiply(matrix(1, -15, 0));
  playhead.getCTM = () => matrix(scale, 82.103, 0.004);
  playhead.getScreenCTM = () => viewport.multiply(matrix(1, (6 * 550) / 26, 0));

  assert.deepEqual(
    scenePaintRecords(root).map(({ transform }) => transform),
    [
      [1, 0, 0, 1, -15, 0],
      [1, 0, 0, 1, 126.923, 0],
    ],
  );
});

function matrix(scale, x, y) {
  return {
    a: scale,
    b: 0,
    c: 0,
    d: scale,
    e: x,
    f: y,
    inverse() {
      return matrix(1 / scale, -x / scale, -y / scale);
    },
    multiply(other) {
      return matrix(scale * other.a, scale * other.e + x, scale * other.f + y);
    },
  };
}

test('screen matrices remove the responsive viewport while keeping authored motion', () => {
  const viewport = matrix(0.647, 10, 20);
  const authored = matrix(1, 90, 244);
  const marker = Object.assign(node('circle', { part: 'tk' }), {
    getCTM: () => matrix(0.647, 58.219, 157.842),
    getScreenCTM: () => viewport.multiply(authored),
  });
  const svg = Object.assign(node('svg', {}, [marker]), {
    // Firefox reports the shadow-root SVG and its descendants in different
    // viewport spaces. Their screen matrices share an origin and scale.
    getCTM: () => matrix(1, 0, 0),
    getScreenCTM: () => viewport,
  });

  assert.deepEqual(scenePaintRecords(svg, 'part', 'screen')[0].transform, [1, 0, 0, 1, 90, 244]);
  assert.deepEqual(
    scenePaintRecords(svg, 'part', 'viewport')[0].transform,
    [0.647, 0, 0, 0.647, 58.219, 157.842],
  );
});
