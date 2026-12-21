import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useFonts } from 'expo-font';
import { themes } from '../generated/registry';
import { ComponentPage, pages } from '../src/Gallery';
import { GalleryFonts } from '../src/GalleryFonts';
import { Presentation } from '../src/Presentation';
import { initialAppearance } from '../src/model';

jest.mock('expo', () => ({ requireNativeModule: jest.fn() }));
jest.mock('expo-font', () => ({ useFonts: jest.fn() }));
jest.mock('../assets/fonts/JetBrainsMono-Regular.ttf', () => 1);
jest.mock('../assets/fonts/RobotoMono-Variable.ttf', () => 2);
jest.mock('../assets/fonts/RobotoMono-Italic-Variable.ttf', () => 3);

const theme = themes[0];
if (!theme) throw new Error('Expected a gallery theme');
function pageFor(tag: string) {
  const page = pages.find((candidate) => candidate.tag === tag);
  if (!page) throw new Error(`Missing ${tag} gallery page`);
  return page;
}
const show = (tag: string, state: number) => {
  const page = pageFor(tag);
  return render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <ComponentPage page={page} active={state} setActive={() => undefined} />
    </Presentation>,
  );
};

it('S1 waits for the token-selected code font families before rendering examples', async () => {
  const fonts = jest.mocked(useFonts);
  fonts.mockReturnValue([false, null]);
  const example = (
    <GalleryFonts>
      <Text>Code example</Text>
    </GalleryFonts>
  );
  const view = await render(example);
  expect(screen.queryByText('Code example')).toBeNull();
  expect(fonts).toHaveBeenCalledWith([
    { fontFamily: 'JetBrains Mono', fontDefinitions: [{ path: 1 }] },
    { fontFamily: 'Roboto Mono', fontDefinitions: [{ path: 2 }, { path: 3 }] },
  ]);
  fonts.mockReturnValue([true, null]);
  await view.rerender(
    <GalleryFonts>
      <Text>Code example</Text>
    </GalleryFonts>,
  );
  expect(screen.getByText('Code example')).toBeOnTheScreen();
});

it('S1 S5 gives each conversation state a bounded page and example viewport', async () => {
  const page = pageFor('ki-conversation');
  for (const [index] of page.examples.entries()) {
    const view = await show(page.tag, index);
    expect(screen.getByTestId(`page:${page.tag}`)).toHaveStyle({ flex: 1 });
    expect(screen.getByTestId(`example:${page.tag}`)).toHaveStyle({ flex: 1 });
    const example = within(screen.getByTestId(`example:${page.tag}`));
    expect(
      example.getByText(
        index === 0 ? 'Which inputs handle form errors?' : 'Can I read the earlier updates?',
      ),
    ).toBeOnTheScreen();
    await view.unmount();
  }
});

it('S3 includes an indeterminate file upload example', async () => {
  const page = pageFor('ki-file-card');
  const index = page.states.findIndex(({ id }) => id === 'indeterminate-upload');
  expect(index).toBeGreaterThanOrEqual(0);
  await show(page.tag, index);
  expect(
    screen.getByRole('progressbar', { name: 'Uploading spec-v2.pdf' }).props['accessibilityValue'],
  ).toBeUndefined();
  expect(screen.getByTestId('kimen-progress-fill')).toHaveStyle({ width: '40%' });
});

it('S4 S9 S10 changes the example reply and its saved feedback with the branch', async () => {
  const page = pageFor('ki-message');
  const index = page.states.findIndex(({ id }) => id === 'reply-branches');
  await show(page.tag, index);
  await fireEvent.press(screen.getByRole('button', { name: 'Next response' }));
  expect(screen.getByText('Open the export guide and choose the CSV format.')).toBeOnTheScreen();
  expect(screen.getByRole('status', { name: 'Response 3 of 3' })).toBeOnTheScreen();
  // Testing Library supports checked role filters only for checkbox, radio and switch.
  expect(screen.getByRole('togglebutton', { name: 'Good response' })).toHaveProp(
    'accessibilityState',
    expect.objectContaining({ checked: false }),
  );
  expect(screen.getByRole('togglebutton', { name: 'Bad response' })).toHaveProp(
    'accessibilityState',
    expect.objectContaining({ checked: false }),
  );
  await fireEvent.press(screen.getByRole('togglebutton', { name: 'Bad response' }));
  expect(screen.getByRole('togglebutton', { name: 'Bad response' })).toHaveProp(
    'accessibilityState',
    expect.objectContaining({ checked: true }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Previous response' }));
  expect(screen.getByRole('status', { name: 'Response 2 of 3' })).toBeOnTheScreen();
  expect(screen.getByRole('togglebutton', { name: 'Good response' })).toHaveProp(
    'accessibilityState',
    expect.objectContaining({ checked: true }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Next response' }));
  expect(screen.getByRole('togglebutton', { name: 'Bad response' })).toHaveProp(
    'accessibilityState',
    expect.objectContaining({ checked: true }),
  );
});
