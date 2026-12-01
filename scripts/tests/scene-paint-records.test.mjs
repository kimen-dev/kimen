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
