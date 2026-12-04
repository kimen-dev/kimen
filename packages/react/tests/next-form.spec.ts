// @spec:309-web-ssr-progressive-enhancement
import { Fragment, createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import { KiAlert } from '../src/next.js';

it('S18: static native slots encode defaults as resettable HTML', async () => {
  const view = await KiAlert({
    children: h(
      'form',
      null,
      h('textarea', { name: 'notes', defaultValue: 'Original' }),
      h(
        'select',
        { name: 'region', defaultValue: 'eu' },
        h('option', { value: 'us' }, 'North America'),
        h(
          'optgroup',
          { label: 'Regions' },
          h(Fragment, null, h('option', { value: 'eu' }, 'Europe')),
        ),
      ),
      h(
        'select',
        { name: 'access', multiple: true, defaultValue: ['Read', 'edit'] },
        h('option', null, 'Read'),
        h('option', { value: 'edit' }, 'Edit'),
        h('option', { selected: true }, 'Delete'),
      ),
      h('input', { name: 'updates', type: 'checkbox', defaultChecked: true }),
    ),
  });
  const html = renderToStaticMarkup(view);
  expect(html).toMatch(/<textarea name="notes">Original<\/textarea>/u);
  expect(html).toMatch(/<select name="region"><option value="us">North America<\/option>/u);
  expect(html).toMatch(/<option value="eu" selected="">Europe<\/option>/u);
  expect(html).toMatch(
    /<option selected="">Read<\/option><option value="edit" selected="">Edit<\/option>/u,
  );
  expect(html).toMatch(/<option>Delete<\/option>/u);
  expect(html).toMatch(/<input name="updates" type="checkbox" checked="">/u);
});
