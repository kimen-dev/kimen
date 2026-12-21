// @native:ki-code-block
// @spec:127-ki-code-block
import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Platform } from 'react-native';
import { dispatchPointer, enablePressabilityPointerHover } from './pointer-support.js';
import {
  announce,
  controlPaint,
  first,
  hosts,
  paint,
  renderThemed,
  styles,
  svgHost,
  themed,
} from './support.js';
import { KiButton } from '@kimen/react-native/ki-button';
import { themeGroups } from './theme-support.js';
import { KiCodeBlock } from '@kimen/react-native/ki-code-block';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiCodeBlockTokens } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as KiCopyButtonTokens } from '@kimen/react-native/theme/onmars/ki-copy-button';

import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';

const options = {
  groups: [
    KiButtonTokens,
    KiIconTokens,
    KiIconButtonTokens,
    KiSpinnerTokens,
    KiCodeBlockTokens,
    KiCopyButtonTokens,
  ],
};

it('S1 S8 S18 paints TypeScript runs with a hidden header and keeps the original clipboard text', async () => {
  const source = '// notes\r\nconst result = run("work", 7);\r\n';
  const writeClipboard = jest.fn<(value: string) => void>();
  const theme = {
    ...options,
    tokens: {
      'ki-code-comment': '#223344',
      'ki-code-function': '#224455',
      'ki-code-keyword': '#225566',
      'ki-code-number': '#226677',
      'ki-code-string': '#227788',
      'ki-code-highlight-bg': '#220022',
    },
  };
  const snippet = (headerHidden: boolean) => (
    <KiCodeBlock
      language="ts"
      filename="test.ts"
      highlight="2"
      lineNumbers
      {...{ headerHidden, writeClipboard }}
    >
      {source}
    </KiCodeBlock>
  );
  const view = await renderThemed(snippet(false), theme);
  const hidden = { includeHiddenElements: true };
  expect(screen.getByText('ts · test.ts', hidden)).toBeOnTheScreen();
  await view.rerender(themed(snippet(true), theme));
  expect(screen.queryByText('ts · test.ts', hidden)).toBeNull();
  for (const [run, color] of [
    ['// notes', '#223344'],
    ['const', '#225566'],
    ['run', '#224455'],
    ['"work"', '#227788'],
    ['7', '#226677'],
  ] as const) {
    expect(styles(screen.getByText(run, hidden)).color).toBe(color);
  }
  expect(styles(screen.getByText('// notes', hidden)).fontStyle).toBe('italic');
  const keyword = screen.getByText('const', hidden);
  expect(keyword.parent?.children).toContain(keyword);
  expect(styles(keyword.parent ?? keyword).color).toBe(KiCodeBlockTokens.select({})['ki-code-fg']);
  expect(hosts('View').some((node) => styles(node).backgroundColor === '#220022')).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
  expect(writeClipboard.mock.calls).toEqual([[source]]);
  expect(screen.getByLabelText('test.ts, TypeScript').props.accessibilityValue).toEqual({
    text: source,
  });
});

it('S13 S14 S16 S20 paints English and Spanish Gherkin and inherits prose weight', async () => {
  const source = [
    '# language: es',
    '@ticket',
    'Feature: Archive',
    'Given "archive" contains files',
    'Cuando Ana y Eva consultan e imprimen <file>',
    '  """',
    'payload',
    '  """',
    '| name |',
  ].join('\n');
  await renderThemed(
    <KiCodeBlock language="gherkin" copyable={false}>
      {source}
    </KiCodeBlock>,
    {
      ...options,
      tokens: { 'ki-code-keyword': '#aa3322', 'ki-code-keyword-weight': 500 },
    },
  );
  const hidden = { includeHiddenElements: true };
  const tokens = KiCodeBlockTokens.select({});
  for (const keyword of ['Feature:', 'Given', 'Cuando']) {
    expect(styles(screen.getByText(keyword, hidden))).toMatchObject({
      color: '#aa3322',
      fontWeight: 500,
    });
  }
  for (const [run, ink] of [
    ['# language: es', tokens['ki-code-comment']],
    ['@ticket', tokens['ki-code-function']],
    ['"archive"', tokens['ki-code-string']],
    ['<file>', tokens['ki-code-number']],
    ['payload', tokens['ki-code-string']],
    ['name', tokens['ki-code-string']],
  ] as const) {
    expect(styles(screen.getByText(run, hidden)).color).toBe(ink);
  }
  const spanish = screen.getByText('Cuando', hidden).parent;
  expect(spanish?.children).toContain(' Ana y Eva consultan e imprimen ');
  expect(styles(spanish ?? screen.getByText('Cuando', hidden)).fontWeight).toBeUndefined();
});

it('S1 S2 S7 S8 S9 S10 S15 shows literal, named source with a decorative gutter and highlighted lines', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(
    <KiCodeBlock language="txt" filename="main.txt" lineNumbers highlight="2">
      {'literal <tag>\nsecond'}
    </KiCodeBlock>,
    {
      ...options,
      tokens: { 'ki-code-highlight-bg': '#220022' },
    },
  );
  const area = screen.getByLabelText('main.txt, txt');
  expect(area.props.accessibilityHint).toBe('Highlighted lines: 2');
  expect(styles(area).flexGrow).toBe(1);
  const viewport = hosts('RCTScrollView').find(
    (node) => node.props.horizontal === true || node.props.alwaysBounceHorizontal === true,
  );
  expect(viewport?.queryAll((node) => styles(node).flexGrow === 1).length).toBeGreaterThan(0);
  expect(hosts('View').some((node) => styles(node).borderBottomWidth === 1)).toBe(true);
  expect(screen.getByText('literal <tag>')).toBeOnTheScreen();
  expect(screen.getByText('second')).toBeOnTheScreen();
  expect(screen.queryByText('2')).toBeNull();
  expect(hosts('View').some((node) => styles(node).backgroundColor === '#220022')).toBe(true);
  expect(hosts('RCTScrollView').some((node) => styles(node).direction === 'ltr')).toBe(true);
});

it('S3 S6 S11 S17 S19 S21 S22 copies updated text through the stable action with a native target', async () => {
  const writeClipboard = jest.fn<(value: string) => void>();
  const onKiCopy = jest.fn();
  const view = await renderThemed(<KiCodeBlock copyable={false}>old</KiCodeBlock>, options);
  expect(screen.queryByRole('button')).toBeNull();
  await view.rerender(
    themed(
      <KiCodeBlock language="ts" filename="main.ts" headerHidden {...{ writeClipboard, onKiCopy }}>
        {'  new\n'}
      </KiCodeBlock>,
      options,
    ),
  );
  const button = screen.getByRole('button', { name: 'Copy code' });
  expect(styles(button)).toMatchObject({ minWidth: 44, minHeight: 44 });
  expect(screen.getByRole('text', { name: 'main.ts, TypeScript' })).toBeOnTheScreen();
  await fireEvent(button, 'accessibilityTap');
  expect(writeClipboard).toHaveBeenCalledTimes(1);
  expect(writeClipboard).toHaveBeenCalledWith('  new\n');
  expect(onKiCopy).toHaveBeenCalledWith({ value: '  new\n' });
});

it('S4 S5 S18 allows horizontal scrolling unless wrap is enabled and can hide the header', async () => {
  const view = await renderThemed(<KiCodeBlock language="ts">a long line</KiCodeBlock>, options);
  const scroll = () =>
    hosts('RCTScrollView').some(
      (node) => node.props.horizontal === true || node.props.alwaysBounceHorizontal === true,
    );
  expect(scroll()).toBe(true);
  await view.rerender(
    themed(
      <KiCodeBlock language="ts" wrap copyable={false} headerHidden>
        a long line
      </KiCodeBlock>,
      options,
    ),
  );
  expect(scroll()).toBe(false);
  expect(screen.queryByText('ts')).toBeNull();
  expect(screen.getByText('a long line')).toBeOnTheScreen();
});

it('S5 exposes one Android hardware stop for multiline source and preserves Copy', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const writeClipboard = jest.fn<(value: string) => void>();
  const source = 'first line\nsecond line\nthird line';
  const block = <KiCodeBlock writeClipboard={writeClipboard}>{source}</KiCodeBlock>;
  const view = await renderThemed(block, options);
  const lines = () => source.split('\n').map((line) => screen.getByText(line));
  const hardwareStops = [
    ...hosts('RCTScrollView'),
    screen.getByLabelText('Code'),
    ...lines(),
  ].filter(({ props }) => props.focusable === true || props.selectable === true);
  expect(hardwareStops.map(({ type }) => type)).toEqual(['RCTScrollView']);
  const copy = screen.getByRole('button', { name: 'Copy code' });
  expect(copy.props.focusable).toBe(true);
  await fireEvent.press(copy);
  expect(writeClipboard).toHaveBeenCalledWith(source);

  jest.replaceProperty(Platform, 'OS', 'ios');
  await view.rerender(
    themed(<KiCodeBlock writeClipboard={writeClipboard}>{source}</KiCodeBlock>, options),
  );
  expect(lines().every(({ props }) => props.selectable === true)).toBe(true);
});

it('S7 S19 exposes the Android caption once, on the readable code group', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(<KiCodeBlock filename="run.ts">code</KiCodeBlock>, options);
  const group = screen.getByLabelText('run.ts');
  expect(group.props.screenReaderFocusable).toBe(true);
  expect(screen.queryByText('run.ts')).toBeNull();
  expect(screen.getByText('run.ts', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('S23 reports one failure when the application clipboard writer rejects', async () => {
  const writeClipboard = jest
    .fn<(value: string) => Promise<void>>()
    .mockRejectedValue(new Error('Denied'));
  const onKiCopy = jest.fn();
  const onKiCopyError = jest.fn();
  const spoken = announce();
  await renderThemed(
    <KiCodeBlock
      {...{ writeClipboard, onKiCopy, onKiCopyError }}
      copyErrorLabel="Host clipboard unavailable"
    >
      source
    </KiCodeBlock>,
    options,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
  expect(writeClipboard.mock.calls).toEqual([['source']]);
  expect(onKiCopy).not.toHaveBeenCalled();
  expect(onKiCopyError).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Host clipboard unavailable', { queue: true });
});

it('S21 matches quaternary paint on pointer enter and leave at the code copy action', async () => {
  enablePressabilityPointerHover();
  await renderThemed(
    <>
      <KiCodeBlock>const answer = 42;</KiCodeBlock>
      <KiButton variant="quaternary">Reference</KiButton>
    </>,
    options,
  );
  const copy = () => screen.getByRole('button', { name: 'Copy code' });
  const reference = () => screen.getByRole('button', { name: 'Reference' });
  const snapshot = () => {
    const { backgroundColor, borderColor, boxShadow } = controlPaint(copy());
    const ref = controlPaint(reference());
    const ink = paint(svgHost().props.color);
    expect({ backgroundColor, borderColor, boxShadow, ink }).toEqual({
      backgroundColor: ref.backgroundColor,
      borderColor: ref.borderColor,
      boxShadow: ref.boxShadow,
      ink: paint(styles(screen.getByText('Reference')).color),
    });
    return { backgroundColor, borderColor, boxShadow, ink };
  };

  const rest = snapshot();
  await dispatchPointer(copy(), 'pointerEnter', 'touch');
  expect(snapshot()).toEqual(rest);
  for (const pointerType of ['mouse', 'pen'] as const) {
    await dispatchPointer(copy(), 'pointerEnter', pointerType);
    await dispatchPointer(reference(), 'pointerEnter', pointerType);
    expect(snapshot().backgroundColor).not.toBe(rest.backgroundColor);
    await dispatchPointer(copy(), 'pointerLeave', pointerType);
    await dispatchPointer(reference(), 'pointerLeave', pointerType);
    expect(snapshot()).toEqual(rest);
  }
});

it.each(['light', 'dark'] as const)(
  'S21 keeps the default Material 3 code copy action flat on Android API 27 in %s mode',
  async (scheme) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
    await renderThemed(<KiCodeBlock>const answer = 42;</KiCodeBlock>, {
      theme: material,
      scheme,
      groups: themeGroups(
        'material3',
        'ki-button',
        'ki-icon',
        'ki-icon-button',
        'ki-spinner',
        'ki-code-block',
        'ki-copy-button',
      ),
    });
    const copy = screen.getByRole('button', { name: 'Copy code' });
    expect(controlPaint(copy)).toMatchObject({ elevation: undefined, boxShadow: undefined });
    await fireEvent(copy, 'pressIn');
    expect(controlPaint(copy)).toMatchObject({ elevation: undefined, boxShadow: undefined });
  },
);

it('S21 matches quaternary copy and reference paint before and during hover', async () => {
  await renderThemed(
    <>
      <KiCodeBlock>code</KiCodeBlock>
      <KiButton variant="quaternary">Reference</KiButton>
    </>,
    options,
  );
  const copy = screen.getByRole('button', { name: 'Copy code' });
  const reference = screen.getByRole('button', { name: 'Reference' });
  const face = (control: typeof copy) =>
    styles(first(control.queryAll((node) => styles(node).borderWidth !== undefined)));
  const match = () => {
    expect(face(copy)).toMatchObject({
      backgroundColor: face(reference).backgroundColor,
      borderColor: face(reference).borderColor,
      boxShadow: face(reference).boxShadow,
    });
    expect(svgHost().props.color).toBe(styles(screen.getByText('Reference')).color);
  };
  match();
  const rest = face(copy);
  await fireEvent(copy, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(face(copy)).not.toEqual(rest);
  await fireEvent(reference, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  match();
});

it('S9 keeps the selected line marker and focused code viewport visible in increased contrast', async () => {
  await renderThemed(
    <KiCodeBlock label="Excerpt" lineNumbers highlight="2">
      {'first\nsecond'}
    </KiCodeBlock>,
    {
      ...options,
      theme: increasedTheme,
    },
  );
  const viewport = first(hosts('RCTScrollView'));
  await fireEvent(viewport, 'focus');
  const row = screen.getByText('second').parent;
  if (!row) throw new Error('Expected the highlighted line');
  const page = increasedTheme().tokens['ki-surface-base'];
  const marker = styles(row);
  expect(Number(marker.borderStartWidth)).toBeGreaterThan(0);
  expect(
    formContrast(String(marker.borderStartColor), String(marker.backgroundColor), page),
  ).toBeGreaterThanOrEqual(3);
  expect(Number(styles(viewport).outlineWidth)).toBeGreaterThan(0);
  expect(formContrast(String(styles(viewport).outlineColor), page, page)).toBeGreaterThanOrEqual(3);
});
