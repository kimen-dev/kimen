import { expect, it } from 'vitest';
import { schemaContent } from './ki-form.schema';

it('keeps typed schema values, omits empty optional answers, and uses own properties', () => {
  const values = new FormData();
  values.set('__proto__', 'safe');
  values.set('replicas', '2');
  values.set('notes', '');
  const content = schemaContent(
    {
      type: 'object',
      properties: {
        ['__proto__']: { type: 'string' },
        replicas: { type: 'integer' },
        notify: { type: 'boolean' },
        notes: { type: 'string' },
      },
    },
    values,
  );
  expect(Object.getPrototypeOf(content)).toBe(Object.prototype);
  expect(content).toEqual({ ['__proto__']: 'safe', replicas: 2, notify: false });
});
