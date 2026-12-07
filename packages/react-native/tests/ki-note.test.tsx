// @spec:073-ki-note
// @native:ki-note
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';

import { tokens } from '@kimen/react-native/theme/onmars/ki-note';
import { tokens as materialNote } from '@kimen/react-native/theme/material3/ki-note';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';

import { KiNote } from '@kimen/react-native/ki-note';
import { first, hosts, renderThemed, styles, themed } from './support.js';

it('S1 S5 S6 S7 S13 uses a passive callout and falls back on unknown tone and size', async () => {
  const view = await renderThemed(<KiNote tone="warning">Deadline tomorrow</KiNote>, {
    groups: [tokens],
  });
  const warning = styles(first(hosts('View')));
  expect(screen.getByText('Deadline tomorrow')).toBeOnTheScreen();
  expect(styles(screen.getByText('Deadline tomorrow')).fontWeight).toBe(500);
  expect(first(hosts('View')).props.focusable).toBe(false);
  expect(hosts('RNSVGPath')).toHaveLength(1);
  expect(screen.queryByRole('image')).toBeNull();
  await view.rerender(
    themed(
      <KiNote tone={'other' as never} size={'other' as never}>
        Default
      </KiNote>,
      {
        groups: [tokens],
      },
    ),
  );
  expect(styles(first(hosts('View'))).backgroundColor).not.toBe(warning.backgroundColor);
  expect(screen.getByText('Default')).toBeOnTheScreen();
});

it('S2 S3 S4 replaces or omits decoration and changes typography with size', async () => {
  const view = await renderThemed(
    <KiNote iconSlot="!" size="sm">
      Tip
    </KiNote>,
    {
      groups: [tokens],
    },
  );
  const compact = Number(styles(screen.getByText('Tip')).fontSize);
  expect(screen.getByText('!', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByText('!')).toBeNull();
  await view.rerender(themed(<KiNote icon={false}>Tip</KiNote>, { groups: [tokens] }));
  expect(hosts('RNSVGPath')).toHaveLength(0);
  expect(styles(screen.getByText('Tip')).fontSize).toBeGreaterThan(compact);
});

it('S8 S9 S10 S11 S12 uses native color, direction and compact touch layout', async () => {
  const view = await renderThemed(<KiNote tone="info">Tip</KiNote>, { groups: [tokens] });
  const initial = styles(first(hosts('View'))).backgroundColor;
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await view.rerender(
    themed(<KiNote tone="info">Tip</KiNote>, {
      groups: [materialNote],
      theme: material,
      scheme: 'dark',
    }),
  );
  const note = styles(first(hosts('View')));
  expect(note.backgroundColor).not.toBe(initial);
  expect(note.direction).toBe('rtl');
  expect(note.flexDirection).toBe('row');
  expect(note.minHeight).toBeUndefined();
  expect(screen.getByText('Tip')).toBeOnTheScreen();
});
