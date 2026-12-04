import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const gallery = new URL('../', import.meta.url);
const readme = readFileSync(new URL('README.md', gallery), 'utf8');

test('the image regeneration command resolves from the gallery directory', () => {
  const match = /^rsvg-convert\s+(\S+)\s+(?:\\\s+)?-o\s+(\S+)$/mu.exec(readme);
  assert.ok(match, 'Show the complete image regeneration command');
  const [, source, output] = match;
  assert.ok(existsSync(new URL(source, gallery)), `Missing image source ${source}`);
  assert.equal(new URL(output, gallery).href, new URL('assets/hills.png', gallery).href);
});
