import { expect, it } from 'vitest';
import { childPointer, parseJson } from './json-value';

it('parses JSON data and rejects non-JSON expressions', () => {
  expect(parseJson('{"value":"<img>","__proto__":null}')).toEqual(
    JSON.parse('{"value":"<img>","__proto__":null}'),
  );
  expect(parseJson('({ value: 1 })')).toBeUndefined();
  expect(parseJson('null')).toBeNull();
});

it('uses the standard JSON Pointer escapes for arbitrary member names', () => {
  expect(childPointer('', 'a/b~c')).toBe('/a~1b~0c');
  expect(childPointer('/0', '')).toBe('/0/');
});
