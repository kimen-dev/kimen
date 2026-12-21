// @native:ki-markdown
// @spec:130-ki-markdown
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { registerLocale, setLocale } from '@kimen/react-native/locale';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as code } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as note } from '@kimen/react-native/theme/onmars/ki-note';
import { tokens as divider } from '@kimen/react-native/theme/onmars/ki-divider';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Platform } from 'react-native';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const moreContrast: typeof selectNativeTheme = (settings) =>
  selectNativeTheme({ ...settings, increasedContrast: true });

const options = {
  groups: [markdown, checkbox, code, copy, link, note, divider, button],
};

it('S1 uses a defined source before slot text, including an explicit empty update', async () => {
  const view = await renderThemed(<KiMarkdown># Workspace</KiMarkdown>, options);
  const levelThree = selectNativeTheme({}).typography['title-2'];
  expect(styles(screen.getByRole('header', { name: 'Workspace' }))).toMatchObject({
    fontSize: levelThree.fontSize,
    lineHeight: levelThree.lineHeight,
  });
  await view.rerender(themed(<KiMarkdown srcText="# Release"># Workspace</KiMarkdown>, options));
  expect(styles(screen.getByRole('header', { name: 'Release' }))).toMatchObject({
    fontSize: levelThree.fontSize,
    lineHeight: levelThree.lineHeight,
  });
  expect(screen.queryByText('Workspace')).toBeNull();
  await view.rerender(themed(<KiMarkdown srcText=""># Workspace</KiMarkdown>, options));
  expect(screen.queryByRole('header')).toBeNull();
});

it('S2 S3 S6 S7 keeps markup inert, routes relative links and scopes links and images', async () => {
  const onNavigate = jest.fn();
  const source =
    '<script>alert(1)</script>\n\n[Blocked](javascript&colon;alert) [Guide](/guide)\n\n[Docs](https://docs.example/page) [Outside](https://outside.example/page) [Other](https://docs.example@outside.example/)\n\n![Diagram](https://docs.example/chart.png) ![Hidden](https://outside.example/a.png)';
  const themedOptions = { ...options, onNavigate };
  const view = await renderThemed(<KiMarkdown srcText={source} />, themedOptions);
  expect(screen.getByText('<script>alert(1)</script>')).toBeOnTheScreen();
  expect(screen.queryByRole('link', { name: 'Blocked' })).toBeNull();
  const guide = screen.getByRole('link', { name: 'Guide' });
  expect(guide.props.accessibilityHint).toBeUndefined();
  expect(guide.queryAll((node) => node.type.startsWith('RNSVGSvgView'))).toHaveLength(0);
  await fireEvent.press(guide);
  expect(onNavigate).toHaveBeenCalledTimes(1);
  expect(onNavigate).toHaveBeenCalledWith('/guide');
  expect(hosts('Image')).toHaveLength(0);

  await view.rerender(
    themed(
      <KiMarkdown srcText={source} allowImages allowedOrigins={['https://docs.example']} />,
      themedOptions,
    ),
  );
  expect(screen.getAllByRole('link')).toHaveLength(1);
  const docs = screen.getByRole('link', { name: 'Docs' });
  expect(docs.props.accessibilityHint).toBe('Opens in an external app');
  expect(docs.queryAll((node) => node.type.startsWith('RNSVGSvgView'))).toHaveLength(1);
  expect(screen.getByLabelText('Diagram')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Hidden')).toBeNull();
  expect(hosts('Image')).toHaveLength(1);
  expect(screen.getByText(/Hidden/u)).toBeOnTheScreen();
});

it('S4 retains code and table roots while an answer streams', async () => {
  const start = '| Name | Value |\n| --- | --- |\n| First |\n\n```ts\nconst first = 1;';
  const next =
    '| Name | Value |\n| --- | --- |\n| First | Second |\n\n```ts\nconst first = 1;\nconst second = 2;\n```';
  const view = await renderThemed(<KiMarkdown streaming srcText={start} />, options);
  const title = screen.getByText('Name');
  const codeLine = screen.getByText('const', { includeHiddenElements: true });
  expect(styles(codeLine).color).toBe('#ad411c');
  await view.rerender(themed(<KiMarkdown streaming srcText={next} />, options));
  expect(screen.getByText('Name')).toBe(title);
  expect(screen.getAllByText('const', { includeHiddenElements: true })[0]).toBe(codeLine);
  expect(screen.getByText('Second')).toBeOnTheScreen();
  expect(screen.getByRole('text', { name: 'ts' }).props.accessibilityValue).toEqual({
    text: 'const first = 1;\nconst second = 2;',
  });
});

it('S7 S8 S12 exposes the code language and a touch-sized host copy action', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const writeClipboard = jest.fn<(value: string) => void>();
  await renderThemed(
    <KiMarkdown
      srcText={'[Guide](/guide)\n\n```ts\nconst answer = 42;\n```'}
      writeClipboard={writeClipboard}
    />,
    options,
  );
  const button = screen.getByRole('button', { name: 'Copy code' });
  expect(screen.getByLabelText('ts')).toBeOnTheScreen();
  expect(styles(button)).toMatchObject({ minWidth: 44, minHeight: 44 });
  const link = screen.getByRole('link', { name: 'Guide' });
  const controls = screen.getAllByRole(/^(link|button)$/u);
  expect(controls).toEqual([link, button]);
  await fireEvent(link, 'focus');
  expect(Number(styles(link).outlineWidth)).toBeGreaterThan(0);
  await fireEvent(link, 'blur');
  await fireEvent(button, 'focus');
  expect(Number(styles(button).outlineWidth)).toBeGreaterThan(0);
  await fireEvent(button, 'accessibilityTap');
  expect(writeClipboard).toHaveBeenCalledTimes(1);
  expect(writeClipboard).toHaveBeenCalledWith('const answer = 42;');
});

it('S8 S9 S10 S11 S13 S14 S15 S16 S17 exposes styled prose, read-only tasks and structural markers', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  jest.replaceProperty(Platform, 'OS', 'ios');
  const source = [
    '**Bold** ~~deleted~~ `run`',
    '> ordinary quote',
    '> [!NOTE]\n> Keep this',
    '> [!TIP]\n> Try this',
    '> [!IMPORTANT]\n> Review this',
    '> [!WARNING]\n> Watch this',
    '> [!CAUTION]\n> Stop here',
    '> [!OTHER]\n> Unknown marker',
    '---',
    '- [x] Complete\n- [ ] Pending',
    '1. First in order',
    '- Bullet',
    'Underlined\n---',
  ].join('\n\n');
  await renderThemed(<KiMarkdown srcText={source} />, {
    ...options,
    theme: moreContrast,
    tokens: { 'ki-markdown-inline-code-bg': '#112233', 'ki-markdown-list-indent': 56 },
  });
  expect(styles(screen.getByText('run')).backgroundColor).toBe('#112233');
  expect(styles(screen.getByText('deleted')).textDecorationLine).toBe('line-through');
  expect(screen.getByRole('checkbox', { name: 'Complete' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Pending' })).not.toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Pending' })).toBeDisabled();
  expect(styles(screen.getByRole('checkbox', { name: 'Pending' })).borderColor).toBe('#000000a3');
  expect(screen.getByRole('separator')).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'Underlined' })).toBeOnTheScreen();
  expect(screen.getByText(/Unknown marker/u)).toBeOnTheScreen();
  expect(screen.queryByText(/\[!NOTE\]/u)).toBeNull();
  expect(screen.getByText('Keep this')).toBeOnTheScreen();
  const markerColumns = hosts('View').filter((view) => styles(view).minWidth === 56);
  expect(markerColumns).toHaveLength(4);
  expect(styles(first(hosts('View'))).direction).toBe('rtl');
});

it('S3 S7 localizes the native system link hint without changing its accessible name', async () => {
  registerLocale('es-test', {
    'ki-markdown': { externalLinkHint: 'Se abre en una aplicación externa' },
  });
  setLocale('es-test');
  try {
    await renderThemed(<KiMarkdown srcText="[Guía](https://example.com/guide)" />, options);
    expect(screen.getByRole('link', { name: 'Guía' }).props.accessibilityHint).toBe(
      'Se abre en una aplicación externa',
    );
  } finally {
    setLocale(undefined);
  }
});
