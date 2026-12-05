// @spec:309-web-ssr-progressive-enhancement
import { Fragment, createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import { KiAlert, KiToast } from '../src/next.js';

it('S18: static slots keep the contents of native templates', async () => {
  const template = h('template', null, h('p', null, 'Template content'));
  const page = await KiAlert({ children: template });
  expect(renderToStaticMarkup(page)).toContain(renderToStaticMarkup(template));
});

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

it('S18: a text-only option keeps meaningful non-breaking spaces in its native value', async () => {
  const label = '\u00a0Shared\u00a0';
  const page = await KiAlert({
    children: h(
      'select',
      { name: 'access', defaultValue: label },
      h('option', null, 'Private'),
      h('option', null, label),
    ),
  });
  const html = renderToStaticMarkup(page);
  expect(html).toMatch(/<option value="(?:\u00a0|&nbsp;)Shared(?:\u00a0|&nbsp;)" selected="">/u);
});

it('S18: whitespace-only textarea defaults survive the server serializer exactly', async () => {
  const page = await KiAlert({
    children: h('textarea', { name: 'blank', defaultValue: '\t ' }),
  });
  const html = renderToStaticMarkup(page);
  expect(html).toContain('<textarea name="blank">\t </textarea>');
});

it('S18: static slots keep the string values of enumerated booleans', async () => {
  const page = await KiAlert({
    children: [
      h('span', { key: 'drag', draggable: true }, 'Drag label'),
      h('input', { key: 'notes', spellCheck: false, disabled: true }),
    ],
  });
  const html = renderToStaticMarkup(page);
  expect(html).toMatch(/<span draggable="true">Drag label<\/span>/u);
  expect(html).toMatch(/<input spellcheck="false" disabled="">/iu);
});

it('S18: a default-on Kimen boolean keeps explicit false in a static slot', async () => {
  const nested = renderToStaticMarkup(
    await KiAlert({
      children: [
        h('ki-toast', { key: 'toast', dismissible: false }, 'Saved'),
        h('input', { key: 'input', disabled: false, name: 'topic' }),
      ],
    }),
  );
  const standalone = renderToStaticMarkup(await KiToast({ dismissible: false, children: 'Saved' }));
  for (const html of [nested, standalone]) {
    expect(html).toMatch(/<ki-toast\b[^>]*\bdismissible="false"/u);
    expect(html).not.toMatch(/<ki-icon-button\b[^>]*\bpart="dismiss"/u);
  }
  expect(nested).toContain('<input name="topic">');
});

it('S18: static SVG slots preserve intrinsic spelling and presentation', async () => {
  const page = await KiAlert({
    children: h(
      'svg',
      { viewBox: '0 0 16 16', width: 16 },
      h('defs', null, h('linearGradient', { id: 'gradient' })),
      h('path', { strokeWidth: 2, fillRule: 'evenodd', strokeLinecap: 'round', d: 'M0 0h8' }),
      h('use', { xlinkHref: '#gradient' }),
    ),
  });
  const html = renderToStaticMarkup(page);
  expect(html).toMatch(/<svg viewBox="0 0 16 16" width="16">/u);
  expect(html).toMatch(/<linearGradient id="gradient"(?:><\/linearGradient>|[^>]*\/>)/u);
  expect(html).toMatch(/<path stroke-width="2" fill-rule="evenodd" stroke-linecap="round"/u);
  expect(html).toMatch(/<use xlink:href="#gradient"/u);
});
