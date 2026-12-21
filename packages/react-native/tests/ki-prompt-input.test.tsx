// @native:ki-prompt-input
// @spec:116-ki-prompt-input
import { KiFormFieldset } from '@kimen/react-native/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiForm } from '@kimen/react-native/ki-form';
import type { KiNativeFormController } from '@kimen/react-native/ki-form';
import { KiPromptInput } from '@kimen/react-native/ki-prompt-input';
import type {
  KiPromptInputAttachmentController,
  KiPromptInputProps,
  KiPromptSuggestDetail,
} from '@kimen/react-native/ki-prompt-input';
import { tokens as buttonTheme } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as prompt } from '@kimen/react-native/theme/onmars/ki-prompt-input';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { execFileSync } from 'node:child_process';
import { createRef } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  Dimensions,
  I18nManager,
  Platform,
  Text,
  TextInput,
  View,
} from 'react-native';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { action, mockScreenReaderTarget } from './overlay-support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';
import { announce, first, paintOpacity, state, styles, svgStrokeColor } from './support.js';

const label = 'Message Kimen Assistant';
const field = () => screen.getByLabelText(label);
const composer = () => screen.getByTestId('kimen-prompt-input');
const groups = [prompt, form];
const csv = { name: 'incidents.csv', type: 'text/csv', size: 10, uri: 'file:///incidents.csv' };
const oversized = { ...csv, name: 'oversized.csv', size: 11, uri: 'file:///oversized.csv' };

it('S1 S3 S4 keeps the exact byte size and rejects type, count and size violations', async () => {
  const submitted = jest.fn();
  const pick = jest.fn<NonNullable<KiPromptInputProps['pickAttachments']>>(() => [
    csv,
    oversized,
    { ...csv, name: 'photo.png', type: 'image/png' },
    { ...csv, name: 'extra.csv' },
  ]);
  await renderNavigation(
    <KiPromptInput
      label={label}
      accept=".csv"
      maxSize={10}
      maxFiles={1}
      pickAttachments={pick}
      onKiSubmit={submitted}
    />,
    groups,
  );
  await fireEvent.changeText(field(), 'Summarise the incidents');
  await fireEvent(action('Attach files'), 'accessibilityTap');
  expect(pick).toHaveBeenCalledTimes(1);
  expect(pick).toHaveBeenCalledWith({ accept: '.csv', maxFiles: 1, maxSize: 10 });
  expect(action('Remove incidents.csv')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Remove oversized.csv' })).toBeNull();
  expect(screen.getByText(/oversized.csv exceeds the file size limit/)).toBeOnTheScreen();
  expect(screen.getByText(/photo.png has an unsupported file type/)).toBeOnTheScreen();
  expect(screen.getByText(/extra.csv exceeds the maximum number of attachments/)).toBeOnTheScreen();
  await fireEvent(action('Send'), 'accessibilityTap');
  expect(submitted.mock.calls).toEqual([[{ text: 'Summarise the incidents', files: [csv] }]]);
  expect(field()).toHaveDisplayValue('');
  expect(screen.queryByRole('button', { name: 'Remove incidents.csv' })).toBeNull();
});

it('S2 S16 S17 S18 S23 bounds draft growth and preserves real action targets', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderNavigation(
    <KiPromptInput label={label} accept=".csv" pickAttachments={() => []} />,
    groups,
    { tokens: { 'ki-prompt-input-bg': '#143642' } },
  );
  expect(composer()).toHaveStyle({ direction: 'rtl', backgroundColor: '#143642' });
  await fireEvent(field(), 'focus');
  const first = styles(field()).height;
  await fireEvent(field(), 'contentSizeChange', {
    nativeEvent: { contentSize: { width: 120, height: 100 } },
  });
  expect(styles(field()).height).toBeGreaterThan(Number(first));
  expect(field().props.scrollEnabled).toBe(false);
  await fireEvent(field(), 'contentSizeChange', {
    nativeEvent: { contentSize: { width: 120, height: 500 } },
  });
  expect(field().props.scrollEnabled).toBe(true);
  await fireEvent.changeText(field(), 'Hello');
  const attach = action('Attach files');
  expect(styles(attach).minWidth).toBeGreaterThanOrEqual(44);
  expect(styles(action('Send')).minHeight).toBeGreaterThanOrEqual(44);
});

it('S5 S6 S8 S9 S12 S20 respects busy state and native submit versus newline modes', async () => {
  const submit = jest.fn();
  const stop = jest.fn();
  const spoken = announce();
  const viewOf = (status: KiPromptInputProps['status'], mode: 'enter' | 'mod-enter' = 'enter') => (
    <KiPromptInput
      label={label}
      status={status}
      submitOn={mode}
      defaultValue="Hello"
      onKiSubmit={submit}
      onKiStop={stop}
    />
  );
  const view = await renderNavigation(viewOf('submitted'), groups);
  await fireEvent(field(), 'submitEditing');
  expect(submit).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(viewOf('streaming'), groups));
  expect(screen.getByText('Writing…')).toBeOnTheScreen();
  expect(spoken).toHaveBeenCalledWith('Writing…', { queue: true });
  await fireEvent(action('Stop generating'), 'accessibilityTap');
  expect(stop).toHaveBeenCalledTimes(1);
  expect(field()).toHaveDisplayValue('Hello');
  await view.rerender(navigationThemed(viewOf('idle', 'mod-enter'), groups));
  expect(field().props.submitBehavior).toBe('newline');
  await fireEvent.changeText(field(), 'Hello\n');
  expect(submit).not.toHaveBeenCalled();
  await view.rerender(navigationThemed(viewOf('idle'), groups));
  await fireEvent(field(), 'submitEditing');
  expect(submit.mock.calls).toEqual([[{ text: 'Hello\n', files: [] }]]);
});

it('S7 S11 S12 removes the selected file and clears attachments when acceptance is removed', async () => {
  const viewOf = (accept: string) => (
    <KiPromptInput
      label={label}
      accept={accept}
      pickAttachments={() => [csv]}
      attachments={<>Context {3}</>}
    />
  );
  const view = await renderNavigation(viewOf('.csv'), groups);
  await fireEvent.press(action('Attach files'));
  expect(screen.getByLabelText('Attachments')).toBeOnTheScreen();
  await fireEvent(action('Remove incidents.csv'), 'accessibilityTap');
  expect(screen.queryByRole('button', { name: 'Remove incidents.csv' })).toBeNull();
  await view.rerender(navigationThemed(viewOf(''), groups));
  expect(screen.queryByLabelText('Attachments')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Attach files' })).toBeNull();
});

it('S13 S14 S15 registers text, restores the initial draft and excludes a disabled field', async () => {
  const controller = createRef<KiNativeFormController>();
  const viewOf = (disabled: boolean) => (
    <KiForm formRef={controller}>
      <KiPromptInput
        label={label}
        name="message"
        disabled={disabled}
        defaultValue="Hello"
        accept=".csv"
        pickAttachments={() => [csv]}
      />
    </KiForm>
  );
  const view = await renderNavigation(viewOf(false), groups);
  await fireEvent.changeText(field(), 'Edited @draft');
  await fireEvent.press(action('Attach files'));
  expect(await controller.current?.getFormData()).toEqual([['message', 'Edited @draft']]);
  await act(() => controller.current?.reset());
  expect(field()).toHaveDisplayValue('Hello');
  expect(screen.queryByRole('button', { name: 'Remove incidents.csv' })).toBeNull();
  await view.rerender(navigationThemed(viewOf(true), groups));
  expect(state(action('Send')).disabled).toBe(true);
  expect(field().props.editable).toBe(false);
  expect(await controller.current?.getFormData()).toEqual([]);
});

it('S26 S27 S28 S29 S30 inserts, deletes, dismisses and submits structured mentions', async () => {
  const submit = jest.fn();
  const respond = jest.fn(({ respond }: KiPromptSuggestDetail) => {
    respond([{ id: 'file-1', label: 'incidents.csv', kind: 'file' }]);
  });
  await renderNavigation(
    <KiPromptInput
      label={label}
      onKiSuggest={respond}
      onKiSubmit={submit}
      tools={<Text>Tools</Text>}
    />,
    groups,
  );
  await fireEvent.changeText(field(), '@in');
  expect(respond).toHaveBeenLastCalledWith(expect.objectContaining({ trigger: '@', query: 'in' }));
  expect(screen.getByLabelText('Mention')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('option', { name: 'incidents.csv' }));
  expect(field()).toHaveDisplayValue('@incidents.csv');
  expect(screen.getByText('@incidents.csv', { includeHiddenElements: true })).toHaveStyle({
    backgroundColor: '#f3f0eb',
  });
  await fireEvent.changeText(field(), '@incidents.cs');
  expect(field()).toHaveDisplayValue('');
  await fireEvent.changeText(field(), '/c');
  await fireEvent.press(action('Close'));
  expect(screen.queryByRole('option', { name: 'incidents.csv' })).toBeNull();
  expect(field()).toHaveDisplayValue('/c');
  await fireEvent.changeText(field(), '@i');
  await fireEvent.press(screen.getByRole('option', { name: 'incidents.csv' }));
  await fireEvent.press(action('Send'));
  expect(submit).toHaveBeenCalledWith({
    text: '@incidents.csv',
    files: [],
    tokens: [{ id: 'file-1', kind: 'file', label: 'incidents.csv' }],
  });
});

it('S1 S6 observes controlled empty values without echoing host updates', async () => {
  const input = jest.fn();
  const viewOf = (value: string) => <KiPromptInput label={label} value={value} onInput={input} />;
  const view = await renderNavigation(viewOf('Hello'), groups);
  await view.rerender(navigationThemed(viewOf(''), groups));
  expect(field()).toHaveDisplayValue('');
  expect(state(action('Send')).disabled).toBe(true);
  expect(input).not.toHaveBeenCalled();
  await fireEvent.changeText(field(), 'Edited');
  expect(input.mock.calls).toEqual([[{ value: 'Edited' }]]);
  expect(field()).toHaveDisplayValue('');
});

it('S7 ignores an outstanding picker result after the host disables attachments', async () => {
  let complete: ((files: readonly (typeof csv)[]) => void) | undefined;
  const pick = jest.fn(
    () =>
      new Promise<readonly (typeof csv)[]>((resolve) => {
        complete = resolve;
      }),
  );
  const viewOf = (accept: string) => (
    <KiPromptInput label={label} accept={accept} pickAttachments={pick} />
  );
  const view = await renderNavigation(viewOf('.csv'), groups);
  await fireEvent.press(action('Attach files'));
  await fireEvent.press(action('Attach files'));
  expect(pick).toHaveBeenCalledTimes(1);
  await view.rerender(navigationThemed(viewOf(''), groups));
  await act(() => {
    complete?.([csv]);
  });
  await view.rerender(navigationThemed(viewOf('.csv'), groups));
  expect(screen.queryByRole('button', { name: 'Remove incidents.csv' })).toBeNull();
});

it('S4 announces identical size feedback for every completed picker batch', async () => {
  const spoken = announce();
  await renderNavigation(
    <KiPromptInput label={label} accept=".csv" maxSize={10} pickAttachments={() => [oversized]} />,
    groups,
  );
  await fireEvent.press(action('Attach files'));
  await fireEvent.press(action('Attach files'));
  expect(spoken.mock.calls).toEqual(
    Array.from({ length: 2 }, () => [
      'oversized.csv exceeds the file size limit.',
      { queue: true },
    ]),
  );
});

const ringsWithin = (node: ReturnType<typeof action>) =>
  node.queryAll((child) => {
    const { position, borderWidth } = styles(child);
    return position === 'absolute' && typeof borderWidth === 'number' && borderWidth > 0;
  });

it('S19 S21 paints one enclosure focus indicator with an older Android contrast fallback', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
  jest.spyOn(AccessibilityInfo, 'isHighTextContrastEnabled').mockResolvedValue(true);
  await renderNavigation(<KiPromptInput label={label} />, groups);
  expect(ringsWithin(composer())).toHaveLength(0);
  await fireEvent(field(), 'focus');
  const rings = ringsWithin(composer());
  expect(rings).toHaveLength(1);
  expect(rings[0]).toHaveStyle({ borderWidth: 3, borderColor: '#bb4e2a' });
  expect(composer()).toHaveStyle({ borderWidth: 1 });
  expect(ringsWithin(field())).toHaveLength(0);
  await fireEvent(field(), 'blur');
  expect(ringsWithin(composer())).toHaveLength(0);
});

function yogaComposerRows(fixtures: [number, string, ReturnType<typeof composer>][]): string {
  return fixtures
    .map(([parent, kind, host]) => {
      const fields = Object.entries(styles(host)).flatMap(([name, value]) =>
        typeof value === 'string' || typeof value === 'number'
          ? [`${name} ${JSON.stringify(String(value))}`]
          : [],
      );
      return [parent, kind, fields.length, ...fields].join(' ');
    })
    .join('\n');
}

it.each([1, 2])(
  'S22 fills the wrapping row and keeps the editor width at %sx font scale',
  async (fontScale) => {
    const fixture = process.env.KIMEN_NOTE_YOGA;
    if (!fixture) throw new Error('Run test-native to provide the required Yoga geometry fixture.');
    const probe = fixture;
    const maxWidth = 240;
    const labelWidth = 48;
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale });
    await renderNavigation(
      <View
        testID="composer-row"
        style={{
          width: maxWidth,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
        }}
      >
        <Text style={{ width: labelWidth }}>Label</Text>
        <KiPromptInput label={label} />
      </View>,
      groups,
    );

    function measure(draft: string) {
      type Host = ReturnType<typeof composer>;
      const box = composer();
      const editor = field();
      const toolbar = action('Send').parent;
      const editorFrame = editor.parent;
      const body = editorFrame?.parent;
      if (!toolbar || !editorFrame || !body)
        throw new Error('Expected the editor and toolbar inside the composer');
      const editorStyle = styles(editor);
      const fixtures: [number, string, Host][] = [
        [-1, 'view', screen.getByTestId('composer-row')],
        [0, 'view', screen.getByText('Label')],
        [0, 'note', box],
        [2, 'body', body],
        [3, 'view', editorFrame],
        [4, 'text', editor],
        [3, 'view', toolbar],
        [6, 'glyph', action('Send')],
      ];
      // Yoga measures the committed styles. The fixture supplies deterministic text metrics.
      const bounds = execFileSync(
        probe,
        [
          draft,
          maxWidth,
          Number(editorStyle.fontSize) * fontScale,
          Number(editorStyle.lineHeight) * fontScale,
        ].map(String),
        {
          encoding: 'utf8',
          input: yogaComposerRows(fixtures),
        },
      )
        .trim()
        .split('\n')
        .map((line) => line.split(' ').map(Number));
      const [x = NaN, y = NaN, right = NaN, bottom = NaN] = bounds[0] ?? [];
      const [left = NaN, top = NaN, inlineEnd = NaN, end = NaN] = bounds[3] ?? [];
      const [, bodyTop = NaN, , bodyBottom = NaN] = bounds[1] ?? [];
      return {
        x,
        y,
        width: right - x,
        height: bottom - y,
        editorWidth: inlineEnd - left,
        editorHeight: end - top,
        bodyHeight: bodyBottom - bodyTop,
      };
    }

    const body = field().parent?.parent;
    if (!body) throw new Error('Expected the intrinsic composer body');
    await fireEvent(body, 'layout', {
      nativeEvent: { layout: { height: measure('').bodyHeight } },
    });
    const before = measure('');
    await fireEvent(composer(), 'layout', { nativeEvent: { layout: before } });
    const draft =
      'A draft with enough words to wrap across several lines inside its allocated space';
    await fireEvent.changeText(field(), draft);
    await fireEvent(field(), 'contentSizeChange', {
      nativeEvent: { contentSize: { width: before.width, height: 94 } },
    });
    await fireEvent(body, 'layout', {
      nativeEvent: { layout: { height: measure(draft).bodyHeight } },
    });
    const after = measure(draft);
    await fireEvent(composer(), 'layout', { nativeEvent: { layout: after } });
    expect(before.width).toBe(maxWidth - labelWidth);
    expect(before.x).toBe(labelWidth);
    expect(before.y).toBe(0);
    expect(after.x).toBe(before.x);
    expect(after.y).toBe(before.y);
    expect(after.x + after.width).toBeLessThanOrEqual(maxWidth);
    expect(after.width).toBe(before.width);
    expect(before.editorWidth).toBeGreaterThanOrEqual(160);
    expect(before.editorHeight).toBeGreaterThanOrEqual(
      Number(styles(field()).lineHeight) * fontScale,
    );
    expect(after.editorWidth).toBe(before.editorWidth);
    expect(after.editorHeight).toBeGreaterThan(before.editorHeight);
    expect(after.height).toBeGreaterThan(before.height);
  },
);

it('S22 leaves the unused height of a bounded column to its transcript', async () => {
  const probe = process.env.KIMEN_NOTE_YOGA;
  if (!probe) throw new Error('Run test-native to provide the required Yoga geometry fixture.');
  const width = 300;
  const height = 640;
  await renderNavigation(
    <View testID="conversation-column" style={{ width, height }}>
      <View testID="transcript" style={{ flex: 1 }} />
      <KiPromptInput label={label} />
    </View>,
    groups,
  );
  const editorFrame = field().parent;
  const body = editorFrame?.parent;
  const send = action('Send');
  const toolbar = send.parent;
  if (!toolbar || !editorFrame || !body) throw new Error('Expected the composer body');
  const content = body;
  const fixtures: [number, string, ReturnType<typeof composer>][] = [
    [-1, 'view', screen.getByTestId('conversation-column')],
    [0, 'view', screen.getByTestId('transcript')],
    [0, 'view', composer()],
    [2, 'view', body],
    [3, 'view', editorFrame],
    [3, 'view', toolbar],
    [5, 'view', send],
  ];
  function measure() {
    const bounds = execFileSync(probe ?? '', [String(width), String(height)], {
      encoding: 'utf8',
      input: yogaComposerRows(fixtures),
    })
      .trim()
      .split('\n')
      .map((line) => line.split(' ').map(Number));
    const [, , , transcriptBottom = NaN] = bounds[1] ?? [];
    const [, composerTop = NaN, , composerBottom = NaN] = bounds[2] ?? [];
    const [, bodyTop = NaN, , bodyBottom = NaN] = bounds[3] ?? [];
    return { transcriptBottom, composerTop, composerBottom, bodyHeight: bodyBottom - bodyTop };
  }
  async function checkLayout() {
    await fireEvent(content, 'layout', {
      nativeEvent: { layout: { height: measure().bodyHeight } },
    });
    const layout = measure();
    expect(layout.composerBottom).toBe(height);
    expect(layout.transcriptBottom).toBe(layout.composerTop);
    const { padding = 0, borderWidth = 0 } = styles(composer());
    expect(height - layout.composerTop).toBe(
      layout.bodyHeight + 2 * (Number(padding) + Number(borderWidth)),
    );
    return layout;
  }
  expect(measure().composerTop).toBeGreaterThan(480);
  const before = await checkLayout();
  expect(before.composerTop).toBeGreaterThan(480);
  await fireEvent.changeText(field(), 'A draft that adds another line');
  await fireEvent(field(), 'contentSizeChange', {
    nativeEvent: { contentSize: { width, height: 94 } },
  });
  const after = await checkLayout();
  expect(after.composerTop).toBeLessThan(before.composerTop);
});

it('S24 paints independent focus rings on Attach, Send and Stop', async () => {
  const viewOf = (streaming: boolean) => (
    <KiPromptInput
      label={label}
      defaultValue="Draft"
      accept=".csv"
      pickAttachments={() => []}
      status={streaming ? 'streaming' : 'idle'}
    />
  );
  const view = await renderNavigation(viewOf(false), groups);
  for (const [current, other] of [
    ['Attach files', 'Send'],
    ['Send', 'Attach files'],
  ] as const) {
    await fireEvent(action(current), 'focus');
    expect(ringsWithin(action(current))).toHaveLength(2);
    expect(ringsWithin(action(other))).toHaveLength(0);
    await fireEvent(action(current), 'blur');
  }
  await view.rerender(navigationThemed(viewOf(true), groups));
  await fireEvent(action('Stop generating'), 'focus');
  expect(ringsWithin(action('Stop generating'))).toHaveLength(2);
  expect(ringsWithin(action('Attach files'))).toHaveLength(0);
});

it('S25 uses the large onmars button corner for the composer and its editor height', async () => {
  const window = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...window, fontScale: 1 });
  await renderNavigation(
    <>
      <KiPromptInput label={label} />
      <KiButton size="lg">Reference</KiButton>
    </>,
    [...groups, buttonTheme],
  );
  const button = styles(
    first(action('Reference').queryAll((node) => styles(node).borderRadius !== undefined)),
  );
  expect(styles(composer()).borderRadius).toBe(button.borderRadius);
  expect(styles(field()).height).toBe(button.minHeight);
  await fireEvent(field(), 'focus');
  expect(styles(composer()).boxShadow).toHaveLength(1);
});

it('S30 Android Back dismisses only the prompt results and keeps the editor draft', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const addBackHandler = jest.spyOn(BackHandler, 'addEventListener').mockClear();
  await renderNavigation(
    <KiPromptInput
      label={label}
      onKiSuggest={({ respond }) => {
        respond([{ id: 'notes', label: 'Notes', kind: 'file' }]);
      }}
    />,
    groups,
  );
  await fireEvent.changeText(field(), '@no');
  expect(screen.getByRole('option', { name: 'Notes' })).toBeOnTheScreen();
  const back = addBackHandler.mock.calls.at(-1)?.[1];
  expect(back).toBeDefined();
  await act(() => {
    expect(back?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true);
  });
  expect(screen.queryByRole('option', { name: 'Notes' })).toBeNull();
  expect(field()).toHaveDisplayValue('@no');
});

it('S15 inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiPromptInput name="choice" label="Choice" defaultValue="Ready" />
    </KiFormFieldset>,
    groups,
  );
  expect(state(screen.getByLabelText('Choice')).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it('S3 accepts validated drop and paste descriptors from the host without requiring a picker', async () => {
  const attachmentRef = createRef<KiPromptInputAttachmentController>();
  const submitted = jest.fn();
  await renderNavigation(
    <KiPromptInput
      attachmentRef={attachmentRef}
      label={label}
      accept=".csv"
      maxSize={10}
      maxFiles={1}
      onKiSubmit={submitted}
    />,
    groups,
  );
  const handle = attachmentRef.current;
  expect(handle).not.toBeNull();
  await act(() => handle?.addAttachments([oversized, csv, { ...csv, name: 'extra.csv' }]));
  expect(screen.getByText(/oversized.csv exceeds the file size limit/)).toBeOnTheScreen();
  expect(screen.getByText(/extra.csv exceeds the maximum number of attachments/)).toBeOnTheScreen();
  expect(action('Remove incidents.csv')).toBeOnTheScreen();
  await fireEvent.press(action('Send'));
  expect(submitted.mock.calls).toEqual([[{ text: '', files: [csv] }]]);
});

it('S3 S4 shares the attachment limit between late picker results and host intake', async () => {
  const attachmentRef = createRef<KiPromptInputAttachmentController>();
  const submitted = jest.fn();
  let complete: ((files: readonly (typeof csv)[]) => void) | undefined;
  const picker = new Promise<readonly (typeof csv)[]>((resolve) => {
    complete = resolve;
  });
  await renderNavigation(
    <KiPromptInput
      attachmentRef={attachmentRef}
      label={label}
      accept=".csv"
      maxFiles={1}
      pickAttachments={() => picker}
      onKiSubmit={submitted}
    />,
    groups,
  );
  const handle = attachmentRef.current;
  expect(handle).not.toBeNull();
  await fireEvent.press(action('Attach files'));
  await act(() => handle?.addAttachments([csv]));
  await act(() => {
    complete?.([{ ...csv, name: 'picked.csv' }]);
  });
  expect(
    screen.getByText(/picked.csv exceeds the maximum number of attachments/),
  ).toBeOnTheScreen();
  await fireEvent.press(action('Send'));
  expect(submitted.mock.calls).toEqual([[{ text: '', files: [csv] }]]);
});

it('S3 uses the current attachment policy when a host retains the mounted handle', async () => {
  const attachmentRef = createRef<KiPromptInputAttachmentController>();
  const composer = (accept: string, disabled: boolean) => (
    <KiPromptInput
      attachmentRef={attachmentRef}
      label={label}
      accept={accept}
      disabled={disabled}
    />
  );
  const view = await renderNavigation(composer('.csv', false), groups);
  const handle = attachmentRef.current;
  expect(handle).not.toBeNull();

  await view.rerender(navigationThemed(composer('.csv', true), groups));
  await act(() => handle?.addAttachments([csv]));
  expect(screen.queryByRole('button', { name: 'Remove incidents.csv' })).toBeNull();

  await view.rerender(navigationThemed(composer('.png', false), groups));
  await act(() => handle?.addAttachments([csv]));
  expect(screen.getByText(/incidents.csv has an unsupported file type/)).toBeOnTheScreen();

  await view.rerender(navigationThemed(composer('.csv', false), groups));
  await act(() => handle?.addAttachments([csv]));
  expect(action('Remove incidents.csv')).toBeOnTheScreen();
});

it('S32 S33 shows top content first inside the enclosure and keeps app-owned files working', async () => {
  const handle = createRef<KiPromptInputAttachmentController>();
  await renderNavigation(
    <KiPromptInput
      label={label}
      accept=".csv"
      attachmentRef={handle}
      top={<Text>In: Part II</Text>}
    />,
    groups,
  );
  expect(within(composer()).getByText('In: Part II')).toBeOnTheScreen();
  const tree = JSON.stringify(screen.toJSON());
  expect(tree.indexOf('In: Part II')).toBeGreaterThan(-1);
  expect(tree.indexOf('In: Part II')).toBeLessThan(tree.indexOf(label));
  await act(() => handle.current?.addAttachments([csv]));
  expect(action('Remove incidents.csv')).toBeOnTheScreen();
  const withFiles = JSON.stringify(screen.toJSON());
  expect(withFiles.indexOf('In: Part II')).toBeLessThan(withFiles.indexOf('Remove incidents.csv'));
});

const hidden = { includeHiddenElements: false };
const barOf = (
  status: KiPromptInputProps['status'],
  extra: Partial<KiPromptInputProps> = {},
  layout: KiPromptInputProps['busyLayout'] = 'bar',
) => (
  <KiPromptInput
    label={label}
    busyLayout={layout}
    status={status}
    defaultValue="Next message"
    accept=".csv"
    pickAttachments={() => [csv]}
    tools={<Text>Model</Text>}
    {...extra}
  />
);

it.each(['submitted', 'streaming'] as const)(
  'S34 replaces the editor, list, Attach and tools with the status and Stop while %s',
  async (status) => {
    const view = await renderNavigation(barOf('idle'), groups);
    await fireEvent.press(action('Attach files'));
    expect(action('Remove incidents.csv')).toBeOnTheScreen();
    await view.rerender(navigationThemed(barOf(status), groups));
    expect(screen.queryByLabelText(label, hidden)).toBeNull();
    expect(screen.queryByLabelText('Attachments', hidden)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Attach files' })).toBeNull();
    expect(screen.queryByText('Model', hidden)).toBeNull();
    expect(screen.getByText('Thinking…')).toBeOnTheScreen();
    expect(action('Stop generating')).toBeOnTheScreen();
    await view.rerender(navigationThemed(barOf('idle'), groups));
    expect(field()).toHaveDisplayValue('Next message');
    expect(action('Remove incidents.csv')).toBeOnTheScreen();
  },
);

it('S37 keeps the editor and the writing status in the default layout', async () => {
  await renderNavigation(barOf('streaming', {}, 'field'), groups);
  expect(field()).toBeOnTheScreen();
  expect(screen.getByText('Writing…')).toBeOnTheScreen();
  expect(screen.queryByText('Thinking…')).toBeNull();
  expect(screen.getByText('Model')).toBeOnTheScreen();
});

it('S35 requests screen-reader focus on Stop when the focused editor gives way to the bar', async () => {
  const view = await renderNavigation(barOf('idle'), groups);
  await fireEvent(field(), 'focus');
  const reader = mockScreenReaderTarget('Stop generating');
  try {
    await view.rerender(navigationThemed(barOf('submitted'), groups));
    expect(reader.focus).toHaveBeenCalledWith(reader.nativeTag);
  } finally {
    reader.restore();
  }
});

it('S35 leaves focus alone when the editor was not focused', async () => {
  const view = await renderNavigation(barOf('idle'), groups);
  const reader = mockScreenReaderTarget('Stop generating');
  try {
    await view.rerender(navigationThemed(barOf('submitted'), groups));
    expect(reader.focus).not.toHaveBeenCalled();
  } finally {
    reader.restore();
  }
});

it('S36 returns focus to the editor with its draft when the response ends', async () => {
  const view = await renderNavigation(barOf('idle'), groups);
  await fireEvent(field(), 'focus');
  await view.rerender(navigationThemed(barOf('streaming'), groups));
  await fireEvent(action('Stop generating'), 'focus');
  const focus = jest
    .spyOn((TextInput as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  await view.rerender(navigationThemed(barOf('idle'), groups));
  expect(
    focus.mock.instances.filter(
      (target) =>
        (target as unknown as { props: { accessibilityLabel?: string } }).props
          .accessibilityLabel === label,
    ),
  ).toHaveLength(1);
  expect(field()).toHaveDisplayValue('Next message');
});

it('S38 announces the bar status once from submission through streaming', async () => {
  const spoken = announce();
  const view = await renderNavigation(barOf('submitted'), groups);
  await view.rerender(navigationThemed(barOf('streaming'), groups));
  const messages = spoken.mock.calls.map(([message]) => message);
  expect(messages.filter((message) => message === 'Thinking…')).toHaveLength(1);
  expect(messages).not.toContain('Writing…');
});

it('S39 stops from the bar with the platform action and preserves the draft', async () => {
  const stop = jest.fn();
  const view = await renderNavigation(barOf('submitted', { onKiStop: stop }), groups);
  await fireEvent(action('Stop generating'), 'accessibilityTap');
  expect(stop).toHaveBeenCalledTimes(1);
  await view.rerender(navigationThemed(barOf('idle', { onKiStop: stop }), groups));
  expect(field()).toHaveDisplayValue('Next message');
});

it.each(nativeThemeNames)(
  'S2 S23 grows for a naturally measured initial draft or placeholder at 200%% in %s',
  async (name) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 2 });
    const themedGroups = themeGroups(name, 'ki-prompt-input', 'ki-form');
    const options = { theme: themeSelector(name) };
    const view = await renderNavigation(
      <KiPromptInput label={label} value="Summarise the incidents and flag recurring ones." />,
      themedGroups,
      options,
    );
    const measure = async (value: string, height: number) =>
      fireEvent(screen.getByText(value, { includeHiddenElements: true }), 'layout', {
        nativeEvent: { layout: { width: 300, height } },
      });
    await measure('Summarise the incidents and flag recurring ones.', 110);
    expect(
      screen.getByTestId('kimen-prompt-input-mirror', { includeHiddenElements: true }),
    ).toHaveStyle({ opacity: 0 });
    expect(paintOpacity(styles(field()).color)).toBeGreaterThan(0);
    expect(styles(field()).height).toBeGreaterThanOrEqual(110);
    expect(field()).toHaveProp('scrollEnabled', false);
    await view.rerender(
      navigationThemed(
        <KiPromptInput
          label={label}
          value=""
          placeholder="Prepare your next message"
          status="streaming"
        />,
        themedGroups,
        options,
      ),
    );
    await measure('Prepare your next message', 85);
    expect(styles(field()).height).toBe(85);
    expect(field()).toHaveDisplayValue('');
    expect(field()).toHaveProp('scrollEnabled', false);
    const placeholder = screen.getByText('Prepare your next message', {
      includeHiddenElements: true,
    });
    expect(placeholder).toBeOnTheScreen();
    expect(paintOpacity(styles(placeholder).color)).toBeGreaterThan(0);
    expect(styles(placeholder).opacity ?? 1).toBe(1);
    await measure('Prepare your next message', 250);
    expect(styles(field()).height).toBe(192);
    expect(field()).toHaveProp('scrollEnabled', true);
  },
);

it('S16 S18 paints Send differently when enabled, and Stop as a secondary action', async () => {
  const view = await renderNavigation(<KiPromptInput label={label} />, groups);
  const disabled = styles(action('Send')).backgroundColor;
  await fireEvent.changeText(field(), 'Hello');
  const enabled = styles(action('Send')).backgroundColor;
  expect(enabled).toBe('#1d1a16');
  expect(disabled).toBe('#ebe7e1');
  await view.rerender(navigationThemed(<KiPromptInput label={label} status="streaming" />, groups));
  expect(styles(action('Stop generating')).backgroundColor).toBe('#ffffff');
});

it('S16 S18 uses independent composer action fills and glyph ink during a press', async () => {
  jest.useFakeTimers();
  const input = (status: KiPromptInputProps['status']) => (
    <KiPromptInput label={label} value="Hello" status={status} />
  );
  const settings = {
    tokens: {
      'ki-prompt-input-send-rest-bg': '#223344',
      'ki-prompt-input-send-rest-fg': '#ffffff',
      'ki-prompt-input-send-active-bg': '#eeeeee',
      'ki-prompt-input-send-active-fg': '#111111',
      'ki-prompt-input-stop-rest-bg': '#dddddd',
      'ki-prompt-input-stop-rest-fg': '#222222',
      'ki-prompt-input-stop-active-bg': '#334455',
      'ki-prompt-input-stop-active-fg': '#eeeeee',
    },
  };
  const touch = {
    currentTarget: { measure: jest.fn() },
    persist: jest.fn(),
    nativeEvent: { pageX: 1, pageY: 1 },
  };
  try {
    const view = await renderNavigation(input('idle'), groups, settings);
    for (const [name, rest, pressed] of [
      ['Send', ['#223344', '#ffffffff'], ['#eeeeee', '#111111ff']],
      ['Stop generating', ['#dddddd', '#222222ff'], ['#334455', '#eeeeeeff']],
    ] as const) {
      if (name === 'Stop generating')
        await view.rerender(navigationThemed(input('streaming'), groups, settings));
      const control = () => action(name);
      const paint = () => [
        styles(control()).backgroundColor,
        svgStrokeColor(
          first(
            control().queryAll(
              (node) => node.type === 'RNSVGGroup' && node.props.stroke !== undefined,
            ),
          ),
        ),
      ];
      expect(paint()).toEqual(rest);
      expect(styles(control()).minWidth).toBeGreaterThanOrEqual(44);
      expect(styles(control()).minHeight).toBeGreaterThanOrEqual(44);
      await fireEvent(control(), 'responderGrant', touch);
      expect(paint()).toEqual(pressed);
      await fireEvent(control(), 'responderTerminate', touch);
      await act(() => jest.runOnlyPendingTimersAsync());
      expect(paint()).toEqual(rest);
    }
  } finally {
    jest.useRealTimers();
  }
});

it('S27 S28 paints a committed command with a distinct outline-color decoration and removes it atomically', async () => {
  await renderNavigation(
    <KiPromptInput
      label={label}
      onKiSuggest={({ respond }) => {
        respond([{ id: 'command', label: 'review', kind: 'command' }]);
      }}
    />,
    groups,
  );
  await fireEvent.changeText(field(), '/re');
  await fireEvent.press(screen.getByRole('option', { name: 'review' }));
  expect(field()).toHaveDisplayValue('/review');
  expect(screen.getByText('/review', { includeHiddenElements: true })).toHaveStyle({
    textDecorationLine: 'underline',
    textDecorationColor: '#86827b',
  });
  await fireEvent.changeText(field(), '/revie');
  expect(field()).toHaveDisplayValue('');
  expect(screen.queryByText('/review', { includeHiddenElements: true })).toBeNull();
});
