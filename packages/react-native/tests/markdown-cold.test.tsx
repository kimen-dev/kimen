// @native:ki-markdown
// @spec:130-ki-markdown
import { expect, it, jest } from '@jest/globals';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as code } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as note } from '@kimen/react-native/theme/onmars/ki-note';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { holdLazyImports } from './hold-lazy-imports.js';
import type * as Cold from './hold-lazy-imports.js';
import { renderThemed, themed } from './support.js';

jest.mock('react', () =>
  jest.requireActual<typeof Cold>('./hold-lazy-imports.js').mockReactWithHeldLazyImports(),
);

it('S4 S7 S12 S13 S15 keeps streamed code and callout copy readable through cold imports', async () => {
  const release = holdLazyImports();
  const writeClipboard = jest.fn<(text: string) => void>();
  const settings = { groups: [markdown, checkbox, code, copy, note, button] };
  const view = (sample: string, notice: string) => (
    <KiMarkdown
      streaming
      srcText={['# Release', '> [!NOTE]', '> ' + notice, '', '```ts', sample, '```'].join('\n')}
      writeClipboard={writeClipboard}
    />
  );
  const rendered = await renderThemed(
    view('const ready = false;', 'Prepare the release'),
    settings,
  );
  expect(screen.getByText('const ready = false;')).toBeOnTheScreen();
  expect(screen.getByText('Prepare the release')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Copy code' })).toBeNull();
  await rendered.rerender(themed(view('const ready = true;', 'Release prepared'), settings));
  expect(screen.getByText('const ready = true;')).toBeOnTheScreen();
  expect(screen.getByText('Release prepared')).toBeOnTheScreen();
  await act(release);
  expect(screen.getByText('const ready = true;')).toBeOnTheScreen();
  expect(screen.getByText('Release prepared')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
  expect(writeClipboard).toHaveBeenCalledWith('const ready = true;');
});
